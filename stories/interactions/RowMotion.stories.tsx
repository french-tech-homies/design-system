import type { Meta, StoryObj } from "@storybook/react-vite";
import { visualElementStore } from "motion/react";
import React from "react";
import {
  ListLayout,
  type SortDescriptor,
  TableLayout,
  useDragAndDrop,
  useListData,
  Virtualizer,
} from "react-aria-components";
import { flushSync } from "react-dom";
import { createRoot, hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { expect, fireEvent, fn, userEvent, waitFor, within } from "storybook/test";

import Chip, { ChipSet } from "@french-tech-homies/design-system/components/Chip";
import {
  GridList,
  GridListDragHandle,
  GridListItem,
} from "@french-tech-homies/design-system/components/GridList";
import ListItem from "@french-tech-homies/design-system/components/ListItem";
import {
  Cell,
  Column,
  Row,
  Table,
  TableBody,
  TableHeader,
} from "@french-tech-homies/design-system/components/Table";
import { Tree, TreeItem } from "@french-tech-homies/design-system/components/Tree";

import { held, type Move, movesMisses, movesOf } from "./motion-moves";
import { token } from "./motion-reading";

/**
 * Rows glide to their new place (`glide.tsx`): what the rows of a list, a
 * table and a tree do, frame by frame, when they are put in another order or
 * a level opens or closes, and that nothing else moves them. The reader of
 * these moves is proved by `MD3/Interactions/Chip motion`.
 */
const meta = {
  title: "MD3/Interactions/Row motion",
  parameters: { layout: "padded" },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/* ---- what the tests read ----------------------------------------------- */

const rowsIn = (root: Element) => () =>
  root.querySelectorAll<HTMLElement>(
    '[data-slot="grid-list-item"], [data-slot="table-row"], [data-slot="tree-item"]',
  );
const named = (root: Element, name: string) =>
  [...rowsIn(root)()].find((row) => row.textContent.startsWith(name))!;
const orderIn = (root: Element) =>
  [...rowsIn(root)()].map((row) => row.textContent.split(" ")[0]);
const press = (root: Element, name: string) => () =>
  fireEvent.click(within(root as HTMLElement).getByRole("button", { name }));

const far = ({ start, end }: Move) =>
  start ? Math.hypot(end.x - start.x, end.y - start.y) : 0;
const frame = () =>
  new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

/** Each row that changes place starts where it was, goes there without going
    past it, and rests there in time, where the layout has it. */
async function expectToGlide(moves: Map<Element, Move>) {
  await expect(movesMisses(moves)).toEqual([]);
  const glided = [...moves].filter(([, move]) => far(move) > 5);
  await expect(glided.length).toBeGreaterThan(0);
  for (const [el, move] of glided) {
    const first = move.path[0]!;
    await expect(Math.abs(first.y - move.start!.y)).toBeLessThan(1);
    await expect(move.path.some((at) => Math.abs(at.y - first.y) > 1 && Math.abs(at.y - move.end.y) > 1)).toBe(true);
    await expect(move.overshoot).toBeLessThan(0.5);
    // In the first frame at or after the theme's time.
    await expect(move.restsAt).toBeLessThan(token("medium-2") + 1000 / 60);
    const box = (el as HTMLElement).offsetParent!.getBoundingClientRect();
    await expect(
      Math.abs(move.end.y - box.y - (el as HTMLElement).offsetTop),
    ).toBeLessThan(1);
  }
  return glided.map(([el]) => el);
}

type Commands = { reducedMotion: (on: boolean) => Promise<void> };
type Runner = {
  commands: Commands;
  userEvent: {
    dragAndDrop: (
      from: Element,
      to: Element,
      options: {
        sourcePosition: { x: number; y: number };
        targetPosition: { x: number; y: number };
        steps: number;
      },
    ) => Promise<void>;
  };
};

/** The runner's browser, which alone can switch the reduced motion setting
    and drag with a real pointer; null in Storybook's own page. */
const runner = async () =>
  "__vitest_browser__" in globalThis
    ? ((await import("vitest/browser")) as unknown as Runner)
    : null;

/* ---- the list ---------------------------------------------------------- */

const DISHES = ["Soup", "Salad", "Pasta", "Risotto", "Tart"];

function Menu() {
  const list = useListData({
    initialItems: DISHES.map((name) => ({ id: name, name })),
  });
  const { dragAndDropHooks } = useDragAndDrop({
    getItems: (keys) => [...keys].map((key) => ({ "text/plain": String(key) })),
    onReorder({ keys, target }) {
      if (target.dropPosition === "before") list.moveBefore(target.key, keys);
      else list.moveAfter(target.key, keys);
    },
  });
  return (
    <GridList
      aria-label="Menu"
      items={list.items}
      dragAndDropHooks={dragAndDropHooks}
      className="w-72"
    >
      {({ name }) => (
        <GridListItem textValue={name}>
          <ListItem
            headline={name}
            // Rows of two heights: a move is not one row's height.
            supportingText={name === "Pasta" ? "Of the day" : undefined}
            trailingElement={<GridListDragHandle aria-label={`Drag ${name}`} />}
          />
        </GridListItem>
      )}
    </GridList>
  );
}

/** By the keyboard: the line shows where the row will land, the rows glide,
    and the row that was moved has the focus and its ring all along. */
export const ListRowsGlide: Story = {
  render: () => <Menu />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const rows = rowsIn(canvasElement);
    const soup = named(canvasElement, "Soup");
    await userEvent.tab();
    await userEvent.keyboard("{ArrowRight}");
    await expect(canvas.getByRole("button", { name: "Drag Soup" })).toHaveFocus();
    const place = () => document.activeElement?.getAttribute("aria-label") ?? "";
    await userEvent.keyboard("{Enter}");
    await waitFor(() => expect(place()).toMatch(/insert/i));
    while (place() !== "Insert between Pasta and Risotto") {
      const before = place();
      await userEvent.keyboard("{ArrowDown}");
      await waitFor(() => expect(place()).not.toBe(before));
    }
    const line = canvasElement
      .querySelector(".react-aria-DropIndicator[data-drop-target]")!
      .getBoundingClientRect();
    await expect(
      Math.abs(line.y - named(canvasElement, "Pasta").getBoundingClientRect().bottom),
    ).toBeLessThan(2);
    await expect(
      Math.abs(line.y - named(canvasElement, "Risotto").getBoundingClientRect().y),
    ).toBeLessThan(2);

    const focused: boolean[] = [];
    const moves = await movesOf(rows, () => userEvent.keyboard("{Enter}"), {
      during: () => focused.push(document.activeElement === soup),
    });
    await expect(orderIn(canvasElement)).toEqual([
      "Salad",
      "PastaOf",
      "Soup",
      "Risotto",
      "Tart",
    ]);
    const glided = await expectToGlide(moves);
    await expect(glided).toHaveLength(3);
    await expect(glided).toContain(soup);
    // Once React Aria has given it back, and never lost again.
    await expect(focused.indexOf(true)).toBeGreaterThan(-1);
    await expect(focused.indexOf(true)).toBeLessThan(3);
    await expect(focused.lastIndexOf(false)).toBeLessThan(focused.indexOf(true));
    await expect(soup).toHaveAttribute("data-focus-visible");
    await expect(getComputedStyle(soup, "::after").outlineStyle).toBe("solid");
  },
};

export const ListRowsGlideByPointer: Story = {
  render: () => <Menu />,
  play: async ({ canvasElement }) => {
    const browser = await runner();
    if (!browser) return;
    const [soup, pasta] = ["Soup", "Pasta"].map((n) => named(canvasElement, n));
    const moves = await movesOf(rowsIn(canvasElement), async () => {
      await browser.userEvent.dragAndDrop(soup!, pasta!, {
        sourcePosition: { x: 40, y: 20 },
        targetPosition: { x: 40, y: pasta!.offsetHeight - 3 },
        // A drop is where the pointer was last seen over the list.
        steps: 10,
      });
      await waitFor(() => expect(orderIn(canvasElement)[2]).toBe("Soup"));
    });
    await expect(await expectToGlide(moves)).toHaveLength(3);
  },
};

/* ---- the table --------------------------------------------------------- */

const STOCK = [
  { id: "flour", name: "Flour", left: 12 },
  { id: "rice", name: "Rice", left: 3 },
  { id: "sugar", name: "Sugar", left: 30 },
  { id: "tea", name: "Tea", left: 7 },
];

function Stock() {
  const [sort, setSort] = React.useState<SortDescriptor>({
    column: "name",
    direction: "ascending",
  });
  const down = sort.direction === "descending" ? -1 : 1;
  const items = STOCK.toSorted(
    (a, b) =>
      down *
      (sort.column === "left" ? a.left - b.left : a.name < b.name ? -1 : 1),
  );
  return (
    <Table
      aria-label="Stock"
      className="w-120 table-fixed"
      selectionMode="multiple"
      defaultSelectedKeys={["rice"]}
      sortDescriptor={sort}
      onSortChange={setSort}
    >
      <TableHeader>
        <Column id="name" isRowHeader allowsSorting className="w-32">
          Name
        </Column>
        <Column id="left" allowsSorting align="end" className="w-24">
          Left
        </Column>
        <Column id="tags">Tags</Column>
      </TableHeader>
      <TableBody items={items}>
        {({ name, left }) => (
          <Row className={name === "Tea" ? "border-0" : undefined}>
            <Cell>{name}</Cell>
            <Cell>{left}</Cell>
            <Cell>
              <ChipSet role="group" aria-label={`Tags of ${name}`}>
                <Chip variant="input" onRemove={fn()}>
                  {`Shelf ${left}`}
                </Chip>
              </ChipSet>
            </Cell>
          </Row>
        )}
      </TableBody>
    </Table>
  );
}

/** By its heading. A row keeps its line and its cells their columns as it
    glides, and a chip in a cell its place in the row. At rest a row draws
    nothing that the table does not. */
export const TableRowsGlide: Story = {
  render: () => <Stock />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const rows = rowsIn(canvasElement);
    const cells = [...canvasElement.querySelectorAll("td, th")];
    const lefts = () => cells.map((cell) => cell.getBoundingClientRect().x);
    const chips = [
      ...canvasElement.querySelectorAll<HTMLElement>('[data-slot="chip"]'),
    ];
    const inRow = () =>
      chips.map(
        (chip) =>
          chip.getBoundingClientRect().y -
          chip.closest("tr")!.getBoundingClientRect().y,
      );
    const rest = { lefts: lefts(), inRow: inRow() };
    const furthest = { left: 0, chip: 0 };
    const lines = new Map<Element, Partial<CSSStyleDeclaration>>();
    const most = (now: number[], then: number[]) =>
      Math.max(...now.map((at, i) => Math.abs(at - then[i]!)));

    const moves = await movesOf(
      rows,
      () => userEvent.click(canvas.getByRole("columnheader", { name: /Left/ })),
      {
        during: (at) => {
          if (at > 40 && at < 60)
            for (const row of rows()) {
              const { backgroundImage, backgroundSize, backgroundPosition } =
                getComputedStyle(row);
              lines.set(row, { backgroundImage, backgroundSize, backgroundPosition });
            }
          furthest.left = Math.max(furthest.left, most(lefts(), rest.lefts));
          furthest.chip = Math.max(furthest.chip, most(inRow(), rest.inRow));
        },
      },
    );
    await expect(orderIn(canvasElement)).toEqual(
      ["Rice", "Tea", "Flour", "Sugar"].map(
        (name): unknown => expect.stringContaining(name),
      ),
    );
    await expect(await expectToGlide(moves)).toHaveLength(4);
    await expect(furthest.left).toBeLessThan(0.5);
    await expect(furthest.chip).toBeLessThan(0.5);
    await expect(named(canvasElement, "Rice")).toHaveAttribute(
      "aria-selected",
      "true",
    );

    // On its way a row carries, at its top edge, the line the table draws there.
    const color = getComputedStyle(named(canvasElement, "Rice")).borderBottomColor;
    for (const name of ["Rice", "Tea", "Sugar"])
      await expect(lines.get(named(canvasElement, name))).toEqual({
        backgroundImage: `linear-gradient(${color} 0px, ${color} 0px)`,
        backgroundSize: "100% 1px",
        backgroundPosition: "0% 0%",
      });
    // The row before it, Tea, has none.
    await expect(lines.get(named(canvasElement, "Flour"))!.backgroundImage).toBe("none");
    for (const row of rows())
      await expect(getComputedStyle(row).backgroundImage).toBe("none");
  },
};

