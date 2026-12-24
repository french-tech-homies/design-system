import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { extendTabsRecipe, Tab, TabList, TabPanel, Tabs } from "@french-tech-homies/design-system/components/Tabs";
import { RecipesProvider } from "@french-tech-homies/design-system/recipes-provider";
import { colorOf, CUT, expectCut, expectNoHover, expectRing, partOf, style } from "../identity";

/**
 * A project's identity on the kit's tabs: a variant of its own, which is the
 * default for every part, its selected tab by a rule, and no answer to the
 * pointer.
 */
const meta = {
  title: "MD3/Containment/Tabs/Project identity",
  component: Tabs,
  parameters: { layout: "centered" },
  args: { children: "" },
} satisfies Meta<typeof Tabs>;

export default meta;
type Story = StoryObj;

// The project says its name to TypeScript, once.
declare module "@french-tech-homies/design-system/components/Tabs" {
  interface TabsVariants {
    boxed: true;
  }
}

// Once, outside every component.
const recipes = {
  tabs: extendTabsRecipe({
    slots: { stateLayer: "group-hover/tab:opacity-0" },
    variants: {
      variant: {
        boxed: {
          list: "gap-2 after:hidden",
          tab: CUT,
          label: "text-on-surface-variant",
          stateLayer: "bg-on-surface",
          indicator: "absolute inset-0 -z-20 rounded-[inherit] [corner-shape:inherit] bg-tertiary-container",
          panel: "px-4",
        },
      },
    },
    compoundVariants: [
      { variant: "boxed", selection: "selected", class: { label: "text-on-tertiary-container" } },
    ],
    defaultVariants: { variant: "boxed" },
  }),
};

export const OwnVariantByDefault: Story = {
  render: () => (
    <RecipesProvider recipes={recipes}>
      <Tabs className="w-96">
        <TabList aria-label="Time range">
          <Tab id="day">Today</Tab>
          <Tab id="week">This week</Tab>
          <Tab id="year" isDisabled>
            This year
          </Tab>
        </TabList>
        <TabPanel id="day">Three boards moved.</TabPanel>
        <TabPanel id="week">Nine boards moved.</TabPanel>
      </Tabs>
    </RecipesProvider>
  ),
  play: async ({ canvasElement }) => {
    const tab = (name: string) => within(canvasElement).getByRole("tab", { name });
    const label = (name: string) => style(partOf(tab(name), "tab-label")).color;
    await expect(partOf(canvasElement, "tabs")).toHaveAttribute("data-variant", "boxed");
    await expectCut(tab("Today"));
    await expectCut(partOf(tab("Today"), "tab-indicator"));
    await expectCut(partOf(tab("This week"), "state-layer"));
    await expect(label("Today")).toBe(colorOf(tab("Today"), "on-tertiary-container"));
    await expect(label("This week")).toBe(colorOf(tab("This week"), "on-surface-variant"));
    // The kit's 38 % of a disabled tab holds over the project's value.
    await expect(label("This year")).toMatch(/\/ 0\.38\)|, 0\.38\)/);
    await expect(style(within(canvasElement).getByRole("tabpanel")).paddingInlineStart).toBe("16px");
    await expectNoHover(tab("This week"), partOf(tab("This week"), "state-layer"));
    await expectRing(tab("Today"), { inside: true });
  },
};
