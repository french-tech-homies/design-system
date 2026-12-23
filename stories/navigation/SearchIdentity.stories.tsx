import type { Meta, StoryObj } from "@storybook/react-vite";
import * as React from "react";
import { expect, screen, userEvent, waitFor } from "storybook/test";
import {
  extendSearchBarRecipe,
  extendSearchViewItemRecipe,
  extendSearchViewRecipe,
  SearchBar,
  SearchView,
  SearchViewItem,
} from "@french-tech-homies/design-system/components/Search";
import { RecipesProvider } from "@french-tech-homies/design-system/recipes-provider";

/**
 * A project's identity on the kit's search: the bar (`searchBar`), the view it
 * opens (`searchView`) and its results (`searchViewItem`), each a recipe.
 */
// `SearchView` is generic, so the meta does not bind `component`.
const meta = {
  title: "MD3/Navigation/Search/Project identity",
  parameters: { layout: "padded" },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

declare module "@french-tech-homies/design-system/components/Search" {
  interface SearchViewVariants {
    flat: true;
  }
}

const CUT = "rounded-none rounded-tr-[12px] rounded-bl-[12px] [corner-shape:bevel]";
const searchBar = extendSearchBarRecipe({
  slots: { base: `${CUT} shadow-none data-open:bg-surface-container-highest` },
});
const recipes = {
  searchBar,
  searchView: extendSearchViewRecipe({
    variants: {
      variant: {
        flat: {
          dialog: "bg-surface-container-lowest",
          header: "border-b-2 border-outline-variant",
        },
        // Material's name, with none of its pill.
        contained: { dialog: "bg-surface-container", header: "bg-surface-container-highest" },
      },
    },
    compoundVariants: [
      {
        variant: "flat",
        layout: "docked",
        class: { dialog: `${CUT} overflow-hidden border border-outline-variant` },
      },
    ],
    defaultVariants: { variant: "flat" },
  }),
  searchViewItem: extendSearchViewItemRecipe({
    slots: { stateLayer: "bg-tertiary", label: "text-title-small font-title-small" },
  }),
};

const Page = ({ children }: { children: React.ReactNode }) => (
  <RecipesProvider recipes={recipes}>
    <div className="flex h-96 w-[480px] flex-col gap-6 bg-surface p-4">{children}</div>
  </RecipesProvider>
);
const results = ["Plants", "Planters"].map((name) => (
  <SearchViewItem key={name} id={name} label={name} />
));
const style = (el: Element) => getComputedStyle(el);
const part = (root: ParentNode, slot: string) =>
  root.querySelector<HTMLElement>(`[data-slot="${slot}"]`)!;

/** The project's bar: its state layer keeps inside its corners, and its
 *  icons' layers inside theirs. The hint of a query typed is `on-surface`. */
export const ItsOwnBar: Story = {
  render: () => (
    <Page>
      <SearchBar placeholder="Search messages" />
      <SearchView placeholder="Search the shop" defaultInputValue="Seed trays">
        {results}
      </SearchView>
      <SearchView placeholder="Search the garden">{results}</SearchView>
    </Page>
  ),
  play: async ({ canvasElement }) => {
    for (const slot of ["search-bar", "search-view"]) {
      const bar = part(canvasElement, slot);
      const layer = part(bar, "state-layer");
      await expect(style(bar).borderTopRightRadius).toBe("12px");
      await expect(style(layer).borderTopRightRadius).toBe("12px");
      await expect(style(layer).getPropertyValue("corner-shape")).toBe(
        style(bar).getPropertyValue("corner-shape"),
      );
    }
    const [query, hint] = canvasElement.querySelectorAll('[data-slot="search-view-hint"]');
    await expect(style(query!).color).not.toBe(style(hint!).color);
  },
};

/** The view the project's bar opens, in the project's variant by default. */
export const ItsOwnView: Story = {
  render: () => (
    <Page>
      <SearchView placeholder="Search the shop">{results}</SearchView>
    </Page>
  ),
  play: async ({ canvasElement }) => {
    const bar = part(canvasElement, "search-view");
    await expect(bar).toHaveAttribute("data-variant", "flat");
    const rest = style(bar).backgroundColor;
    await userEvent.click(part(bar, "search-view-trigger"));
    const dialog = await screen.findByRole("dialog");
    await expect(style(dialog).borderTopRightRadius).toBe("12px");
    await expect(style(dialog).boxShadow).toBe("none");
    // Told from a press: the bar is marked while its view is open.
    await expect(bar).toHaveAttribute("data-open");
    await expect(style(bar).backgroundColor).not.toBe(rest);
    // The height is the layout's.
    await expect(style(part(dialog, "search-view-header")).height).toBe("56px");
    await expect(part(dialog, "search-view-item").querySelector('[data-slot="state-layer"]')).toHaveClass(
      "bg-tertiary",
    );
  },
};

/** A name Material has, redefined: this `contained` is no pill and has no
 *  shadow, and keeps the header's height, which is the layout's. */
export const AMaterialNameRedefined: Story = {
  render: () => (
    <Page>
      <SearchView placeholder="Search the shop" variant="contained" defaultOpen>
        {results}
      </SearchView>
    </Page>
  ),
  play: async () => {
    const header = part(await screen.findByRole("dialog"), "search-view-header");
    await expect(style(header).borderTopLeftRadius).toBe("0px");
    await expect(style(header).boxShadow).toBe("none");
    await expect(style(header).height).toBe("56px");
  },
};

/** The keyboard's ring around the project's bar, from the button inside it. */
export const KeyboardRing: Story = {
  render: () => (
    <Page>
      <SearchView placeholder="Search the shop">{results}</SearchView>
    </Page>
  ),
  play: async ({ canvasElement }) => {
    const bar = part(canvasElement, "search-view");
    await userEvent.tab();
    await expect(part(bar, "search-view-trigger")).toHaveFocus();
    await waitFor(() => expect(style(bar).outlineStyle).toBe("solid"));
    await expect(style(bar).borderTopRightRadius).toBe("12px");
  },
};
