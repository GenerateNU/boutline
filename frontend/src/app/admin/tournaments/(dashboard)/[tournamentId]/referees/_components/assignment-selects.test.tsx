import { fireEvent, render, screen } from "@testing-library/react";

import type { EventPools } from "../_services/get-tournament-pools";
import { AssignmentSelects, type AssignmentTarget, holdersOf, replaceMessage } from "./assignment-selects";

const EVENTS: EventPools[] = [
  {
    id: "e-1",
    name: "Y14 Foil",
    pools: [
      { id: "p-1", label: "Pool 1", open: false, referee: null, bouts: [{ id: "b-1", label: "Bout 1", upcoming: false, referee: null }] },
      {
        id: "p-2",
        label: "Pool 2",
        open: true,
        referee: { id: "y-1", name: "Yan Wang" },
        bouts: [
          { id: "b-2", label: "Bout 1", upcoming: false, referee: null },
          { id: "b-3", label: "Bout 2", upcoming: true, referee: null },
        ],
      },
    ],
  },
  { id: "e-2", name: "Cadet Epee", pools: [] },
];

const EMPTY: AssignmentTarget = { eventId: "", poolId: "", boutId: "" };

beforeAll(() => {
  // jsdom lacks these; Radix calls them when opening and picking items.
  Element.prototype.scrollIntoView = jest.fn();
  Element.prototype.hasPointerCapture = jest.fn();
  Element.prototype.releasePointerCapture = jest.fn();
});

function renderSelects(props: Partial<React.ComponentProps<typeof AssignmentSelects>> = {}) {
  const onChange = jest.fn();
  render(
    <AssignmentSelects events={EVENTS} value={EMPTY} onChange={onChange} assignable={false} wording="modal" {...props} />,
  );
  return onChange;
}

function openOptions(label: string) {
  fireEvent.keyDown(screen.getByRole("combobox", { name: label }), { key: "Enter" });
  return screen.getAllByRole("option").map((option) => option.textContent);
}

describe("AssignmentSelects", () => {
  it.each([
    { name: "no event", value: EMPTY, poolDisabled: true, boutDisabled: true },
    { name: "an event", value: { ...EMPTY, eventId: "e-1" }, poolDisabled: false, boutDisabled: true },
    {
      name: "an event and a pool",
      value: { eventId: "e-1", poolId: "p-2", boutId: "" },
      poolDisabled: false,
      boutDisabled: false,
    },
  ])("enables the dependent selects given $name", ({ value, poolDisabled, boutDisabled }) => {
    renderSelects({ value });

    expect(screen.getByRole("combobox", { name: "Event" })).toBeEnabled();
    expect(screen.getByRole("combobox", { name: "Pool" }).hasAttribute("disabled")).toBe(poolDisabled);
    expect(screen.getByRole("combobox", { name: "Bout" }).hasAttribute("disabled")).toBe(boutDisabled);
  });

  it.each([
    {
      name: "an event clears the pool and bout",
      select: "Event",
      option: "Cadet Epee",
      expected: { eventId: "e-2", poolId: "", boutId: "" },
    },
    {
      name: "a pool clears the bout",
      select: "Pool",
      option: "Pool 1",
      expected: { eventId: "e-1", poolId: "p-1", boutId: "" },
    },
    {
      name: "a bout keeps the rest",
      select: "Bout",
      option: "Bout 2",
      expected: { eventId: "e-1", poolId: "p-2", boutId: "b-3" },
    },
  ])("changing $name", ({ select, option, expected }) => {
    const onChange = renderSelects({ value: { eventId: "e-1", poolId: "p-2", boutId: "b-2" } });

    fireEvent.keyDown(screen.getByRole("combobox", { name: select }), { key: "Enter" });
    fireEvent.click(screen.getByRole("option", { name: option }));

    expect(onChange).toHaveBeenCalledWith(expected);
  });

  it.each([
    { assignable: false, select: "Pool", expected: ["Pool 1", "Pool 2 · Yan Wang"] },
    { assignable: true, select: "Pool", expected: ["Pool 2 · Yan Wang"] },
    { assignable: false, select: "Bout", expected: ["Bout 1", "Bout 2"] },
    { assignable: true, select: "Bout", expected: ["Bout 2"] },
  ])("lists $expected in $select when assignable is $assignable", ({ assignable, select, expected }) => {
    renderSelects({ assignable, value: { eventId: "e-1", poolId: "p-2", boutId: "" } });

    expect(openOptions(select)).toEqual(expected);
  });

  it.each([
    { wording: "modal" as const, label: "Event", placeholder: "Select an event" },
    { wording: "sheet" as const, label: "Event Name", placeholder: "Select an option" },
  ])("words the $wording selects", ({ wording, label, placeholder }) => {
    renderSelects({ wording });

    expect(screen.getByRole("combobox", { name: label })).toHaveTextContent(placeholder);
  });

  it("marks only the Pool select invalid", () => {
    renderSelects({ invalidPool: true });

    expect(screen.getByRole("combobox", { name: "Pool" })).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByRole("combobox", { name: "Bout" })).not.toHaveAttribute("aria-invalid", "true");
  });
});

describe("holdersOf", () => {
  const YAN = { id: "y-1", name: "Yan Wang" };
  const JORDAN = { id: "j-1", name: "Jordan Lee" };
  const HELD: EventPools[] = [
    {
      id: "e-1",
      name: "Y14 Foil",
      pools: [
        {
          id: "p-1",
          label: "Pool 1",
          open: true,
          referee: YAN,
          bouts: [
            { id: "b-1", label: "Bout 1", upcoming: true, referee: JORDAN },
            { id: "b-2", label: "Bout 2", upcoming: true, referee: YAN },
            { id: "b-3", label: "Bout 3", upcoming: false, referee: { id: "s-1", name: "Sam Rivera" } },
          ],
        },
      ],
    },
  ];

  it.each([
    { name: "nothing picked", target: EMPTY, assignee: "a-1", expected: [] },
    { name: "a bout", target: { eventId: "e-1", poolId: "p-1", boutId: "b-1" }, assignee: "a-1", expected: [JORDAN] },
    {
      name: "a pool, with its upcoming bouts' referees and not its ended ones",
      target: { eventId: "e-1", poolId: "p-1", boutId: "" },
      assignee: "a-1",
      expected: [YAN, JORDAN],
    },
    {
      name: "a pool, leaving out the assignee",
      target: { eventId: "e-1", poolId: "p-1", boutId: "" },
      assignee: "y-1",
      expected: [JORDAN],
    },
    { name: "the assignee's own bout", target: { eventId: "e-1", poolId: "p-1", boutId: "b-2" }, assignee: "y-1", expected: [] },
  ])("lists who would be replaced for $name", ({ target, assignee, expected }) => {
    expect(holdersOf(HELD, target, assignee)).toEqual(expected);
  });

  it.each([
    { holders: [YAN], expected: "Yan Wang already referees this. Press Go again to replace them with Ana Diaz." },
    {
      holders: [YAN, JORDAN],
      expected: "Yan Wang and Jordan Lee already referee this. Press Go again to replace them with Ana Diaz.",
    },
  ])("words the warning for $holders.length holder(s)", ({ holders, expected }) => {
    expect(replaceMessage(holders, "Go", "Ana Diaz")).toBe(expected);
  });
});
