import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import {
  Badge,
  extendBadgeRecipe,
} from "@french-tech-homies/design-system/components/Badge";
import { IconButton } from "@french-tech-homies/design-system/components/IconButton";
import { RecipesProvider } from "@french-tech-homies/design-system/recipes-provider";
import { Bell } from "lucide-react";
import { colorOf, partOf, style } from "../identity";

/**
 * A project's identity on the kit's badge: a colour of its own, its default,
 * which reaches the badge an icon button draws.
 */
const meta = {
  title: "MD3/Communication/Badge/Project identity",
  component: Badge,
  parameters: { layout: "centered" },
} satisfies Meta<typeof Badge>;

export default meta;
type Story = StoryObj;

// The project says its names to TypeScript, once.
declare module "@french-tech-homies/design-system/components/Badge" {
  interface BadgeColors {
    waiting: true;
  }
}

// Once, outside every component.
const recipes = {
  badge: extendBadgeRecipe({
    variants: { color: { waiting: "bg-tertiary-container text-on-tertiary-container" } },
    compoundVariants: [{ size: "large", class: { base: "rounded-[3px]", text: "underline" } }],
    defaultVariants: { color: "waiting" },
  }),
};

export const OnAnIconButton: Story = {
  render: () => (
    <RecipesProvider recipes={recipes}>
      <div className="flex items-center gap-6">
        <IconButton variant="standard" icon={Bell} badge={3} aria-label="Alerts" />
        <Badge value="Late" color="error" />
      </div>
    </RecipesProvider>
  ),
  play: async ({ canvasElement }) => {
    const button = within(canvasElement).getByRole("button", { name: "Alerts, 3" });
    const own = partOf(button, "badge");
    await expect(own).toHaveAttribute("data-color", "waiting");
    await expect(style(own).backgroundColor).toBe(colorOf(own, "tertiary-container"));
    await expect(style(own).borderRadius).toBe("3px");
    await expect(style(partOf(own, "badge-text")).textDecorationLine).toBe("underline");
    const named = within(canvasElement).getByText("Late").closest('[data-slot="badge"]')!;
    await expect(style(named).backgroundColor).toBe(colorOf(named, "error"));
  },
};