/* ---- the tree ---------------------------------------------------------- */

function Files() {
  return (
    <Tree
      aria-label="Files"
      selectionMode="single"
      defaultExpandedKeys={["finance"]}
      className="w-72"
    >
      <TreeItem id="about" title="About" />
      <TreeItem id="finance" title="Finance">
        <TreeItem id="invoices" title="Invoices">
          <TreeItem id="november" title="November" />
        </TreeItem>
        <TreeItem id="budget" title="Budget" />
      </TreeItem>
      <TreeItem id="design" title="Design" />
      <TreeItem id="legal" title="Legal" />
    </Tree>
  );
}

const chevron = (root: Element, name: string) =>
  within(named(root, name)).getByRole("button");

/** The rows below a level glide as it closes and opens. A closed level's
    fade where they were, inert, and are whole again if it opens meanwhile. */
export const TreeRowsMakeRoom: Story = {
  render: () => <Files />,
  play: async ({ canvasElement }) => {
    const rows = rowsIn(canvasElement);
    const row = (name: string) => named(canvasElement, name);
    const toggle = () => userEvent.click(chevron(canvasElement, "Finance"));
    const below = [row("Design"), row("Legal")];
    const level = [row("Invoices"), row("Budget")];

    const seen: string[] = [];
    const closed = await movesOf(rows, toggle, {
      during: (at) => {
        if (at > 80 && at < 120)
          for (const el of level)
            seen.push(getComputedStyle(el).position, String(el.inert));
      },
    });
    await expect(await expectToGlide(closed)).toEqual(below);
    await expect(new Set(seen)).toEqual(new Set(["absolute", "true"]));
    for (const el of level) {
      const { start, path, goneAt } = closed.get(el)!;
      await expect(goneAt).toBeGreaterThan(100);
      // A frame more: the page is read after the one that ends it.
      await expect(goneAt!).toBeLessThanOrEqual(token("short-4") + 17);
      const fades = path.map((at) => at.opacity);
      await expect(fades).toEqual(fades.toSorted((a, b) => b - a));
      await expect(fades.at(-1)!).toBeLessThan(0.5);
      await expect(
        path.filter((at) => Math.hypot(at.x - start!.x, at.y - start!.y) > 0.5),
      ).toEqual([]);
    }
    await expect(orderIn(canvasElement)).toEqual([
      "About",
      "Finance",
      "Design",
      "Legal",
    ]);

    const opened = await movesOf(rows, toggle);
    await expect(await expectToGlide(opened)).toEqual(below);
    // A row that comes has nowhere to come from: it is there at once.
    await expect(opened.get(row("Budget"))!.path[0]!.opacity).toBe(1);

    const back = await movesOf(rows, toggle, {
      during: async (at) => {
        if (at > 90 && at < 110)
          await fireEvent.click(chevron(canvasElement, "Finance"));
      },
    });
    await expect(row("Finance")).toHaveAttribute("aria-expanded", "true");
    for (const name of ["Invoices", "Budget"]) {
      await expect(row(name).inert).toBe(false);
      await expect(back.get(row(name))!.end.opacity).toBe(1);
    }
    // The ones below turn round where they are, and end where they were.
    for (const el of below) {
      const { start, path, end } = back.get(el)!;
      const ys = path.map((at) => at.y);
      await expect(end.y).toBeCloseTo(start!.y, 0);
      await expect(Math.max(...ys)).toBeLessThan(start!.y + 0.5);
      await expect(Math.min(...ys)).toBeLessThan(start!.y - 50);
    }
  },
};

