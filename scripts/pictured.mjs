/**
 * Which stories keep a committed picture, said once: the story tests
 * (`.storybook/screenshot.setup.ts`) draw by it, and the CI's check of what is
 * committed (`scripts/check-screenshots.mjs`) counts by it.
 *
 * A picture is for a story whose point is how it looks: the catalog's, and a
 * component's under a project's identity. A behaviour test
 * (`MD3/Interactions/*`) and `MD3/Your theme` assert what they are about, and
 * keep none. One colour scheme is enough: the other is the same drawing
 * through the same roles.
 *
 * It runs in the browser too, so it imports nothing.
 */

/** Where the pictures are, under `screenshots/`: the one preset tested. */
export const PICTURED_PRESET = "material";
/** The one colour scheme pictures are taken in. */
export const PICTURED_THEME = "dark";

/** The starts of the ids Storybook makes of those two titles. */
const UNPICTURED = ["md3-interactions-", "md3-your-theme--"];

/**
 * Whether the story of this id keeps a picture.
 * @param {string} id
 */
export function isPictured(id) {
  return !UNPICTURED.some((start) => id.startsWith(start));
}
