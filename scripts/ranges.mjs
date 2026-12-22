/* =============================================================================
   The range of every npm dependency the registry names

   `shadcn add` installs what registry.json names, as it names it: a bare
   name is its latest version, whatever major that is. So every dependency
   of every item is written `name@range`, the range the kit is built and
   tested on. scripts/build-registry.mjs writes it from here, and
   scripts/check-install.mjs refuses any other. No import: the build runs
   where no node_modules is installed.
   ========================================================================== */

/** The range of a package the registry names and the kit's package.json
    does not hold, each with why it is that one. None today. What goes here is
    a package a project needs and this repository never loads, a style sheet
    its entry CSS imports for one: no version of it is tested here, so the
    range is the major a fresh install takes, and its comment says so. */
export const RANGES_OUTSIDE_PACKAGE = {};

/** The range the kit declares a package at, or undefined. */
export const kitRange = (pkg, name) =>
  pkg.devDependencies?.[name] ??
  pkg.dependencies?.[name] ??
  RANGES_OUTSIDE_PACKAGE[name];
