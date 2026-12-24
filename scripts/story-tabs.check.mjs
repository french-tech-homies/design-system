/** The story tests run in one tab unless the environment asks for more. */
import assert from "node:assert/strict";
import { test } from "node:test";

import { storyTabs } from "./story-tabs.mjs";

test("one tab, unless MD3_STORY_TABS asks for more", () => {
  assert.equal(storyTabs({}), 1);
  assert.equal(storyTabs({ CI: "1" }), 1);
  assert.equal(storyTabs({ MD3_STORY_TABS: "" }), 1);
  assert.equal(storyTabs({ MD3_STORY_TABS: "4" }), 4);
});

test("a value that is no number of tabs is refused", () => {
  for (const asked of ["0", "-1", "50%", "four", "2.5"]) {
    assert.throws(() => storyTabs({ MD3_STORY_TABS: asked }), /MD3_STORY_TABS/);
  }
});