/* ---- what must not move ------------------------------------------------ */

type Kind = "list" | "table" | "tree";
const KINDS: Kind[] = ["list", "table", "tree"];

/** The same rows, drawn by each of the three. In a tree they are a level's. */
function Collection({ kind, ids, open = true }: { kind: Kind; ids: string[]; open?: boolean }) {
  if (kind === "list")
    return (
      <GridList aria-label="Rows" items={ids.map((id) => ({ id }))}>
        {({ id }) => (
          <GridListItem textValue={id}>
            <ListItem headline={id} />
          </GridListItem>
        )}
      </GridList>
    );
  if (kind === "table")
    return (
      <Table aria-label="Rows">
        <TableHeader>
          <Column isRowHeader>Name</Column>
        </TableHeader>
        <TableBody items={ids.map((id) => ({ id }))}>
          {({ id }) => (
            <Row>
              <Cell>{id}</Cell>
            </Row>
          )}
        </TableBody>
      </Table>
    );
  return (
    <Tree
      aria-label="Rows"
      expandedKeys={open ? ["All"] : []}
      onExpandedChange={fn()}
    >
      <TreeItem id="All" title="All">
        {ids.map((id) => (
          <TreeItem key={id} id={id} title={id} />
        ))}
      </TreeItem>
      <TreeItem id="Last" title="Last" />
    </Tree>
  );
}

