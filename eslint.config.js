import reactHooks from "eslint-plugin-react-hooks";
import storybook from "eslint-plugin-storybook";
import tseslint from "typescript-eslint";

// React hooks, TypeScript and Storybook rules, with no Next.js preset (the kit imports Next only
// in adapters/next.tsx and must stay usable outside a Next app).
const reactHooksRecommended =
  reactHooks.configs?.flat?.recommended ??
  reactHooks.configs?.["recommended-latest"] ??
  reactHooks.configs?.recommended;

// Motion is taken from `glide.tsx`, which loads it, times it by the theme and stills it under
// reduced motion. A later block replaces this rule's options whole, so each one names it.
const motionFromGlide = {
  regex: "^(motion|framer-motion)(/|$)",
  message: "Take Motion from glide.tsx.",
};

export default tseslint.config(
  {
    ignores: [
      "storybook-static/**",
      ".storybook/**",
      "scripts/**",
      "skills/**",
      "built/**",
      "tokens/*.mjs",
    ],
  },
  ...tseslint.configs.recommendedTypeChecked,
  ...tseslint.configs.stylisticTypeChecked,
  ...storybook.configs["flat/recommended"],
  ...(reactHooksRecommended ? [reactHooksRecommended] : []),
  {
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    rules: {
      "@typescript-eslint/prefer-nullish-coalescing": "off",
      "@typescript-eslint/consistent-type-imports": "off",
      "@typescript-eslint/array-type": "off",
      "@typescript-eslint/no-empty-object-type": "off",
      "@typescript-eslint/consistent-type-definitions": "off",
      "@typescript-eslint/no-unused-vars": ["warn", { argsIgnorePattern: "^_" }],
      "@typescript-eslint/require-await": "off",
      "@typescript-eslint/no-misused-promises": [
        "error",
        { checksVoidReturn: { attributes: false } },
      ],
    },
  },
  {
    files: ["**/*.{js,mjs,cjs,jsx,ts,tsx}"],
    plugins: { "react-hooks": reactHooks },
    rules: {
      "react-hooks/set-state-in-effect": "warn",
      "react-hooks/immutability": "warn",
      "react-hooks/refs": "warn",
      "react-hooks/purity": "warn",
      "react-hooks/preserve-manual-memoization": "warn",
      "react-hooks/incompatible-library": "warn",
    },
  },
  {
    files: [
      "components/**",
      "primitives/**",
      "adapters/**",
      "blocks/**",
      "*.{ts,tsx}",
    ],
    ignores: ["glide.tsx", "glide-features.ts"],
    rules: {
      "no-restricted-imports": ["error", { patterns: [motionFromGlide] }],
    },
  },
  {
    // A button draws the project's shapes through its recipe: importing them would put their
    // outlines in every bundle that holds a button.
    files: ["components/Button.tsx", "components/loading-indicator-recipe.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            motionFromGlide,
            {
              regex: "/LoadingIndicator(\\.tsx)?$",
              message: "Draw the recipe useChosenLoadingIndicator() gives: this file holds no outline.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["**/*.d.ts"],
    rules: { "@typescript-eslint/no-explicit-any": "off" },
  },
  {
    files: ["**/*.js", "**/*.cjs", "**/*.mjs"],
    ...tseslint.configs.disableTypeChecked,
  },
);
