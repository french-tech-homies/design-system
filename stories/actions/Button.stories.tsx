import type { Meta, StoryObj } from "@storybook/react-vite";
import * as React from "react";
import { expect, fn, userEvent, within } from "storybook/test";
import Button, {
  type ButtonProps,
} from "@french-tech-homies/design-system/components/Button";
import { Download, Plus, Send, Settings, Trash2 } from "lucide-react";

const meta = {
  title: "MD3/Actions/Button",
  component: Button,
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
  argTypes: {
    variant: {
      control: "select",
      options: ["filled", "outlined", "text", "elevated", "tonal"],
    },
    isDisabled: {
      control: "boolean",
    },
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Filled: Story = {
  args: {
    children: "Filled",
    variant: "filled",
  },
};

export const FilledWithIcon: Story = {
  args: {
    children: "Download",
    variant: "filled",
    icon: Download,
  },
};

export const Outlined: Story = {
  args: {
    children: "Outlined",
    variant: "outlined",
  },
};

export const OutlinedWithIcon: Story = {
  args: {
    children: "Add",
    variant: "outlined",
    icon: Plus,
  },
};

export const Text: Story = {
  args: {
    children: "Text",
    variant: "text",
  },
};

export const TextWithIcon: Story = {
  args: {
    children: "Send",
    variant: "text",
    icon: Send,
  },
};

export const Elevated: Story = {
  args: {
    children: "Elevated",
    variant: "elevated",
  },
};

export const ElevatedWithIcon: Story = {
  args: {
    children: "Settings",
    variant: "elevated",
    icon: Settings,
  },
};

export const Tonal: Story = {
  args: {
    children: "Tonal",
    variant: "tonal",
  },
};

export const TonalWithIcon: Story = {
  args: {
    children: "Delete",
    variant: "tonal",
    icon: Trash2,
  },
};

export const Disabled: Story = {
  args: {
    children: "Disabled",
    variant: "filled",
    isDisabled: true,
  },
};

export const DisabledWithIcon: Story = {
  args: {
    children: "Disabled",
    variant: "filled",
    icon: Download,
    isDisabled: true,
  },
};

export const Loading: Story = {
  args: {
    children: "Loading",
    variant: "filled",
    isLoading: true,
  },
};

export const Fab: Story = {
  args: {
    "aria-label": "Download",
    variant: "fab",
    icon: Download,
  },
};

export const ExtendedFab: Story = {
  args: {
    children: "Extended Fab",
    variant: "fab",
    icon: Download,
  },
};

export const ExtendedFabLoading: Story = {
  args: {
    children: "Extended Fab",
    variant: "fab",
    icon: Download,
    isLoading: true,
  },
};

/** What a router's own link (TanStack Router's `createLink`, say) does with
 *  the component it wraps: it hands it the address, its intent handlers, which
 *  preload the route, and `aria-current` on the current page. */
const preload = fn();
const intentFocus = fn();
const RouterLink = React.forwardRef<HTMLButtonElement, ButtonProps & { href: string }>(
  (props, ref) => (
    <Button
      {...props}
      ref={ref}
      aria-current="page"
      data-status="active"
      onMouseEnter={preload}
      onFocus={intentFocus}
    />
  ),
);
RouterLink.displayName = "RouterLink";

/** The link's own `render`: an anchor of the project's (a router's link)
 *  drawn in the link's place, with the button's look and React Aria's press. */
export const AsLinkDrawnByTheProject: Story = {
  args: { children: "About" },
  render: () => (
    <Button
      href="#about"
      variant="outlined"
      render={(anchor) => <a {...anchor} data-router-link="" />}
    >
      About
    </Button>
  ),
  play: async ({ canvasElement }) => {
    const link = within(canvasElement).getByRole("link", { name: "About" });
    await expect(link.tagName).toBe("A");
    await expect(link).toHaveAttribute("data-router-link");
    await expect(link).toHaveAttribute("data-slot", "button");
    await expect(link).toHaveAttribute("href", "#about");
  },
};

/** With `href` the button is a React Aria `Link` — a real anchor drawn like
 *  the button, for navigation that reads as an action. A router's link
 *  wrapped around it keeps what it hands the anchor: here the hover and focus
 *  that preload a route, `aria-current` and a `data-*` mark. */
export const AsLink: Story = {
  args: { children: "Open app", href: "#app", variant: "tonal" },
  render: (args) => <RouterLink {...args} href="#app" />,
  play: async ({ canvasElement }) => {
    preload.mockClear();
    intentFocus.mockClear();
    const link = within(canvasElement).getByRole("link", { name: "Open app" });
    await expect(link).toHaveAttribute("aria-current", "page");
    await expect(link).toHaveAttribute("data-status", "active");
    await userEvent.hover(link);
    await expect(preload).toHaveBeenCalledTimes(1);
    await userEvent.unhover(link);
    await userEvent.tab();
    await expect(link).toHaveFocus();
    await expect(intentFocus).toHaveBeenCalledTimes(1);
    // The focus leaves the link, so the story is drawn at rest.
    await userEvent.tab();
    await expect(link).not.toHaveFocus();
    await expect(link).not.toHaveAttribute("data-hovered");
    await expect(link).not.toHaveAttribute("data-focus-visible");
  },
};

/** `color="error"` is the destructive button MD3 does not define: the same
 *  anatomy on the error colour pair. Reserve it for delete / cancel. */
export const ErrorColor: Story = {
  render: () => (
    <div className="flex gap-2">
      <Button color="error" icon={Trash2}>
        Delete
      </Button>
      <Button color="error" variant="tonal">
        Delete
      </Button>
      <Button color="error" variant="outlined">
        Delete
      </Button>
      <Button color="error" variant="text">
        Delete
      </Button>
    </div>
  ),
};

const sizes = ["xsmall", "small", "medium", "large", "xlarge"] as const;

/** Material's five sizes, 32 to 136 pixels tall: the padding, the icon and
 *  the label's type role grow with them. `small` is the default. */
export const Sizes: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-4">
      {sizes.map((size) => (
        <Button key={size} size={size} icon={Send}>
          {size}
        </Button>
      ))}
    </div>
  ),
};

