/**
 * Waits for the CSS transitions running on the page to end.
 *
 * A computed style read right after a state is set is still the one the
 * transition starts from. An assertion that a state changes nothing passes
 * there whatever the component does: it is asked after this.
 */
export async function settled() {
  // Reading the animations applies the styles just set, so a transition they
  // start is among them.
  const running = document.getAnimations().filter((a) => a instanceof CSSTransition);
  // One that is cancelled (its element left, its state changed back) rejects.
  await Promise.allSettled(running.map((a) => a.finished));
}
