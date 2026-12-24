<!-- motion -->
- **A `GrowSurface` moves by itself**, out of the button or the FAB beside it
  in its `GrowTrigger` and back into it. A folded one stays on the page for
  200 ms: a test waits for it to go. An open one takes no pointer for its
  first 500 ms, so that a double click does not answer it: a test that clicks
  in it waits for that too.

<!-- named-parts -->
`GrowSurface`