const IDS = ["Ada", "Grace", "Linus", "Barbara"];

/** One of the three, and what a page does to it. */
function Changing({ kind, first = IDS }: { kind: Kind; first?: string[] }) {
  const [ids, setIds] = React.useState(first);
  const [open, setOpen] = React.useState(true);
  const [tall, setTall] = React.useState(false);
  const [, again] = React.useReducer((n: number) => n + 1, 0);
  const buttons: [string, () => void][] = [
    ["Reverse", () => setIds(ids.toReversed())],
    ["Add", () => setIds(["Alan", ...ids])],
    ["Delete", () => setIds(ids.filter((id) => id !== "Grace"))],
    ["Drop first", () => setIds(ids.slice(1))],
    ["Render", again],
    ["Push", () => setTall(!tall)],
    ["Toggle", () => setOpen(!open)],
  ];
  return (
    <section aria-label={kind} className="w-60">
      <div className="flex flex-wrap gap-2">
        {buttons.map(([name, act]) => (
          <button key={name} type="button" onClick={act}>
            {name}
          </button>
        ))}
      </div>
      {tall && <div className="h-25" />}
      <Collection kind={kind} ids={ids} open={open} />
    </section>
  );
}

const Three = () => (
  <div className="flex gap-6">
    {KINDS.map((kind) => (
      <Changing key={kind} kind={kind} />
    ))}
  </div>
);
const partsOf = (root: HTMLElement) =>
  KINDS.map((kind) => within(root).getByRole("region", { name: kind }));

