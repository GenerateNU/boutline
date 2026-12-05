import { fireEvent, render, screen } from "@testing-library/react";
import { addDays, format } from "date-fns";

import { WeekStrip } from "@/features/tournament/components/week-strip";

const replace = jest.fn();
let mockSearch = "date=2026-11-11";
let laptop = false;

jest.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
  usePathname: () => "/tournaments",
  useSearchParams: () => new URLSearchParams(mockSearch),
}));

// Five days fill 300px, so each day is 60px wide.
const TRACK_WIDTH = 300;

function renderStrip() {
  render(<WeekStrip />);
  const track = screen.getByRole("button", { name: "Nov 11" }).parentElement!.parentElement!;
  Object.defineProperty(track, "clientWidth", { value: TRACK_WIDTH });
  return track;
}

function visibleDays() {
  return screen
    .getAllByRole("button")
    .filter((button) => button.hasAttribute("aria-pressed"))
    .map((button) => button.textContent);
}

function drag(track: HTMLElement, dx: number) {
  fireEvent.pointerDown(track, { pointerId: 1, button: 0, clientX: 150 });
  fireEvent.pointerMove(track, { pointerId: 1, clientX: 150 + dx });
  fireEvent.pointerUp(track, { pointerId: 1, clientX: 150 + dx });
}

