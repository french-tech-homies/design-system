/* =============================================================================
   Rule checks for the assembled skill pages (scripts/skill-pages.mjs).

     npm run registry:check-install     # node's test runner

   One small page with the three kinds of mark, filled from two parts; then
   one fixture for each thing that would lose a text or ship a mark.
   ========================================================================== */

import assert from "node:assert/strict";
import { test } from "node:test";

import { fillPages } from "./skill-pages.mjs";

const PAGE = `# A page

| Key | File |
| :-- | :-- |
<!-- lines: rows -->

- The rule.
  <!-- lines: rules -->

Its parts: <!-- words: names -->; and no other.

<!-- blocks: sections -->

The end.
`;

// Given out of order: the names' order is the rule's, not the caller's.
const PARTS = {
  tag: `<!-- names -->
\`Tag\`

<!-- rows -->
| \`tag\` | \`Tag.tsx\` |

<!-- sections -->
### A tag

It costs $& and $1.
`,
  button: `<!-- rows -->
| \`button\` | \`Button.tsx\` |

<!-- rules -->
- **A button** dips:

  as it is pressed.

<!-- names -->
\`Button\`

<!-- sections -->
### A button
`,
};

test("a page's marks are filled from its parts, in the order of the components' names", () => {
  const other = "No mark here.\n";
  assert.deepEqual(fillPages({ "SKILL.md": PAGE, "other.md": other }, PARTS), {
    "other.md": other,
    "SKILL.md": `# A page

| Key | File |
| :-- | :-- |
| \`button\` | \`Button.tsx\` |
| \`tag\` | \`Tag.tsx\` |

- The rule.
  - **A button** dips:

    as it is pressed.

Its parts: \`Button\`, \`Tag\`; and no other.

### A button

### A tag

It costs $& and $1.

The end.
`,
  });
});

const page = (text) => ({ "SKILL.md": text });
const LINES = "<!-- lines: rows -->\n";

for (const [what, pages, parts, said] of [
  ["a mark no part fills", page(LINES), {}, /SKILL\.md: .*"rows"/],
  ["a place no page marks", page("No mark.\n"), { tag: "<!-- rows -->\nx\n" }, /parts\/tag\.md: .*"rows"/],
  [
    "a place marked twice in the skill",
    { ...page(LINES), "other.md": "In words: <!-- words: rows -->.\n" },
    { tag: "<!-- rows -->\nx\n" },
    /"rows"/,
  ],
  [
    "a part that names a place twice",
    page(LINES),
    { tag: "<!-- rows -->\nx\n<!-- rows -->\ny\n" },
    /parts\/tag\.md: .*"rows"/,
  ],
  ["text before a part's first place", page(LINES), { tag: "lost\n<!-- rows -->\nx\n" }, /parts\/tag\.md: "lost"/],
  ["a place a part leaves empty", page(LINES), { tag: "<!-- rows -->\n\n" }, /parts\/tag\.md: .*"rows"/],
  [
    "a mark written another way",
    page(`${LINES}<!-- rows: rules -->\n`),
    { tag: "<!-- rows -->\nx\n" },
    /SKILL\.md: "<!-- rows: rules -->"/,
  ],
]) {
  test(`refused: ${what}`, () => {
    assert.throws(() => fillPages(pages, parts), { message: said });
  });
}