/** The page above grows, the page renders, a row is added, one is deleted:
    after a glide as before one, each is drawn at once. */
export const OnlyAReorderMovesRows: Story = {
  render: () => <Three />,
  play: async ({ canvasElement }) => {
    for (const root of partsOf(canvasElement)) {
      const rows = rowsIn(root);
      const acts = ["Push", "Render", "Add", "Delete"];
      const still = async (name: string) => {
        const grace = named(root, "Grace");
        const moves = await movesOf(rows, press(root, name));
        const gone = moves.get(grace);
        if (name === "Delete") {
          // No fade: it is off the page as soon as React has drawn.
          await expect(gone!.goneAt).toBeLessThan(35);
          moves.delete(grace);
        }
        await expect(movesMisses(moves)).toEqual(["nothing moved"]);
        if (name === "Push" || name === "Add")
          await expect([...moves.values()].some((m) => far(m) > 5)).toBe(true);
      };
      await still("Push");
      await still("Render");
      await expectToGlide(await movesOf(rows, press(root, "Reverse")));
      for (const act of acts) await still(act);
    }
  },
};

const many = (count: number) =>
  Array.from({ length: count }, (_, i) => `Row${i}`);

/** 50 rows glide, and 51 change at once. */
export const ALongListChangesAtOnce: Story = {
  render: () => (
    <div className="h-80 overflow-auto">
      <Changing kind="list" first={many(51)} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const rows = rowsIn(canvasElement);
    const reverse = press(canvasElement, "Reverse");
    await expect(rows()).toHaveLength(51);
    const long = await movesOf(rows, reverse);
    await expect(orderIn(canvasElement)[0]).toBe("Row50");
    await expect(movesMisses(long)).toEqual(["nothing moved"]);
    await press(canvasElement, "Drop first")();
    await expect(rows()).toHaveLength(50);
    await expectToGlide(await movesOf(rows, reverse));
  },
};

/** Switched on a page already drawn, reduced motion draws the next change at
    once, a closed level's fade included. */
