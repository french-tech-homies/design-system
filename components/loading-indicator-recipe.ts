"use client";

import { createContext, type ReactNode } from "react";

import { useRecipe } from "../recipes-provider";

/**
 * What the components that draw a project's loading indicator share: the names
 * of its shapes, its recipe's type, the key `loadingIndicator` of
 * `RecipesProvider`, the context, and the hook a loading `Button` asks. It
 * holds no outline: those are in `./LoadingIndicator.tsx`, which a button
 * never imports, so a project that chooses no shapes does not carry them.
 */

/** One of the seven shapes the loading indicator can draw, by name. */
export type LoadingIndicatorShape =
  | "soft-burst"
  | "9-sided-cookie"
  | "pentagon"
  | "pill"
  | "sunny"
  | "4-sided-cookie"
  | "oval";

/** The shapes drawn, in order: one at least. */
export type LoadingIndicatorShapes = readonly [LoadingIndicatorShape, ...LoadingIndicatorShape[]];

/**
 * What a project chooses of the loading indicator: `shapes`, the ones it
 * draws, in the order it morphs through them. It is data where another
 * component's recipe is a `tv`, since which outlines are drawn is not a class.
 *
 * `draw` is made with it (`extendLoadingIndicatorRecipe`), never written by
 * hand: those shapes as a bare, silent svg in the text's colour, `size` px
 * wide, for a component that shows its own wait and has its own name.
 */
export type LoadingIndicatorRecipe = {
  readonly shapes: LoadingIndicatorShapes;
  readonly draw: (props: { size: number; className?: string }) => ReactNode;
};

declare module "../recipes-provider" {
  interface Recipes {
    loadingIndicator: LoadingIndicatorRecipe;
  }
}

/** A recipe for the loading indicators and the loading buttons under it alone.
    It wins over `RecipesProvider`, wherever each one sits; empty where none is
    given. */
export const LoadingIndicatorRecipeContext = createContext<LoadingIndicatorRecipe | null>(null);

/** The loading indicator the project chose, or null where it chose none. */
export const useChosenLoadingIndicator = () =>
  useRecipe("loadingIndicator", LoadingIndicatorRecipeContext, null);
