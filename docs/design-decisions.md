# Design decisions worth knowing

- **No ripple.** MD3's press ripple is approximated by the state-layer
  opacity, with a dip to 97 % on the compact controls. Deliberate: it keeps
  every press free of JS animation.
- **CSS moves the kit, and Motion only what changes place.** CSS animates what
  an element looks like: a fade, a slide, a dip, a size. It cannot animate a
  move to a place only the layout knows, so when a chip was removed the others jumped.
  That alone is Motion's (`motion`): in a `ChipGroup` or a `ChipSet` the chips
  glide to their new place, and a removed one stays until it has faded. So do
  the rows of a `GridList` put in another order, of a `Table` that is sorted and
  of a `Tree` whose level opens or closes. A component takes Motion from
  `glide.tsx` and nowhere else, which lint holds.
  - **What it costs.** Gzipped, without React: 12.4 kB with the first page that
    draws a chip, a list, a table or a tree, the kit's own part of it included,
    and 39.3 kB loaded after it, on demand. A page with none of them loads
    neither, where its bundler splits by page. Until the second part is there
    they work and do not glide.
  - **A curve and not a spring.** Motion's springs would not read the theme,
    and `DESIGN.md` promises that a look with a flat curve has no bounce
    anywhere. So a glide takes the theme's bounce curve and its 350 ms, read
    from the set's box as it starts. The price: a glide that a second change
    interrupts goes on from where the chip is, without its speed.
  - **Reduced motion** is read there too, by the `motion-safe:` classes that
    carry the times. Motion's own setting would stop a move and keep a fade.
  - **Only the place glides.** A chip that widens has its new width at once:
    Motion would scale it, and stretch its text.
  - **Rows are measured only when they may move.** The set reads the order of
    its rows from React Aria, and has Motion measure them when the same rows are
    in another order or a level opened or closed. A page that moves, a row that
    comes or goes, starts nothing.
  - **Up to 50 rows.** Measuring takes time before the first frame. On a
    production build with the processor slowed four times, a sort of a table is
    drawn after 182 ms without the glide and 232 ms with it at 50 rows, 260 and
    337 ms at 75, 335 and 404 ms at 100 (medians of 30). Above 50 rows shown,
    where the glide adds more than 50 ms, a change is drawn at once.
  - **A gliding table row carries its line.** The browser draws the lines of a
    table with collapsed borders on the table, and they stay behind when a row
    glides. So each row draws the line above it as a background too, on its way
    only. A pseudo-element would count as one more column, and one that inherits
    the row's border costs 200 ms a sort at 100 rows.
- **The rail's destinations glide by CSS.** `NavigationRail` turns its items
  from icon-over-label to icon-beside-label, which is a change of layout. But
  each part has two places only, both fixed lengths of Material's, so one
  anatomy serves both states and CSS moves its parts between them.
  - **One clock with the width.** The rail's width is a CSS transition. On the
    same time and curve its items cannot drift from it, and when the rail is
    turned back on its way the browser shortens every part's return alike.
    Motion would start each again at its full time. A page with a rail loads
    nothing more for it.
  - **Lengths, never percentages of the width.** A percentage of a box that is
    itself easing multiplies two moves, and the part bulges past its end. So a
    collapsed rail is 96 or 80dp (`isNarrow`), and no other width: its items
    would sit off centre.
- **Everything else moves by CSS.** Modal, ModalDialog, the modal sheets, the
  NavigationDrawer, Search and Tooltip move by CSS transitions on React Aria's
  `data-entering` / `data-exiting` states, their classes in `motion.ts`.
  Snackbar and a FAB menu's items come in by one from `@starting-style`, and
  what leaves of them and of a cleared badge is marked `data-exiting` by the
  kit itself. So do the pop-ups: Menu,
  ContextMenu, Popover, the lists of Select, ComboBox and PhoneField, the
  docked date picker, the colour picker and the preview card. The standard
  SideSheet
  collapses via a `grid-template-columns: 1fr → 0fr` transition, and the
  standard BottomSheet slides on a `translate` transition. Render them
  unconditionally and drive with `isOpen` — React Aria keeps the element
  mounted through the exit. ProgressIndicator and LoadingIndicator carry their
  keyframes in a `<style>` of their own.
