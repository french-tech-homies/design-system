import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import {
  Breadcrumb,
  Breadcrumbs,
  extendBreadcrumbsRecipe,
} from "@french-tech-homies/design-system/components/Breadcrumbs";
import { extendLinkRecipe } from "@french-tech-homies/design-system/components/Link";
import { RecipesProvider } from "@french-tech-homies/design-system/recipes-provider";
import { colorOf, partOf, style, tabTo } from "../identity";

/**
 * A project's identity on the kit's path: its parts are its own recipe's, and
 * its links follow what the project's `Link` recipe makes of `hover`.
 */
const meta = {
  title: "MD3/Navigation/Breadcrumbs/Project identity",
  component: Breadcrumbs,
  parameters: { layout: "centered" },
} satisfies Meta<typeof Breadcrumbs>;

export default meta;
type Story = StoryObj;

// Once, outside every component.
const recipes = {
  breadcrumbs: extendBreadcrumbsRecipe({
    slots: {
      base: "text-label-large font-label-large",
      link: "rounded-none data-current:data-disabled:text-primary",
      separator: "text-primary",
    },
  }),
  link: extendLinkRecipe({
    variants: {
      // The names `LinkIdentity.stories.tsx` says to TypeScript.
      color: { accent: "text-tertiary" },
      underline: { dotted: "underline decoration-wavy", hover: "underline decoration-dotted" },
    },
    // A default of the project's links does not reach a path.
    defaultVariants: { color: "accent", underline: "dotted" },
  }),
};

export const OwnPath: Story = {
  render: () => (
    <RecipesProvider recipes={recipes}>
      <nav aria-label="Path">
        <Breadcrumbs>
          <Breadcrumb href="#drive">Team drive</Breadcrumb>
          <Breadcrumb>Invoices</Breadcrumb>
        </Breadcrumbs>
      </nav>
    </RecipesProvider>
  ),
  play: async ({ canvasElement }) => {
    const level = within(canvasElement).getByRole("link", { name: "Team drive" });
    const current = within(canvasElement).getByText("Invoices");
    await expect(style(level).textDecorationStyle).toBe("dotted");
    await expect(style(level).color).toBe(colorOf(level, "on-surface-variant"));
    await expect(style(current).color).toBe(colorOf(current, "primary"));
    await expect(style(partOf(canvasElement, "breadcrumb-separator")).color).toBe(
      colorOf(current, "primary"),
    );
    await tabTo(level);
    await expect(style(level).outlineStyle).toBe("solid");
    await expect(style(level).borderRadius).toBe("0px");
    level.blur();
  },
};