export const RowsAreStillUnderReducedMotion: Story = {
  render: () => <Three />,
  play: async ({ canvasElement }) => {
    const [list, table, tree] = partsOf(canvasElement);
    await held(rowsIn(canvasElement));
    const browser = await runner();
    if (!browser) return;
    await browser.commands.reducedMotion(true);
    try {
      for (const root of [list!, table!, tree!]) {
        const moves = await movesOf(rowsIn(root), press(root, "Reverse"));
        await expect(movesMisses(moves, { reduced: true })).toEqual([]);
        await expect([...moves.values()].some((m) => far(m) > 5)).toBe(true);
      }
      const ada = named(tree!, "Ada");
      const closed = await movesOf(rowsIn(tree!), press(tree!, "Toggle"));
      await expect(movesMisses(closed, { reduced: true })).toEqual([]);
      await expect(closed.get(ada)!.goneAt).toBe(0);
      const opened = await movesOf(rowsIn(tree!), press(tree!, "Toggle"));
      await expect(movesMisses(opened, { reduced: true })).toEqual([]);
    } finally {
      await browser.commands.reducedMotion(false);
    }
    for (const root of [list!, table!, tree!])
      await expectToGlide(await movesOf(rowsIn(root), press(root, "Reverse")));
  },
};

/* ---- without Motion, and with a project's own -------------------------- */

const three = (ids: string[]) => (
  <div className="flex gap-6">
    {KINDS.map((kind) => (
      <div key={kind} data-kind={kind} className="w-60">
        <Collection kind={kind} ids={ids} />
      </div>
    ))}
  </div>
);

/** Drawn on a server, each hydrates in place. And in the task it is drawn in,
    before Motion's features can have loaded, another order is there at once. */
export const RowsWithoutMotionYet: Story = {
  render: () => <div data-testid="host" />,
  play: async ({ canvasElement }) => {
    const host = within(canvasElement).getByTestId("host");
    host.innerHTML = renderToString(three(IDS));
    await expect([...rowsIn(host)()]).toHaveLength(IDS.length * 3 + 2);
    const errors: unknown[] = [];
    const hydrated = hydrateRoot(host, three(IDS), {
      onRecoverableError: (error) => errors.push(error),
    });
    await held(rowsIn(host));
    await expect(errors).toEqual([]);
    await expect([...rowsIn(host)()]).toHaveLength(IDS.length * 3 + 2);
    hydrated.unmount();

    const root = createRoot(host);
    flushSync(() => root.render(three(IDS)));
    const reversed = IDS.toReversed();
    flushSync(() => root.render(three(reversed)));
    await frame();
    await frame();
    const list = host.querySelector('[data-kind="list"]')!;
    const rows = [...rowsIn(list)()];
    await expect(orderIn(list)).toEqual(reversed);
    await expect(orderIn(host.querySelector('[data-kind="table"]')!)).toEqual(reversed);
    await expect(orderIn(host.querySelector('[data-kind="tree"]')!)).toEqual([
      "All",
      ...reversed,
      "Last",
    ]);
    const top = list.getBoundingClientRect().y;
    await expect(Math.abs(rows[0]!.getBoundingClientRect().y - top)).toBeLessThan(1);
    // Left there: it is the story's picture.
  },
};

const animated = { list: 0, table: 0, tree: 0 };

/** A project's own `render` is used, and what it hands a row still reaches
    the row's element. */
export const ARowKeepsItsProps: Story = {
  render: () => (
    <div className="flex gap-6">
      <GridList aria-label="List" className="w-60">
        <GridListItem id="own" textValue="Own" render={(props) => <div {...props} data-own="" />}>
          <ListItem headline="Own" />
        </GridListItem>
        <GridListItem id="kit" textValue="Kit" onAnimationStart={() => animated.list++}>
          <ListItem headline="Kit" />
        </GridListItem>
      </GridList>
      <Table aria-label="Table" className="w-60">
        <TableHeader>
          <Column isRowHeader>Name</Column>
        </TableHeader>
        <TableBody>
          <Row id="own" render={(props) => <tr {...(props as React.JSX.IntrinsicElements["tr"])} data-own="" />}>
            <Cell>Own</Cell>
          </Row>
          <Row id="kit" onAnimationStart={() => animated.table++}>
            <Cell>Kit</Cell>
          </Row>
        </TableBody>
      </Table>
      <Tree aria-label="Tree" className="w-60">
        <TreeItem id="own" title="Own" render={(props) => <div {...props} data-own="" />} />
        <TreeItem id="kit" title="Kit" onAnimationStart={() => animated.tree++} />
      </Tree>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    for (const row of canvas.getAllByRole("row", { name: "Own" }))
      await expect(row).toHaveAttribute("data-own");
    const before = { ...animated };
    const kit = canvas.getAllByRole("row", { name: "Kit" });
    await expect(kit).toHaveLength(3);
    for (const row of kit) await fireEvent.animationStart(row);
    await expect(animated).toEqual({
      list: before.list + 1,
      table: before.table + 1,
      tree: before.tree + 1,
    });
  },
};


