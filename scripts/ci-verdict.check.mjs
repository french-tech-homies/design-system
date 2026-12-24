/* =============================================================================
   Rule checks for the one job the branch protection waits on
   (.github/workflows/checks.yml).

     npm run storybook:check     # node's test runner, with the serve checks

   A job added to checks.yml that the verdict does not need, or a verdict that
   is skipped when a job fails, would let a red pull request read as green.
   ========================================================================== */

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { parse } from "yaml";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const committed = () => parse(readFileSync(join(root, ".github/workflows/checks.yml"), "utf8"));

/** The name the branch protection and the factory know. */
const NAME = "Tokens, registry & Storybook";

/** Whether the verdict passes when each job ended as `resultOf` says, by
    running its own step with the results GitHub would hand it. */
function passes({ jobs }, resultOf) {
  const [verdict, ...more] = Object.values(jobs).filter((job) => job.name === NAME);
  assert.ok(verdict && !more.length, `one job is named "${NAME}"`);
  assert.equal(verdict.if, "always()", "a skipped check counts as passed");
  const [step] = verdict.steps;
  const env = Object.fromEntries(
    Object.entries(step.env).map(([key, value]) => {
      const job = /^\$\{\{ needs\.(\w+)\.result \}\}$/.exec(value)?.[1];
      assert.ok(verdict.needs.includes(job), `${key} reads a job the verdict needs`);
      return [key, resultOf(job)];
    }),
  );
  return spawnSync("bash", ["-e", "-c", step.run], { env: { ...process.env, ...env } }).status === 0;
}

/** The jobs whose failure the verdict would let through. */
const letThrough = (workflow) =>
  Object.entries(workflow.jobs)
    .filter(([, job]) => job.name !== NAME)
    .map(([id]) => id)
    .filter((id) =>
      ["failure", "cancelled", "skipped"].some((bad) =>
        passes(workflow, (job) => (job === id ? bad : "success")),
      ),
    );

test("the verdict passes when every other job did, and only then", () => {
  assert.ok(passes(committed(), () => "success"));
  assert.deepEqual(letThrough(committed()), []);
});

test("a job the verdict does not read is found", () => {
  const workflow = committed();
  workflow.jobs.added = { name: "Added" };
  assert.deepEqual(letThrough(workflow), ["added"]);
});