- **A dialog grows out of the control that opened it**, and so does a modal
  side sheet. A caller drives a dialog with `isOpen` and says nothing of a
  trigger, so the kit finds it: `motion.ts` keeps the last press (pointer
  down, Enter or Space), and a panel that opens while it is held, or within
  300 ms of its end, takes its control. Later than that, something else opened
  the dialog. As the panel mounts and as it leaves, `MorphLayer` measures both
  boxes and writes the transform on the panel; the classes do the rest. A
  control that is gone, hidden or scrolled away is not gone back to.
- **A surface that grows in place changes size, where a dialog is scaled.**
  `GrowLayer` (`motion.ts`) takes the measures `MorphLayer` does, and moves the
  drawn layer's `inset` from the trigger's box to its own. A scale would
  stretch the outline and squeeze the row the head keeps from the trigger. The
  layer carries the look at rest too, so its corners, `corner-shape`, colour,
  outline and shadow are plain transitions, and no class is said twice.
- **`GrowSurface` is React Aria's popover, not modal, placed by the kit.** The
  popover gives the portal, so a card that clips does not cut the surface, its
  states, Escape and the way back of the focus; the `Dialog` in it keeps the
  focus inside. But React Aria puts a pop-up beside its trigger, and closes one
  that is not modal as soon as a box holding its trigger scrolls. So it is given
  a detached element for a trigger, and the kit writes the place over the real
  one.
- **A press outside does not fold a `GrowSurface` back**, where it closes a
  `Popover`. The page stays in use while it is open, so such a press is meant
  for the page, and what was typed in a form is not lost to it. Another
  `GrowSurface` opened does fold it: each keeps the focus inside, so of two only
  the last could be typed in. For its first
  half second the surface takes no pointer: a button that grows into its own
  confirmation may put the confirming button under the pointer, and a double
  click would press both.
- **A swipe leaves by the overlay's own exit.** A bottom sheet and a modal
  navigation drawer share one hook, `useSwipe` (`motion.ts`). It starts in the
  capture phase, since React Aria's buttons stop `pointerdown` from bubbling.
  The finger's place is a variable, `--swipe`, that the resting class reads:
  when the component closes, the `data-exiting` class overrides it and the
  browser goes on from there, over a time and a curve written from the
  finger's speed. An inline `translate` would hide that class, and React Aria
  would remove the panel at once. The sheet moves and is not squashed; one
  that goes to a lower height slides down whole, and its box is swapped once
  the rest is out of sight. The sheet is swiped by its handle, which a mouse
  drags too. The drawer has no handle, so only touch and pen swipe it: a mouse
  selects its text and drags its links.
- **A pop-up is uncovered, not scaled.** It unrolls from the edge that touches
  its trigger by a `clip-path`, so its text keeps its shape; a scale would
  squeeze it, and Material avoids one. The side is React Aria's
  `data-placement`. What the transition runs through is a number,
  `--motion-rolled`, and not the clip: a menu is placed before its items are
  in it, and one that is then flipped above its trigger must start from the
  other edge. At rest the clip stays 2rem outside the pop-up, which holds the
  kit's largest shadow (26 px) and would cut a theme's wider glow.
- **A dipping control keeps its press area.** One that shrinks slides out from
  under a pointer at its edge, and React Aria then drops the press. The loss
  grows with the width (10 px a side on a 700 px button), so a fixed margin
  does not do, and one that did would give a scrolling box something to
  scroll. The control's `::before` is scaled by the inverse of the dip, over
  the same time and curve (`pressArea`, `motion.ts`): what answers stays on
  the resting box throughout.
- **A leaving tab panel is measured before the page changes.** React Aria puts
  the new panel on the page in the commit that marks the old one as leaving,
  so by the first effect the old one has moved. `Tabs` reads its place with
  `getSnapshotBeforeUpdate`, the one hook React has for that and the reason
  for a class component there, then takes it out of the flow at that place.
  Both panels in one grid cell would hold the taller one's height, and what is
  below would jump late. While a panel slides it is 12 px out of the tabs, so
  they clip sideways for that long, or a box that scrolls would show a
  scrollbar and jump; at rest they do not, and a ring or a shadow is whole.