/** `shape="square"`: 12/12/16/28/28 pixel corners from `xsmall` to `xlarge`,
 *  beside the default round. */
export const Shapes: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      {(["round", "square"] as const).map((shape) => (
        <div key={shape} className="flex flex-wrap items-center gap-4">
          {sizes.map((size) => (
            <Button key={size} size={size} shape={shape} variant="tonal">
              {shape}
            </Button>
          ))}
        </div>
      ))}
    </div>
  ),
};

const toggleVariants = ["filled", "tonal", "outlined", "elevated"] as const;

/** Toggles, unselected above and selected below, in the four styles that
 *  toggle: a selected round button turns square, a selected square one
 *  round. */
export const Toggles: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      {[false, true].map((isSelected) =>
        (["round", "square"] as const).map((shape) => (
          <div
            key={`${shape}-${isSelected}`}
            className="flex flex-wrap items-center gap-4"
          >
            {toggleVariants.map((variant) => (
              <Button
                key={variant}
                isToggle
                isSelected={isSelected}
                variant={variant}
                shape={shape}
                icon={Settings}
              >
                {variant}
              </Button>
            ))}
          </div>
        )),
      )}
    </div>
  ),
};

/** The styles, a toggle and a disabled button on the dark scheme. */
export const Dark: Story = {
  globals: { theme: "dark" },
  decorators: [
    (Story) => (
      <div className="bg-surface p-6">
        <Story />
      </div>
    ),
  ],
  render: () => (
    <div className="flex flex-wrap items-center gap-4">
      <Button icon={Plus}>Filled</Button>
      <Button variant="tonal">Tonal</Button>
      <Button variant="outlined">Outlined</Button>
      <Button variant="elevated">Elevated</Button>
      <Button variant="text">Text</Button>
      <Button isToggle defaultSelected variant="outlined">
        Selected
      </Button>
      <Button isDisabled>Disabled</Button>
    </div>
  ),
};
