/* =============================================================================
   A skill's pages, assembled from one part file per component

   A project's agent reads one page a skill. Here a component's own lines are
   in a file of the component's, skills/<skill>/parts/<component>.md, so two
   branches that change two components change two files. The registry build
   (scripts/build-registry.mjs) puts them together in built/skills/, which is
   what the skill items carry and git ignores.

   A page marks where the parts' texts go, by the name of a place:

     <!-- lines: recipes -->     on a line of its own: each part's text on the
                                 next line (table rows, bullets)
     <!-- blocks: sections -->   on a line of its own: the parts' texts with a
                                 blank line between two
     <!-- words: named-parts --> inside a sentence: the texts joined by ", "

   A part names the place each of its texts goes to, on a line of its own:

     <!-- recipes -->
     | `button` | `Button.tsx` | …

   Parts are taken in the order of the components' names. The indentation of a
   `lines` or `blocks` mark is given to every line that is not empty. What
   would leave a text out, or a mark in, is refused.

   Node builtins only: the build runs where no node_modules is installed.
   ========================================================================== */

import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

/** Where the build writes the assembled skills, one folder each. */
export const BUILT_SKILLS = "built/skills";

const PARTS = "parts";
const MARK = /^( *)<!-- (lines|blocks): ([a-z-]+) -->$|<!-- (words): ([a-z-]+) -->/gm;
const PLACE = /^<!-- ([a-z-]+) -->$/;

/** A part's texts by place, in the order it names them. */
function textsOf(name, part) {
  const texts = new Map();
  let place = null;
  for (const line of part.split("\n")) {
    const named = PLACE.exec(line)?.[1];
    if (named) {
      if (texts.has(named)) throw new Error(`${name}: names the place "${named}" twice`);
      texts.set((place = named), []);
    } else if (place) texts.get(place).push(line);
    else if (line.trim()) throw new Error(`${name}: "${line}" stands before the part's first place`);
  }
  for (const [named, lines] of texts) {
    const text = lines.join("\n").replace(/^\n+|\s+$/g, "");
    if (!text) throw new Error(`${name}: says nothing for the place "${named}"`);
    texts.set(named, text);
  }
  return texts;
}

/**
 * @param {Record<string, string>} pages  a skill's pages, file name → text
 * @param {Record<string, string>} parts  its parts, component → text
 * @returns {Record<string, string>} the pages with every mark filled
 */
export function fillPages(pages, parts) {
  const places = new Map();
  for (const component of Object.keys(parts).sort()) {
    const name = `${PARTS}/${component}.md`;
    for (const [place, text] of textsOf(name, parts[component])) {
      if (!places.has(place)) places.set(place, []);
      places.get(place).push({ name, text });
    }
  }
  const marked = new Set();
  const fill = (page) => (_, indent, block, blockPlace, _words, wordsPlace) => {
    const place = blockPlace ?? wordsPlace;
    if (marked.has(place)) throw new Error(`${page}: the place "${place}" is marked twice in the skill`);
    marked.add(place);
    const texts = places.get(place)?.map((p) => p.text);
    if (!texts) throw new Error(`${page}: no part says anything for the place "${place}"`);
    if (!block) return texts.join(", ");
    return texts.join(block === "blocks" ? "\n\n" : "\n").replace(/^(?=.)/gm, indent);
  };
  const filled = Object.fromEntries(
    Object.entries(pages).map(([page, text]) => [page, text.replace(MARK, fill(page))]),
  );
  for (const [place, [{ name }]] of places) {
    if (!marked.has(place)) throw new Error(`${name}: no page of the skill marks the place "${place}"`);
  }
  // A mark written another way would travel to a project as it is.
  for (const [page, text] of Object.entries(filled)) {
    const left = /<!--.*/.exec(text)?.[0];
    if (left) throw new Error(`${page}: "${left}" is not a mark`);
  }
  return filled;
}

/** Writes every skill of `from` to `to`, emptied first: its pages filled,
    its other files as they are.
    @returns {Record<string, string[]>} skill → the files written, sorted */
export function writeSkills(from, to) {
  rmSync(to, { recursive: true, force: true });
  const written = {};
  for (const skill of readdirSync(from).sort()) {
    const source = join(from, skill);
    const files = readdirSync(source).filter((f) => f !== PARTS).sort();
    const pages = files.filter((f) => f.endsWith(".md"));
    const texts = (folder, names, key = (f) => f) =>
      Object.fromEntries(names.map((f) => [key(f), readFileSync(join(folder, f), "utf8")]));
    const parts = existsSync(join(source, PARTS)) ? readdirSync(join(source, PARTS)) : [];
    const stray = parts.find((f) => !f.endsWith(".md"));
    if (stray) throw new Error(`${skill}/${PARTS}/${stray}: a part is a .md file`);
    let filled;
    try {
      filled = fillPages(
        texts(source, pages),
        texts(join(source, PARTS), parts, (f) => f.slice(0, -".md".length)),
      );
    } catch (error) {
      throw new Error(`${source}/${error.message}`, { cause: error });
    }
    mkdirSync(join(to, skill), { recursive: true });
    for (const f of files) {
      if (f in filled) writeFileSync(join(to, skill, f), filled[f]);
      else copyFileSync(join(source, f), join(to, skill, f));
    }
    written[skill] = files;
  }
  return written;
}