- **The month that leaves a calendar is a copy.** React Aria redraws one grid
  with new dates, so no old month is left to slide out, and that grid holds
  the focused day: keyed by month it would drop the focus. A second grid
  would draw the old month disabled, and a copied calendar state loses what
  React Aria keeps under the object itself. So `DatePicker` copies the drawn
  view with `getSnapshotBeforeUpdate`, as `Tabs` reads its place, and puts it
  in a box that is `inert` and `aria-hidden`, without an `id` or a
  `tabindex`, until it has faded. A change that comes before the new month
  was seen copies nothing: the first month goes on leaving, and the last one
  asked for comes, so a key held down does not keep the calendar blank.
- **Snackbars are a global queue, not a hook.** `snackbar(text, options)`
  works from any module (a mutation callback, a store); `<SnackbarRegion />`
  renders once per layout. One snackbar at a time, the newest replacing the
  one on screen, exactly as the spec's "consecutive snackbars" rule asks —
  there is no stacking option on purpose.
- **The snackbar that leaves is a copy.** React Aria takes a closed toast off
  the page at once, and its region with it once none is visible, which is how
  the focus goes back to where it was. Held in the region, the old one would
  keep that focus and be counted beside the new one. So `SnackbarRegion`
  subscribes to its queue, which speaks before React draws, and clones the old
  element where it stands: inert, hidden from assistive technology, stripped of
  its ids and roles, under the next snackbar. The queue's `wrapUpdate` was not
  taken: it is fixed when a queue is built, so it would miss a project's own,
  and the view transitions it is meant for need global CSS.
- **A badge's exit is its host's.** `Badge` holds no state,
  and a cleared one is no longer asked for: only the host knows the
  value it had. `useLeaving` (`motion.ts`) keeps that value until the
  transition has played; `Badge` has the classes, inert until it is marked
  `data-exiting`. The host's name follows the current value at once.
- **Card interaction states** come from a parent `GridListItem`
  (`group/grid-list-item`). Use `Card`/`ListItem` inside `GridList` when you want
  hover/press feedback.
- **A card is a container, and its root takes what places it and names it**:
  the element (`component`: `div`, `section`, `article` or `li`), `ref`, `id`,
  `role`, `style`, every `aria-*` and `data-*` attribute. It refuses every
  event handler and `tabIndex`, at the type: Material's directly actionable
  card, with its ripple, focus indicator and tab stop, is not built. Its parts
  are listed in its doc comment.
- **A tooltip is Material's: no arrow, plain above its trigger, rich below it
  from the start edge.** `showArrow` draws the arrow, `placement` takes a side
  or a corner (`"bottom start"`, `"top end"`), `variant` is honoured when
  given. A trigger that is no button is wrapped in `Focusable`, exported
  beside `Tooltip`, and must take focus itself.
- **A rich tooltip takes any content that is only read**: a headline, a
  supporting text, then children such as rows of label and value (a `<dl>`),
  a short list, an icon or a figure. It takes nothing that is operated or
  takes focus (a link, a button, a field), because a tooltip never takes
  focus and closes when its trigger loses it. So Material's rich tooltip
  buttons and its persistent tooltip are not built.
- **`StateLayer` keys on `isFocusVisible`**, not `isFocused`, so a mouse click
  doesn't leave a control looking permanently highlighted. The CSS-driven
  state layers (`group-data-focus-visible/button:state-opacity-focus`) follow
  the same rule.
- **Focus indicator is MD3's**: a 3px `secondary` ring offset 2px
  (`focusRing` in `utils.ts`), not shadcn's 2px primary ring. It is an
  outline, and its gap is not painted: on a card, a table or a sheet it shows
  that surface, not the page's ground.
- **`data-slot` on every root** (`button`, `card`, `chip`, `state-layer`,
  `modal`, …) plus `data-variant` / `data-size` where a variant exists — the
  shadcn convention, so consumers can target parts without reaching into
  class names.
- **`Button` and the assist `Chip` become links with `href`** (React Aria
  `Link`, same anatomy and states, routed through the router provider), and
  `Menu` items take `href` too — there is no `asChild` / slot pattern in the
  kit. `Button color="error"` is the destructive button MD3 does not define.
- **`Table` follows M2's data-table measurements on M3 roles** — M3 has no
  data-table page — with React Aria's sorting and selection: 52dp rows under
  a 56dp header, and with `density="dense"` 40dp under 44dp, the kit's own
  pair.
- **`IconButton` has Material's five sizes and four colour styles, and is
  round.** It squares a little when pressed and when selected. `filled` is the
  default colour style, Material's. The square shape, the narrow and wide
  widths and the tooltip on hover are not built.
