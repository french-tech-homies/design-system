/**
 * How many tabs the story tests open side by side: `MD3_STORY_TABS`, or one.
 *
 * One is what a person's run and an agent's get unless they ask for more: a
 * tab costs memory, and the machine is rarely theirs alone. The CI has its
 * runner to itself and asks for more (`.github/workflows/checks.yml`). What
 * each count costs is measured in `vitest.config.ts`.
 *
 * @param {Record<string, string | undefined>} env
 */
export function storyTabs(env) {
  const asked = env.MD3_STORY_TABS;
  if (!asked) return 1;
  // Refused, not read as one or as "every core": a typo would otherwise show
  // only as a slow run, or as a machine out of memory.
  if (!/^[1-9]\d*$/.test(asked)) {
    throw new Error(`MD3_STORY_TABS is a number of tabs, 1 or more, not "${asked}"`);
  }
  return Number(asked);
}
