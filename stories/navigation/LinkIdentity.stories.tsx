import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";
import {
  extendLinkRecipe,
  Link,
} from "@french-tech-homies/design-system/components/Link";
import { Body } from "@french-tech-homies/design-system/primitives/Typography";
import { RecipesProvider } from "@french-tech-homies/design-system/recipes-provider";
import { colorOf, style, tabTo } from "../identity";

/**
 * A project's identity on the kit's text link: a colour and an underline it
 * named, both its defaults, and an `always` of its own.
 */
const meta = {
  title: "MD3/Navigation/Link/Project identity",
  component: Link,
  parameters: { layout: "centered" },
} satisfies Meta<typeof Link>;

export default meta;
type Story = StoryObj;

// The project says its names to TypeScript, once.
declare module "@french-tech-homies/design-system/components/Link" {
  interface LinkColors {
    accent: true;
  }
  interface LinkUnderlines {
    dotted: true;
  }
}

// Once, outside every component.
const recipes = {
  link: extendLinkRecipe({
    slots: { base: "rounded-none" },
    variants: {
      color: { accent: "text-tertiary" },
      underline: {
        dotted: "underline decoration-dotted data-hovered:decoration-solid",
        // The kit's name, and none of its thickening under the pointer.
        always: "underline decoration-1",
      },
    },
    defaultVariants: { color: "accent", underline: "dotted" },
  }),
};

export const OwnColourAndUnderline: Story = {
  render: () => (
    <RecipesProvider recipes={recipes}>
      <Body>
        Read the <Link href="#terms">terms</Link>, the{" "}
        <Link href="#privacy" color="primary" underline="always">
          privacy notice
        </Link>{" "}
        and the rest.
      </Body>
    </RecipesProvider>
  ),
  play: async ({ canvasElement }) => {
    const link = (name: string) => within(canvasElement).getByRole("link", { name });
    const own = link("terms");
    const named = link("privacy notice");
    await expect(style(own).color).toBe(colorOf(own, "tertiary"));
    await expect(style(own).textDecorationStyle).toBe("dotted");
    await expect(style(named).color).toBe(colorOf(named, "primary"));
    await userEvent.hover(own);
    await expect(own).toHaveAttribute("data-hovered");
    await expect(style(own).textDecorationStyle).toBe("solid");
    await userEvent.hover(named);
    await expect(named).toHaveAttribute("data-hovered");
    await expect(style(named).textDecorationThickness).toBe("1px");
    await userEvent.unhover(named);
    await tabTo(own);
    await expect(style(own).outlineStyle).toBe("solid");
    await expect(style(own).borderRadius).toBe("0px");
    own.blur();
  },
};