- **`Button` carries Material's button model once**: five sizes (`xsmall`
  32px to `xlarge` 136px, `small` the default), round and square shapes with
  their pressed and selected corners, and toggles. `ButtonGroup`,
  `SplitButton` and the icon buttons in a group take their sizes, shapes and
  state layers from it. `SegmentedButton` is built, though Material no
  longer recommends it: for new work, `<ButtonGroup variant="connected">`.
- **There is no separate alert dialog.** MD3's dialogs page covers one
  component in two sizes; "alert" is a *use*, not a variant. So it is
  `<Dialog role="alertdialog">` — the ARIA role, plus `ModalDialog` turning
  light-dismiss off, because a click on the scrim must not answer a question
  that has to be answered. Escape still closes.
- **`PreviewTrigger` has no Material page either**, and neither does its
  category: a hover-opened card of arbitrary content is not in MD3. Use
  `Tooltip variant="rich"` — which *is* in the spec — when the content is
  only read; use `PreviewTrigger` when the reader operates it (a link, a
  button, a form). It opens on focus and on
  long press as well as on hover, so its trigger must be focusable.
- **`Disclosure` has no Material page.** M2 had an expansion panel; M3 dropped
  it and never replaced it, so `m3.material.io` has no accordion, disclosure or
  expansion-panel entry. The anatomy is assembled from MD3 parts — a 56dp list
  row with a state layer, `outline-variant` hairlines, the shape scale, MD3
  motion — the same way `Table` follows M2's data-table measurements on M3
  roles. The component's doc comment names every part it borrowed.
- **`Tag` and `Avatar` are not Material components.** MD3 has no static
  label pill (its badge, the kit's `Badge`, is the dot or count on an icon) and no standalone
  avatar; both exist because apps need them, drawn only in colour roles so
  they follow the palette. `Tag` is presentational — actions are chips.
- **A `Badge` can take a colour role, which Material's cannot.** Material
  draws every badge in `error`, and the default keeps it so. `color`
  (`primary`, `secondary`, `tertiary`, `error`, each on its own `on-` role, as
  `Meter` and `Tag` take theirs) is for a project whose colours carry their
  own meanings, where a count of what waits on the reader must not read as a
  failure. On the bar, the rail and the drawer, a destination's `badgeColor`
  carries it: `{ id: "runs", label: "Runs", icon: Play, badge: 3,
  badgeColor: "primary" }`. The drawer's count is its own label text and
  keeps its colour; only its dot takes the role.
- **One shell, three components.** `TopAppBar` titles the screen,
  `NavigationRail` runs down its leading edge in a medium or expanded window
  (collapsed at 96dp, expanded at 220dp — the spec's own two states) and
  `NavigationDrawer` is the full-height list, standard beside the content or
  modal over a scrim. All three are `<nav>`/`<header>` landmarks with
  `aria-current="page"`, never tab sets, and the app bar's title is a real
  heading. `BottomNavigation` stays the compact-window bar.
- **Server components**: a server page may draw any component of the kit.
  `Typography` and `StateLayer` are drawn on the server alone. `Tag`, `Card`,
  `Badge`, `Divider`, `EmptyState`, `Skeleton`, `ListItem`, `MenuItem`,
  `DialogContent` and `TopAppBar` are client parts since they have a recipe,
  as everything backed by React Aria is: a project's recipe reaches a
  component through a React context, which only a client part reads. One
  provider at the root then reaches them everywhere, inside other components
  included; a recipe handed over as a prop would have had to be repeated at
  each use. What a server page could do it still can: pass an icon component
  to `EmptyState`, `MenuItem` or `DialogContent`, a `renderImage` to
  `CardContent`, call `hasBadge`. Those five components keep a server-safe
  file in front of their client part (`Card.tsx`, `CardView.tsx`). The price,
  measured on a page of tags and cards in a Next app: 29.0 KB more script,
  gzipped, where nothing else on the page runs in the browser, and 2.6 KB
  beside a kit `Button`. The markup is still in the server's answer.
  `react-aria-components` is marked
  `client-only`, so `utils.ts` deliberately does not import it — that is why
  `composeTailwindRenderProps` sits in `render-props.ts` instead. Keep it that
  way if you extend the kit, or `cn()` stops working in Server Components.