// In a test build React Aria's Virtualizer lays its rows out with no width,
// unless this says to work as on a page. A browser has no `process`.
(globalThis as { process?: object }).process ??= { env: { VIRT_ON: "1" } };

const own = {
  list: { render: (props: React.JSX.IntrinsicElements["div"]) => <div {...props} data-own="" /> },
  table: {
    render: (props: object) => (
      <table {...(props)} data-own="" />
    ),
  },
};

/** Each of the three, in React Aria's `Virtualizer` or with a `render` of a
    project's own, and a button that puts its rows in another order. */
function LeftAlone({ virtual }: { virtual: boolean }) {
  const [ids, setIds] = React.useState(IDS);
  const items = ids.map((id) => ({ id }));
  const list = (
    <GridList aria-label="List" items={items} className="h-60 w-50 shrink-0" {...(virtual ? {} : own.list)}>
      {({ id }) => (
        <GridListItem textValue={id}>
          <ListItem headline={id} />
        </GridListItem>
      )}
    </GridList>
  );
  const table = (
    <Table
      aria-label="Table"
      className={virtual ? "h-72 w-50 shrink-0 overflow-auto" : "w-50"}
      {...(virtual ? {} : own.table)}
    >
      <TableHeader>
        <Column isRowHeader>Name</Column>
      </TableHeader>
      <TableBody items={items}>
        {({ id }) => (
          <Row>
            <Cell>{id}</Cell>
          </Row>
        )}
      </TableBody>
    </Table>
  );
  const tree = (
    <Tree aria-label="Tree" items={items} className="h-60 w-50 shrink-0" {...(virtual ? {} : own.list)}>
      {({ id }) => <TreeItem title={id} />}
    </Tree>
  );
  const rows = { rowHeight: 56 };
  return (
    <section aria-label={virtual ? "Virtual" : "Own"} className="flex gap-4">
      <button type="button" onClick={() => setIds(ids.toReversed())}>
        Reverse
      </button>
      {virtual ? (
        <>
          <Virtualizer layout={ListLayout} layoutOptions={rows}>{list}</Virtualizer>
          <Virtualizer layout={TableLayout} layoutOptions={{ rowHeight: 52, headingHeight: 56 }}>
            {table}
          </Virtualizer>
          <Virtualizer layout={ListLayout} layoutOptions={rows}>{tree}</Virtualizer>
        </>
      ) : (
        <>
          {list}
          {table}
          {tree}
        </>
      )}
    </section>
  );
}

/** One in a `Virtualizer`, and one with a `render` of its own, is React Aria's
    as it was: its elements are plain ones, which Motion does not hold. */
export const ACollectionIsLeftAsItIs: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <LeftAlone virtual />
      <LeftAlone virtual={false} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    for (const name of ["Virtual", "Own"]) {
      const root = within(canvasElement).getByRole("region", { name });
      const boxes = [
        ...root.querySelectorAll('[data-slot="grid-list"], [data-slot="table"], [data-slot="tree"]'),
      ];
      await expect(boxes).toHaveLength(3);
      const drawn = (box: Element) =>
        [...rowsIn(box)()]
          .toSorted((a, b) => a.getBoundingClientRect().y - b.getBoundingClientRect().y)
          .map((row) => row.textContent);
      for (const box of boxes) await waitFor(() => expect(drawn(box)).toEqual(IDS));
      await press(root, "Reverse")();
      for (const box of boxes) {
        await waitFor(() => expect(drawn(box)).toEqual(IDS.toReversed()));
        await expect(box).not.toHaveAttribute("data-glides");
        const isTable = box.matches('[data-slot="table"]');
        const tag = name === "Own" && isTable ? "TR" : "DIV";
        for (const row of rowsIn(box)()) await expect(row.tagName).toBe(tag);
        for (const el of [box, ...rowsIn(box)()])
          await expect(visualElementStore.get(el)).toBeUndefined();
        if (name === "Own") await expect(box).toHaveAttribute("data-own");
      }
    }
  },
};
