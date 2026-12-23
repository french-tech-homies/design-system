import type { UserEvent } from "@vitest/browser-playwright/context";

/**
 * CSS `:hover` needs a real pointer, and only the test runner has one: its
 * `vitest/browser` module throws on import anywhere else, Storybook's own
 * canvas included, where this resolves to `null` and the story only renders.
 * Under the runner a failed import is rethrown: returning `null` there would
 * leave the hover stories green having asserted nothing.
 */
export async function realPointer(): Promise<UserEvent | null> {
  try {
    // Typed through the provider: `vitest/browser`'s own types re-export a
    // package that only resolves from this workspace.
    const browser: object = await import("vitest/browser");
    return (browser as { userEvent: UserEvent }).userEvent;
  } catch (error) {
    // The flag Vitest's browser tester sets, and the one
    // `@storybook/addon-vitest` reads to know it runs under it.
    if ("__vitest_browser__" in globalThis) throw error;
    return null;
  }
}
