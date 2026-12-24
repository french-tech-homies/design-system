import { expect, userEvent, waitFor } from "storybook/test";
import { realPointer } from "./interactions/real-pointer";
import { settled } from "./settled";

/**
 * What the `<Name>Identity` stories share: a project's cut corner, and how
 * they read what is drawn. The cut is a project's own value, written here as
 * a project writes it; the kit names none.
 */
export const CUT = "rounded-none rounded-tr-[12px] rounded-bl-[12px] [corner-shape:bevel]";

export const style = (el: Element, pseudo?: string) => getComputedStyle(el, pseudo);

/** The part `slot` inside `el`. */
export const partOf = (el: Element, slot: string) =>
  el.querySelector<HTMLElement>(`[data-slot="${slot}"]`)!;

/** The value a token has where `el` is, as a colour is computed. */
export function colorOf(el: Element, role: string) {
  const probe = document.createElement("i");
  probe.style.color = `var(--md-sys-color-${role})`;
  el.append(probe);
  const { color } = getComputedStyle(probe);
  probe.remove();
  return color;
}

/** `el` has the project's cut, corner and shape, once what moves has ended: a
 *  corner on its way to Material's still reads as the project's. */
export async function expectCut(el: Element) {
  await settled();
  await expect(style(el).borderTopRightRadius).toBe("12px");
  await expect(style(el).borderBottomLeftRadius).toBe("12px");
  await expect(style(el).borderTopLeftRadius).toBe("0px");
  await expect(style(el).borderBottomRightRadius).toBe("0px");
  await expect(style(el).getPropertyValue("corner-shape")).toMatch(/bevel|superellipse\(0\)/);
}

/** Holds `key` on `control`, runs `held`, and lets go. `marked` carries
 *  React Aria's `data-pressed`, where it is not the control itself. */
export async function pressing(
  control: HTMLElement,
  held: () => Promise<void>,
  { key = "Enter", marked = control }: { key?: "Enter" | " "; marked?: HTMLElement } = {},
) {
  // One session: a key held in one is not let go by another.
  const user = userEvent.setup();
  control.focus();
  await user.keyboard(key === " " ? "[Space>]" : "{Enter>}");
  await waitFor(() => expect(marked).toHaveAttribute("data-pressed"));
  await held();
  await user.keyboard(key === " " ? "[/Space]" : "{/Enter}");
  await waitFor(() => expect(marked).not.toHaveAttribute("data-pressed"));
}

/** Moves the keyboard's focus onto `control` with Tab. */
export async function tabTo(control: HTMLElement) {
  for (let i = 0; i < 10 && document.activeElement !== control; i++) await userEvent.tab();
  await expect(control).toHaveFocus();
}

/** `control` holds the keyboard's focus and shows the kit's ring, inside its
 *  own box where `inside`: a box around it that clips cuts one drawn outside. */
export async function expectRing(control: HTMLElement, { inside = false } = {}) {
  await tabTo(control);
  await expect(style(control).outlineStyle).toBe("solid");
  await expect(style(control).outlineWidth).toBe("3px");
  const offset = parseFloat(style(control).outlineOffset);
  await expect(inside ? offset < 0 : offset > 0).toBe(true);
}

/** With the pointer on `control`, its state layer stays unseen: the project
 *  left the hover out. With `pressed`, the focus and a press under that same
 *  pointer still show: only the hover was left out. Outside the test runner
 *  there is no real pointer. */
export async function expectNoHover(
  control: HTMLElement,
  layer: HTMLElement,
  { pressed = false } = {},
) {
  const pointer = await realPointer();
  if (!pointer) return;
  await pointer.hover(control);
  await waitFor(() => expect(control.matches(":hover")).toBe(true));
  await settled();
  await expect(style(layer).opacity).toBe("0");
  if (pressed) {
    const shown = (state: string) =>
      String(parseFloat(style(layer).getPropertyValue(`--md-sys-state-${state}-state-layer-opacity`)) / 100);
    await tabTo(control);
    await settled();
    await expect(style(layer).opacity).toBe(shown("focus"));
    await pressing(control, async () => {
      await settled();
      await expect(style(layer).opacity).toBe(shown("pressed"));
    });
  }
  await pointer.unhover(control);
}