describe("WeekStrip", () => {
  beforeAll(() => {
    // jsdom has no PointerEvent, so fireEvent would drop clientX and pointerId.
    class TestPointerEvent extends MouseEvent {
      pointerId: number;
      constructor(type: string, init: PointerEventInit = {}) {
        super(type, init);
        this.pointerId = init.pointerId ?? 0;
      }
    }
    window.PointerEvent = TestPointerEvent as typeof PointerEvent;
    window.matchMedia = jest.fn((query: string) => ({
      matches: laptop && query === "(min-width: 64rem)",
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
    })) as unknown as typeof window.matchMedia;
    Element.prototype.animate = jest.fn();
    Element.prototype.setPointerCapture = jest.fn();
  });

  beforeEach(() => {
    replace.mockClear();
    mockSearch = "date=2026-11-11";
    laptop = false;
  });

  const current = ["Nov 11", "Nov 12", "Nov 13", "Nov 14", "Nov 15"];
  const next = ["Nov 16", "Nov 17", "Nov 18", "Nov 19", "Nov 20"];
  const previous = ["Nov 6", "Nov 7", "Nov 8", "Nov 9", "Nov 10"];

  it("opens with the selected day leftmost", () => {
    renderStrip();

    expect(visibleDays()).toEqual(current);
  });

  // A page turns once a drag passes a quarter of the 300px strip (75px).
  it.each([
    { name: "left past a quarter", dx: -120, want: next, date: "2026-11-16" },
    { name: "right past a quarter", dx: 120, want: previous, date: "2026-11-06" },
    { name: "left under a quarter", dx: -60, want: current, date: undefined },
    { name: "right under a quarter", dx: 60, want: current, date: undefined },
    { name: "left past a full page", dx: -500, want: next, date: "2026-11-16" },
  ])("dragging $name locks to a five-day page", ({ dx, want, date }) => {
    const track = renderStrip();

    drag(track, dx);

    expect(visibleDays()).toEqual(want);
    if (date) {
      expect(replace).toHaveBeenCalledWith(expect.stringContaining(`date=${date}`), { scroll: false });
    } else {
      expect(replace).not.toHaveBeenCalled();
    }
  });

  it.each([
    { button: "Later days", want: next, date: "2026-11-16" },
    { button: "Earlier days", want: previous, date: "2026-11-06" },
  ])("$button turns the page and selects its first day", ({ button, want, date }) => {
    renderStrip();

    fireEvent.click(screen.getByRole("button", { name: button }));

    expect(visibleDays()).toEqual(want);
    expect(replace).toHaveBeenCalledWith(expect.stringContaining(`date=${date}`), { scroll: false });
  });

  it("selects a tapped day without moving the strip", () => {
    const track = renderStrip();
    const day = screen.getByRole("button", { name: "Nov 13" });

    drag(track, 2);
    fireEvent.click(day);

    expect(replace).toHaveBeenCalledWith(expect.stringContaining("date=2026-11-13"), { scroll: false });
    expect(visibleDays()).toEqual(current);
  });

  it("doesn't select the day under the pointer after a drag", () => {
    const track = renderStrip();

    drag(track, -120);
    fireEvent.click(screen.getByRole("button", { name: "Nov 18" }));

    expect(replace).toHaveBeenCalledTimes(1);
    expect(replace).toHaveBeenCalledWith(expect.stringContaining("date=2026-11-16"), { scroll: false });
  });

  it("keeps the selected day when it's tapped again", () => {
    renderStrip();

    fireEvent.click(screen.getByRole("button", { name: "Nov 11" }));

    expect(screen.getByRole("button", { name: "Nov 11" })).toHaveAttribute("aria-pressed", "true");
    expect(replace).not.toHaveBeenCalled();
  });

  it("clears the selected day when a deselectable strip's day is tapped again", () => {
    mockSearch = "date=2026-11-11&tz=America/New_York&q=foil";
    render(<WeekStrip deselectable />);

    fireEvent.click(screen.getByRole("button", { name: "Nov 11" }));

    expect(replace).toHaveBeenCalledWith("/tournaments?q=foil", { scroll: false });
    expect(visibleDays()).toEqual(current);
  });

  describe("on a deselectable strip with no date", () => {
    beforeEach(() => {
      mockSearch = "";
    });

    it.each([
      { name: "missing", search: "" },
      { name: "invalid", search: "date=2026-02-31" },
    ])("presses no day and leaves the URL alone when the date is $name", ({ search }) => {
      mockSearch = search;
      render(<WeekStrip deselectable />);

      expect(screen.queryAllByRole("button", { pressed: true, hidden: true })).toHaveLength(0);
      expect(visibleDays()[0]).toBe(format(new Date(), "MMM d"));
      expect(replace).not.toHaveBeenCalled();
    });

    it("turns the page without selecting a day", () => {
      render(<WeekStrip deselectable />);
      const later = addDays(new Date(), 5);

      fireEvent.click(screen.getByRole("button", { name: "Later days" }));

      expect(visibleDays()[0]).toBe(format(later, "MMM d"));
      expect(replace).not.toHaveBeenCalled();
    });

    it("selects a tapped day", () => {
      render(<WeekStrip deselectable />);
      const tomorrow = addDays(new Date(), 1);

      fireEvent.click(screen.getByRole("button", { name: format(tomorrow, "MMM d") }));

      expect(replace).toHaveBeenCalledWith(
        expect.stringContaining(`date=${format(tomorrow, "yyyy-MM-dd")}`),
        { scroll: false },
      );
    });
  });

  it.each([
    { name: "missing", search: "" },
    { name: "invalid", search: "date=2026-02-31" },
  ])("selects today when the date is $name", ({ search }) => {
    mockSearch = search;
    const today = new Date();

    render(<WeekStrip />);

    expect(screen.getByRole("button", { name: format(today, "MMM d") })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(replace).toHaveBeenCalledWith(
      expect.stringContaining(`date=${format(today, "yyyy-MM-dd")}`),
      { scroll: false },
    );
  });

  it("shows the page's default day when the URL has no date, without rewriting the URL", () => {
    mockSearch = "q=foil";

    render(<WeekStrip defaultDay="2026-10-06" />);

    expect(screen.getByRole("button", { name: "Oct 6" })).toHaveAttribute("aria-pressed", "true");
    expect(replace).not.toHaveBeenCalled();
  });

  describe("limited to some days", () => {
    const DAYS = ["2026-11-02", "2026-11-05", "2026-11-09", "2026-11-11", "2026-11-12", "2026-11-20", "2026-11-25"];
    const FIRST_PAGE = ["Nov 2", "Nov 5", "Nov 9", "Nov 11", "Nov 12"];
    const LAST_PAGE = ["Nov 20", "Nov 25"];

    function pressedDay() {
      return screen.getByRole("button", { pressed: true }).textContent;
    }

    it.each([
      { name: "a listed date", search: "date=2026-11-11", defaultDay: undefined, want: FIRST_PAGE, pressed: "Nov 11" },
      { name: "a date on a later page", search: "date=2026-11-25", defaultDay: undefined, want: LAST_PAGE, pressed: "Nov 25" },
      { name: "an unlisted date", search: "date=2026-11-15", defaultDay: "2026-11-20", want: LAST_PAGE, pressed: "Nov 20" },
    ])("shows only listed days, paged from the first, for $name", ({ search, defaultDay, want, pressed }) => {
      mockSearch = search;

      render(<WeekStrip days={DAYS} defaultDay={defaultDay} />);

      expect(visibleDays()).toEqual(want);
      expect(pressedDay()).toBe(pressed);
    });

    it("turns to the next listed days and stops at the last page", () => {
      render(<WeekStrip days={DAYS} />);
      expect(screen.getByRole("button", { name: "Earlier days" })).toBeDisabled();

      fireEvent.click(screen.getByRole("button", { name: "Later days" }));

      expect(visibleDays()).toEqual(LAST_PAGE);
      expect(replace).toHaveBeenCalledWith(expect.stringContaining("date=2026-11-20"), { scroll: false });
      expect(screen.getByRole("button", { name: "Later days" })).toBeDisabled();
    });

    // Apple's rubber band: 120px past the edge of a 300px strip moves the row about 54px.
    it.each([
      { name: "a missing page", dx: -120, want: -54.1 },
      { name: "an earlier page", dx: 120, want: 120 },
    ])("drags toward $name with matching resistance", ({ dx, want }) => {
      mockSearch = "date=2026-11-20";
      render(<WeekStrip days={DAYS} />);
      const row = screen.getByRole("button", { name: "Nov 20" }).parentElement!;
      const track = row.parentElement!;
      Object.defineProperty(track, "clientWidth", { value: TRACK_WIDTH });

      fireEvent.pointerDown(track, { pointerId: 1, button: 0, clientX: 150 });
      fireEvent.pointerMove(track, { pointerId: 1, clientX: 150 + dx });

      const offset = Number(row.style.transform.match(/\+ (-?[\d.]+)px/)![1]);
      expect(offset).toBeCloseTo(want, 1);
    });

    // Removing a filter lists more days, which moves the page boundaries.
    it("shows the selected day's page when the listed days change", () => {
      mockSearch = "date=2026-11-12";
      const { rerender } = render(<WeekStrip days={["2026-11-02", "2026-11-12", "2026-11-25"]} />);
      fireEvent.click(screen.getByRole("button", { name: "Nov 25" }));
      mockSearch = "date=2026-11-25";
      rerender(<WeekStrip days={["2026-11-02", "2026-11-12", "2026-11-25"]} />);

      rerender(<WeekStrip days={DAYS} />);

      expect(visibleDays()).toEqual(LAST_PAGE);
      expect(pressedDay()).toBe("Nov 25");
    });

    it("springs back from a drag with no page that way", () => {
      render(<WeekStrip days={["2026-11-11", "2026-11-12", "2026-11-13"]} />);
      const track = screen.getByRole("button", { name: "Nov 11" }).parentElement!.parentElement!;
      Object.defineProperty(track, "clientWidth", { value: TRACK_WIDTH });

      drag(track, -120);

      expect(visibleDays()).toEqual(["Nov 11", "Nov 12", "Nov 13"]);
      expect(replace).not.toHaveBeenCalled();
    });
  });

  it("keeps the other query params when a day is selected", () => {
    mockSearch = "date=2026-11-11&weapon=foil";
    renderStrip();

    fireEvent.click(screen.getByRole("button", { name: "Nov 13" }));

    expect(replace).toHaveBeenCalledWith(
      expect.stringMatching(/^\/tournaments\?date=2026-11-13&weapon=foil/),
      { scroll: false },
    );
  });

  // The calendar and the strip share ?date=, so a day the calendar picks lands in the
  // URL. The strip turns whole pages of five to reach it, keeping its page boundaries.
  it.each([
    { name: "keeps the page for a visible day", paged: false, picked: "2026-11-13", want: current },
    { name: "turns pages forward to a later day", paged: false, picked: "2026-11-22", want: ["Nov 21", "Nov 22", "Nov 23", "Nov 24", "Nov 25"] },
    { name: "turns pages back to an earlier day", paged: false, picked: "2026-11-03", want: ["Nov 1", "Nov 2", "Nov 3", "Nov 4", "Nov 5"] },
    { name: "keeps the page after paging", paged: true, picked: "2026-11-18", want: next },
    { name: "turns pages from where it was paged to", paged: true, picked: "2026-12-03", want: ["Dec 1", "Dec 2", "Dec 3", "Dec 4", "Dec 5"] },
  ])("for a day picked elsewhere, $name", ({ paged, picked, want }) => {
    const { rerender } = render(<WeekStrip />);
    if (paged) {
      fireEvent.click(screen.getByRole("button", { name: "Later days" }));
      mockSearch = "date=2026-11-16";
      rerender(<WeekStrip />);
    }

    mockSearch = `date=${picked}`;
    rerender(<WeekStrip />);

    expect(visibleDays()).toEqual(want);
  });

  it("doesn't snap back when its own earlier page lands after a later one", () => {
    const { rerender } = render(<WeekStrip />);
    fireEvent.click(screen.getByRole("button", { name: "Later days" }));
    fireEvent.click(screen.getByRole("button", { name: "Later days" }));

    mockSearch = "date=2026-11-16";
    rerender(<WeekStrip />);

    expect(visibleDays()).toEqual(["Nov 21", "Nov 22", "Nov 23", "Nov 24", "Nov 25"]);
  });

  it.each([
    { name: "a wide strip shows and pages a week", wide: true, want: ["Nov 11", "Nov 12", "Nov 13", "Nov 14", "Nov 15", "Nov 16", "Nov 17"], wantPaged: "date=2026-11-18" },
    { name: "a narrow strip keeps five days", wide: false, want: current, wantPaged: "date=2026-11-16" },
  ])("on a laptop, $name", ({ wide, want, wantPaged }) => {
    laptop = true;
    render(<WeekStrip wide={wide} />);

    expect(visibleDays()).toEqual(want);
    fireEvent.click(screen.getByRole("button", { name: "Later days" }));
    expect(replace.mock.calls[0][0]).toContain(wantPaged);
  });

  describe("capped at four days", () => {
    const ALL_DAYS = ["2026-11-11", "2026-11-12", "2026-11-13", "2026-11-14", "2026-11-15", "2026-11-16"];

    it.each([
      { name: "three days", count: 3, want: ["Nov 11", "Nov 12", "Nov 13"], arrows: false },
      { name: "four days", count: 4, want: ["Nov 11", "Nov 12", "Nov 13", "Nov 14"], arrows: false },
      { name: "five days", count: 5, want: ["Nov 11", "Nov 12", "Nov 13", "Nov 14"], arrows: true },
      { name: "six days", count: 6, want: ["Nov 11", "Nov 12", "Nov 13", "Nov 14"], arrows: true },
    ])("with $name shows $want.length cells, arrows $arrows", ({ count, want, arrows }) => {
      render(<WeekStrip days={ALL_DAYS.slice(0, count)} maxVisibleDays={4} />);

      expect(visibleDays()).toEqual(want);
      expect(screen.queryByRole("button", { name: "Earlier days" }) !== null).toBe(arrows);
      expect(screen.queryByRole("button", { name: "Later days" }) !== null).toBe(arrows);
    });

    it("doesn't drag when every day fits", () => {
      render(<WeekStrip days={ALL_DAYS.slice(0, 3)} maxVisibleDays={4} />);
      const row = screen.getByRole("button", { name: "Nov 11" }).parentElement!;
      const track = row.parentElement!;
      Object.defineProperty(track, "clientWidth", { value: TRACK_WIDTH });

      fireEvent.pointerDown(track, { pointerId: 1, button: 0, clientX: 150 });
      fireEvent.pointerMove(track, { pointerId: 1, clientX: 30 });

      expect(row.style.transform).toBe("");
      expect(visibleDays()).toEqual(["Nov 11", "Nov 12", "Nov 13"]);
    });

    it("keeps four days on a laptop and pages by four", () => {
      laptop = true;
      render(<WeekStrip wide days={ALL_DAYS} maxVisibleDays={4} />);

      expect(visibleDays()).toEqual(["Nov 11", "Nov 12", "Nov 13", "Nov 14"]);
      fireEvent.click(screen.getByRole("button", { name: "Later days" }));
      expect(replace.mock.calls[0][0]).toContain("date=2026-11-15");
    });
  });
});
