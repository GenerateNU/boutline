import { fireEvent, render, screen, within } from "@testing-library/react";

import { ALICE, BEN, BOUT_ID, EVENT_ID, REFEREE_ID, installBackend, settle } from "../fake-backend";

import { Scoreboard } from "./scoreboard";

function scoreOf(name: string) {
  return screen.getByLabelText(`${name} score`).textContent;
}

function askToEnd() {
  fireEvent.click(screen.getByRole("button", { name: "End bout" }));
  return within(screen.getByRole("dialog", { name: "End bout?" }));
}

describe("Scoreboard", () => {
  it.each([
    {
      name: "sums each fencer's live touches from the server",
      initial: [
        { id: 1, competitor_id: ALICE.id, points: 1 },
        { id: 2, competitor_id: BEN.id, points: 1 },
        { id: 3, competitor_id: ALICE.id, points: 2 },
      ],
      taps: [],
      expected: { alice: "3", ben: "1" },
    },
    {
      name: "records a touch for the fencer whose plus was tapped",
      initial: [],
      taps: ["Touch Ben Ortiz", "Touch Ben Ortiz", "Touch Alice Chen"],
      expected: { alice: "1", ben: "2" },
    },
    {
      name: "undo reverts the most recent touch, not the first listed",
      initial: [
        { id: 1, competitor_id: ALICE.id, points: 1 },
        { id: 2, competitor_id: BEN.id, points: 1 },
      ],
      taps: ["Undo last action"],
      expected: { alice: "1", ben: "0" },
    },
    {
      name: "a tap while the previous one is still saving is ignored",
      initial: [{ id: 1, competitor_id: BEN.id, points: 1 }],
      taps: ["Touch Alice Chen", "Undo last action"],
      settleBetween: false,
      expected: { alice: "1", ben: "1" },
    },
  ])("$name", async ({ initial, taps, settleBetween = true, expected }) => {
    const { live } = installBackend(initial);
    render(<Scoreboard boutId={BOUT_ID} eventId={EVENT_ID} />);
    await screen.findByLabelText("Alice Chen score");

    for (const label of taps) {
      fireEvent.click(screen.getByRole("button", { name: label }));
      if (settleBetween) {
        await settle();
      }
    }
    await settle();

    expect(scoreOf("Alice Chen")).toBe(expected.alice);
    expect(scoreOf("Ben Ortiz")).toBe(expected.ben);
    const stored = (id: string) =>
      live()
        .filter((score) => score.competitor_id === id)
        .reduce((total, score) => total + score.points, 0);
    expect(String(stored(ALICE.id))).toBe(expected.alice);
    expect(String(stored(BEN.id))).toBe(expected.ben);
  });

  it.each([
    {
      name: "an undo",
      initial: [
        { id: 1, competitor_id: ALICE.id, points: 1 },
        { id: 2, competitor_id: BEN.id, points: 1 },
      ],
      tap: "Undo last action",
      expected: { alice: "1", ben: "0" },
    },
  ])("counts $name once while the history is still loading", async ({ initial, tap, expected }) => {
    const { backend } = installBackend(initial);
    render(<Scoreboard boutId={BOUT_ID} eventId={EVENT_ID} />);
    await screen.findByLabelText("Alice Chen score");

    let releaseHistory = () => {};
    backend.historyGate = new Promise((resolve) => {
      releaseHistory = resolve;
    });
    fireEvent.click(screen.getByRole("button", { name: tap }));
    await settle();

    expect(scoreOf("Alice Chen")).toBe(expected.alice);
    expect(scoreOf("Ben Ortiz")).toBe(expected.ben);

    releaseHistory();
    await settle();
    expect(scoreOf("Alice Chen")).toBe(expected.alice);
    expect(scoreOf("Ben Ortiz")).toBe(expected.ben);
  });

  it("shows the error and keeps the server score when a touch fails", async () => {
    const { backend, live } = installBackend([{ id: 1, competitor_id: BEN.id, points: 1 }]);
    render(<Scoreboard boutId={BOUT_ID} eventId={EVENT_ID} />);
    await screen.findByLabelText("Alice Chen score");

    backend.failNextCreate = true;
    fireEvent.click(screen.getByRole("button", { name: "Touch Alice Chen" }));
    await settle();

    expect(screen.getByRole("alert")).toHaveTextContent("database unavailable");
    expect(scoreOf("Alice Chen")).toBe("0");
    expect(scoreOf("Ben Ortiz")).toBe("1");
    expect(live()).toHaveLength(1);
  });

  it("explains which field failed when the bout id is rejected", async () => {
    installBackend([]);
    render(<Scoreboard boutId="p1" eventId={EVENT_ID} />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "validation failed (path.id: expected string to be RFC 4122 uuid)",
    );
  });

  it("records touches as the assigned referee", async () => {
    const { live } = installBackend([], { refereeId: REFEREE_ID });
    render(<Scoreboard boutId={BOUT_ID} eventId={EVENT_ID} />);
    await screen.findByLabelText("Alice Chen score");

    fireEvent.click(screen.getByRole("button", { name: "Touch Alice Chen" }));
    await settle();

    expect(scoreOf("Alice Chen")).toBe("1");
    expect(live().map((score) => score.created_by)).toEqual([REFEREE_ID]);
  });

  it("an active bout with no referee disables scoring, says why, and saves nothing", async () => {
    const { live } = installBackend([{ id: 1, competitor_id: ALICE.id, points: 1 }], { refereeId: null });
    render(<Scoreboard boutId={BOUT_ID} eventId={EVENT_ID} />);
    await screen.findByLabelText("Alice Chen score");

    const touch = screen.getByRole("button", { name: "Touch Alice Chen" });
    fireEvent.click(touch);
    await settle();

    expect(touch).toBeDisabled();
    expect(screen.getByRole("button", { name: "Yellow card Ben Ortiz" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Undo last action" })).toBeDisabled();
    expect(screen.getByText("Assign a referee to this bout before scoring.")).toBeInTheDocument();
    expect(scoreOf("Alice Chen")).toBe("1");
    expect(live()).toHaveLength(1);
  });

  const aliceOneShort = [1, 2, 3, 4].map((id) => ({ id, competitor_id: ALICE.id, points: 1 }));

  describe("ending the bout", () => {
    async function showDecided() {
      const installed = installBackend(aliceOneShort);
      render(<Scoreboard boutId={BOUT_ID} eventId={EVENT_ID} />);
      await screen.findByLabelText("Alice Chen score");
      fireEvent.click(screen.getByRole("button", { name: "Touch Alice Chen" }));
      await settle();
      return installed;
    }

    it("the winning touch shows the result and leaves ending to the referee", async () => {
      const { backend } = await showDecided();

      expect(screen.getByRole("status", { name: "Result" })).toHaveTextContent("Alice Chen wins 5 - 0");
      expect(screen.queryByRole("button", { name: /^Touch / })).not.toBeInTheDocument();
      expect(screen.getByRole("button", { name: "End bout" })).toBeEnabled();
      expect(screen.getByRole("button", { name: "Undo last action" })).toBeEnabled();
      expect(backend.status).toBe("active");
    });

    it("End bout asks first with the result, then ends it", async () => {
      const { backend } = await showDecided();

      const dialog = askToEnd();
      expect(dialog.getByText("Alice Chen wins 5 - 0. Ending can't be undone.")).toBeInTheDocument();
      expect(backend.status).toBe("active");
      fireEvent.click(dialog.getByRole("button", { name: "End bout" }));
      await settle();

      expect(screen.getByRole("status", { name: "Bout over" })).toHaveTextContent("Alice Chen wins");
      expect(screen.queryByRole("button", { name: "End bout" })).not.toBeInTheDocument();
      expect(backend.status).toBe("ended");
    });

    it("undo takes back the winning touch and reopens scoring", async () => {
      await showDecided();

      fireEvent.click(screen.getByRole("button", { name: "Undo last action" }));
      await settle();

      expect(screen.getByRole("button", { name: "Touch Alice Chen" })).toBeInTheDocument();
      expect(screen.queryByRole("status", { name: "Result" })).not.toBeInTheDocument();
      expect(scoreOf("Alice Chen")).toBe("4");
      expect(historyRows()[0]).toContain("Alice Chen5 - 0Revoked");
    });

    it("shows the error and keeps End bout when the bout can't be ended", async () => {
      const { backend } = await showDecided();

      backend.failNextEnd = true;
      fireEvent.click(askToEnd().getByRole("button", { name: "End bout" }));
      await settle();

      expect(screen.getByRole("alert")).toHaveTextContent("could not end bout");
      expect(screen.getByRole("status", { name: "Result" })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "End bout" })).toBeEnabled();
      expect(backend.status).toBe("active");
    });
  });

  describe("the saved referee mode", () => {
    it.each([
      { name: "a timed bout keeps its clock, even before it has run", mode: "timed" as const, saved: 0, clock: "3:00", endHint: "You can end the bout once time runs out." },
      { name: "an untimed bout has no clock, even if its clock ran", mode: "untimed" as const, saved: 60_000, clock: null, endHint: null },
      { name: "a bout with no mode shows the clock only if it has run", mode: null, saved: 60_000, clock: "2:00", endHint: "You can end the bout once time runs out." },
      { name: "a fresh bout with no mode has no clock", mode: null, saved: 0, clock: null, endHint: null },
    ])("$name", async ({ mode, saved, clock, endHint }) => {
      installBackend(
        [
          { id: 1, competitor_id: ALICE.id, points: 3 },
          { id: 2, competitor_id: BEN.id, points: 2 },
        ],
        { refereeMode: mode, clockElapsedMs: saved },
      );
      render(<Scoreboard boutId={BOUT_ID} eventId={EVENT_ID} />);
      await screen.findByLabelText("Alice Chen score");

      expect(screen.queryByLabelText("Time remaining")?.textContent ?? null).toBe(clock);
      if (endHint) {
        expect(screen.getByText(endHint)).toBeInTheDocument();
      } else {
        expect(screen.getByRole("button", { name: "End bout" })).toBeEnabled();
      }
    });
  });

  describe("ending short of the winning score", () => {
    const aliceAhead = [
      { id: 1, competitor_id: ALICE.id, points: 3 },
      { id: 2, competitor_id: BEN.id, points: 2 },
    ];
    const endButton = () => screen.getByRole("button", { name: "End bout" });

    it.each([
      { name: "without the clock, any time someone is ahead", mode: "untimed" as const, initial: aliceAhead, saved: 0, hint: null },
      {
        name: "never while tied",
        mode: "untimed" as const,
        initial: [{ id: 1, competitor_id: ALICE.id, points: 2 }, { id: 2, competitor_id: BEN.id, points: 2 }],
        saved: 0,
        hint: "A tied bout can't end. Start overtime.",
      },
      {
        name: "with the clock, not while time is left",
        mode: "timed" as const,
        initial: aliceAhead,
        saved: 60_000,
        hint: "You can end the bout once time runs out.",
      },
      { name: "with the clock, once time is up", mode: "timed" as const, initial: aliceAhead, saved: 180_000, hint: null },
    ])("End bout is allowed $name", async ({ mode, initial, saved, hint }) => {
      installBackend(initial, { refereeMode: mode, clockElapsedMs: saved });
      render(<Scoreboard boutId={BOUT_ID} eventId={EVENT_ID} />);
      await screen.findByLabelText("Alice Chen score");

      if (hint) {
        expect(endButton()).toBeDisabled();
        expect(screen.getByText(hint)).toBeInTheDocument();
      } else {
        expect(endButton()).toBeEnabled();
      }
    });

    it("asks with the result, then ends the bout with the leader as winner", async () => {
      const { backend } = installBackend(aliceAhead, { refereeMode: "untimed" });
      render(<Scoreboard boutId={BOUT_ID} eventId={EVENT_ID} />);
      await screen.findByLabelText("Alice Chen score");

      const dialog = askToEnd();
      expect(dialog.getByText("Alice Chen wins 3 - 2. Ending can't be undone.")).toBeInTheDocument();
      expect(backend.status).toBe("active");
      fireEvent.click(dialog.getByRole("button", { name: "End bout" }));
      await settle();

      expect(screen.getByRole("status", { name: "Bout over" })).toHaveTextContent("Alice Chen wins");
      expect(backend.status).toBe("ended");
    });

    it("Keep fencing cancels the end, leaving the bout running", async () => {
      const { backend } = installBackend(aliceAhead, { refereeMode: "untimed" });
      render(<Scoreboard boutId={BOUT_ID} eventId={EVENT_ID} />);
      await screen.findByLabelText("Alice Chen score");

      fireEvent.click(askToEnd().getByRole("button", { name: "Keep fencing" }));
      await settle();

      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(endButton()).toBeEnabled();
      expect(backend.status).toBe("active");
    });
  });

  it("an upcoming bout shows Start match instead of scoring, and starting opens the normal flow", async () => {
    const { backend } = installBackend([], { status: "upcoming" });
    render(<Scoreboard boutId={BOUT_ID} eventId={EVENT_ID} />);
    await screen.findByLabelText("Alice Chen score");

    expect(screen.queryByRole("status", { name: "Bout over" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Touch Alice Chen" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Undo last action" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Start match" }));
    expect(screen.getByRole("button", { name: "Starting…" })).toBeDisabled();
    await settle();

    expect(backend.status).toBe("active");
    expect(screen.queryByRole("button", { name: "Start match" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Touch Alice Chen" }));
    await settle();
    expect(scoreOf("Alice Chen")).toBe("1");
  });

  it.each([
    { name: "the assigned referee", refereeId: REFEREE_ID, expected: REFEREE_ID },
    { name: "the signed-in referee claiming an unassigned bout", refereeId: null, expected: REFEREE_ID },
  ])("starts an upcoming bout refereed by $name", async ({ refereeId, expected }) => {
    const { backend } = installBackend([], { status: "upcoming", refereeId });
    render(<Scoreboard boutId={BOUT_ID} eventId={EVENT_ID} />);
    await screen.findByLabelText("Alice Chen score");

    fireEvent.click(screen.getByRole("button", { name: "Start match" }));
    await settle();

    expect(backend.status).toBe("active");
    expect(backend.refereeId).toBe(expected);
    expect(screen.getByRole("button", { name: "Touch Alice Chen" })).toBeInTheDocument();
  });

  it("keeps Start match and shows the reason when the backend refuses to start", async () => {
    const { backend } = installBackend([], { status: "upcoming" });
    render(<Scoreboard boutId={BOUT_ID} eventId={EVENT_ID} />);
    await screen.findByLabelText("Alice Chen score");

    // Another device started it after this screen loaded.
    backend.status = "active";
    fireEvent.click(screen.getByRole("button", { name: "Start match" }));
    await settle();

    expect(screen.getByRole("alert")).toHaveTextContent("only an upcoming bout can be started");
    expect(backend.refereeId).toBe(REFEREE_ID);
  });

  it("names the leader of a bout that ended at time, short of the target", async () => {
    installBackend([{ id: 1, competitor_id: BEN.id, points: 1 }], { status: "ended" });
    render(<Scoreboard boutId={BOUT_ID} eventId={EVENT_ID} />);
    await screen.findByLabelText("Alice Chen score");

    expect(screen.getByRole("status", { name: "Bout over" })).toHaveTextContent("Ben Ortiz wins");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(scoreOf("Ben Ortiz")).toBe("1");
  });

  function historyRows() {
    return within(screen.getByRole("list", { name: "Score history" }))
      .getAllByRole("listitem")
      .map((row) => row.textContent);
  }

  it("lists touches newest first with the running score, including one still saving", async () => {
    installBackend([
      { id: 1, competitor_id: ALICE.id, points: 1 },
      { id: 2, competitor_id: BEN.id, points: 1 },
    ]);
    render(<Scoreboard boutId={BOUT_ID} eventId={EVENT_ID} />);
    await screen.findByLabelText("Alice Chen score");

    fireEvent.click(screen.getByRole("button", { name: "Touch Ben Ortiz" }));

    const rows = historyRows();
    expect(rows).toHaveLength(3);
    expect(rows[0]).toContain("Saving…");
    expect(rows.map((row) => row?.replace(/^.*Touch /, ""))).toEqual([
      "Ben Ortiz",
      "Ben Ortiz1 - 1",
      "Alice Chen1 - 0",
    ]);

    await settle();
    expect(historyRows().map((row) => row?.replace(/^.*Touch /, ""))).toEqual([
      "Ben Ortiz1 - 2",
      "Ben Ortiz1 - 1",
      "Alice Chen1 - 0",
    ]);
    expect(historyRows().join()).not.toContain("Saving…");
  });

  it("keeps an undone touch in the history with the score it produced, marked Revoked", async () => {
    installBackend([
      { id: 1, competitor_id: ALICE.id, points: 1 },
      { id: 2, competitor_id: BEN.id, points: 1 },
    ]);
    render(<Scoreboard boutId={BOUT_ID} eventId={EVENT_ID} />);
    await screen.findByLabelText("Alice Chen score");

    fireEvent.click(screen.getByRole("button", { name: "Undo last action" }));
    // Nothing is marked until the server confirms the undo.
    expect(historyRows().some((row) => row?.includes("Revoked"))).toBe(false);
    await settle();

    expect(scoreOf("Ben Ortiz")).toBe("0");
    expect(historyRows().map((row) => row?.replace(/^.*Touch /, ""))).toEqual([
      "Ben Ortiz1 - 1Revoked",
      "Alice Chen1 - 0",
    ]);
  });

  describe("timekeeping", () => {
    it("can't run the clock before the bout starts", async () => {
      installBackend([], { refereeMode: "timed", status: "upcoming" });
      render(<Scoreboard boutId={BOUT_ID} eventId={EVENT_ID} />);
      await screen.findByLabelText("Alice Chen score");


      expect(screen.getByRole("button", { name: "Start clock" })).toBeDisabled();
    });

    it.each([
      { name: "typing m:ss", typed: "1:30", shown: "1:30", stored: 90_000 },
      { name: "typing plain seconds", typed: "45", shown: "0:45", stored: 135_000 },
    ])("tapping the time sets it by $name and saves it", async ({ typed, shown, stored }) => {
      const { backend } = installBackend([], { refereeMode: "timed", clockElapsedMs: 30_000 });
      render(<Scoreboard boutId={BOUT_ID} eventId={EVENT_ID} />);
      await screen.findByLabelText("Alice Chen score");

      fireEvent.click(screen.getByRole("button", { name: "Edit time remaining" }));
      fireEvent.change(screen.getByRole("textbox", { name: "Time remaining" }), { target: { value: typed } });
      fireEvent.click(screen.getByRole("button", { name: "Set" }));
      await settle();

      expect(screen.getByLabelText("Time remaining")).toHaveTextContent(shown);
      expect(backend.clockElapsedMs).toBe(stored);
    });

    it("refuses a typed time past the limit and keeps the editor open", async () => {
      installBackend([], { refereeMode: "timed", clockElapsedMs: 30_000 });
      render(<Scoreboard boutId={BOUT_ID} eventId={EVENT_ID} />);
      await screen.findByLabelText("Alice Chen score");

      fireEvent.click(screen.getByRole("button", { name: "Edit time remaining" }));
      fireEvent.change(screen.getByRole("textbox", { name: "Time remaining" }), { target: { value: "4:00" } });
      fireEvent.click(screen.getByRole("button", { name: "Set" }));

      expect(screen.getByRole("alert")).toHaveTextContent("Enter the time as m:ss, up to 3:00.");
      expect(screen.getByRole("textbox", { name: "Time remaining" })).toBeInTheDocument();
    });

    it("cancelling the editor leaves the time alone", async () => {
      const { backend } = installBackend([], { refereeMode: "timed", clockElapsedMs: 30_000 });
      render(<Scoreboard boutId={BOUT_ID} eventId={EVENT_ID} />);
      await screen.findByLabelText("Alice Chen score");

      fireEvent.click(screen.getByRole("button", { name: "Edit time remaining" }));
      fireEvent.change(screen.getByRole("textbox", { name: "Time remaining" }), { target: { value: "0:10" } });
      fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

      expect(screen.getByLabelText("Time remaining")).toHaveTextContent("2:30");
      expect(backend.clockElapsedMs).toBe(30_000);
    });

    it.each([
      { name: "+10s winds the clock back", button: "Put 10 seconds back on the clock", shown: "2:40", stored: 20_000 },
      { name: "−10s takes time off", button: "Take 10 seconds off the clock", shown: "2:20", stored: 40_000 },
    ])("$name and saves it", async ({ button, shown, stored }) => {
      const { backend } = installBackend([], { refereeMode: "timed", clockElapsedMs: 30_000 });
      render(<Scoreboard boutId={BOUT_ID} eventId={EVENT_ID} />);
      await screen.findByLabelText("Alice Chen score");

      fireEvent.click(screen.getByRole("button", { name: button }));
      await settle();

      expect(screen.getByLabelText("Time remaining")).toHaveTextContent(shown);
      expect(backend.clockElapsedMs).toBe(stored);
    });

    it("can't change the time before the bout starts", async () => {
      installBackend([], { refereeMode: "timed", status: "upcoming" });
      render(<Scoreboard boutId={BOUT_ID} eventId={EVENT_ID} />);
      await screen.findByLabelText("Alice Chen score");


      expect(screen.queryByRole("button", { name: "Edit time remaining" })).not.toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Put 10 seconds back on the clock" })).toBeDisabled();
      expect(screen.getByRole("button", { name: "Take 10 seconds off the clock" })).toBeDisabled();
    });

    it("a touch stops the running clock", async () => {
      installBackend([], { refereeMode: "timed" });
      render(<Scoreboard boutId={BOUT_ID} eventId={EVENT_ID} />);
      await screen.findByLabelText("Alice Chen score");

      fireEvent.click(screen.getByRole("button", { name: "Start clock" }));
      expect(screen.getByRole("button", { name: "Stop clock" })).toBeInTheDocument();
      fireEvent.click(screen.getByRole("button", { name: "Touch Alice Chen" }));
      await settle();

      expect(screen.getByRole("button", { name: "Start clock" })).toBeEnabled();
    });
  });

  describe("cards", () => {
    it.each([
      {
        name: "a yellow card changes no score and marks the carded fencer",
        tap: "Yellow card Ben Ortiz",
        expected: { alice: "0", ben: "0" },
        cards: { "Ben Ortiz": ["Yellow card"] },
        history: "Yellow card Ben Ortiz0 - 0",
      },
      {
        name: "a red card gives the opponent a touch",
        tap: "Red card Ben Ortiz",
        expected: { alice: "1", ben: "0" },
        cards: { "Ben Ortiz": ["Red card"] },
        history: "Red card Ben Ortiz1 - 0",
      },
    ])("$name", async ({ tap, expected, cards, history }) => {
      const { live } = installBackend([]);
      render(<Scoreboard boutId={BOUT_ID} eventId={EVENT_ID} />);
      await screen.findByLabelText("Alice Chen score");

      fireEvent.click(screen.getByRole("button", { name: tap }));
      await settle();

      expect(scoreOf("Alice Chen")).toBe(expected.alice);
      expect(scoreOf("Ben Ortiz")).toBe(expected.ben);
      for (const [name, labels] of Object.entries(cards)) {
        const list = within(screen.getByRole("list", { name: `${name} cards` }));
        expect(list.getAllByRole("listitem").map((item) => item.getAttribute("aria-label"))).toEqual(labels);
      }
      expect(historyRows()[0]?.replace(/^.*?(Yellow|Red)/, "$1")).toBe(history);
      expect(live()).toHaveLength(1);
    });

    it("a second yellow gives the opponent a touch and shows as a split card", async () => {
      installBackend([]);
      render(<Scoreboard boutId={BOUT_ID} eventId={EVENT_ID} />);
      await screen.findByLabelText("Alice Chen score");

      fireEvent.click(screen.getByRole("button", { name: "Yellow card Ben Ortiz" }));
      await settle();
      fireEvent.click(screen.getByRole("button", { name: "Yellow card Ben Ortiz" }));
      await settle();

      expect(scoreOf("Alice Chen")).toBe("1");
      expect(scoreOf("Ben Ortiz")).toBe("0");
      const list = within(screen.getByRole("list", { name: "Ben Ortiz cards" }));
      expect(list.getAllByRole("listitem").map((item) => item.getAttribute("aria-label"))).toEqual([
        "Yellow card",
        "Yellow card (red)",
      ]);
      expect(historyRows()[0]?.replace(/^.*?Yellow/, "Yellow")).toBe("Yellow card (red) Ben Ortiz1 - 0");
    });

    it("a red card at match point decides the bout", async () => {
      installBackend([1, 2, 3, 4].map((id) => ({ id, competitor_id: ALICE.id, points: 1 })));
      render(<Scoreboard boutId={BOUT_ID} eventId={EVENT_ID} />);
      await screen.findByLabelText("Alice Chen score");

      fireEvent.click(screen.getByRole("button", { name: "Red card Ben Ortiz" }));
      await settle();

      expect(scoreOf("Alice Chen")).toBe("5");
      expect(screen.getByRole("status", { name: "Result" })).toHaveTextContent("Alice Chen wins 5 - 0");
    });

    it("undo takes back the last card", async () => {
      const { live } = installBackend([]);
      render(<Scoreboard boutId={BOUT_ID} eventId={EVENT_ID} />);
      await screen.findByLabelText("Alice Chen score");

      fireEvent.click(screen.getByRole("button", { name: "Red card Alice Chen" }));
      await settle();
      fireEvent.click(screen.getByRole("button", { name: "Undo last action" }));
      await settle();

      expect(scoreOf("Ben Ortiz")).toBe("0");
      expect(screen.queryByRole("list", { name: "Alice Chen cards" })).not.toBeInTheDocument();
      expect(live()).toHaveLength(0);
    });
  });

  describe("double touch", () => {
    const touches = (alice: number, ben: number) => [
      ...Array.from({ length: alice }, (_, index) => ({ id: index + 1, competitor_id: ALICE.id, points: 1 })),
      ...Array.from({ length: ben }, (_, index) => ({ id: alice + index + 1, competitor_id: BEN.id, points: 1 })),
    ];

    async function showBoard(weapon: "epee" | "foil", alice = 0, ben = 0) {
      const installed = installBackend(touches(alice, ben), { weapon });
      render(<Scoreboard boutId={BOUT_ID} eventId={EVENT_ID} />);
      await screen.findByLabelText("Alice Chen score");
      return installed;
    }

    it.each([
      { weapon: "epee" as const, shown: true },
      { weapon: "foil" as const, shown: false },
    ])("is shown: $shown in $weapon", async ({ weapon, shown }) => {
      await showBoard(weapon);

      expect(screen.queryByRole("button", { name: "Double touch" }) !== null).toBe(shown);
    });

    it("gives both fencers a point as one history row, and one undo takes both back", async () => {
      await showBoard("epee", 2, 1);

      fireEvent.click(screen.getByRole("button", { name: "Double touch" }));
      await settle();

      expect(scoreOf("Alice Chen")).toBe("3");
      expect(scoreOf("Ben Ortiz")).toBe("2");
      expect(historyRows()).toHaveLength(4);
      expect(historyRows()[0]).toContain("Double touch");

      fireEvent.click(screen.getByRole("button", { name: "Undo last action" }));
      await settle();

      expect(scoreOf("Alice Chen")).toBe("2");
      expect(scoreOf("Ben Ortiz")).toBe("1");
      expect(historyRows()[0]).toContain("Revoked");
    });

    it("is disabled and explains why when it would be annulled", async () => {
      await showBoard("epee", 4, 4);

      expect(screen.getByRole("button", { name: "Double touch" })).toBeDisabled();
      expect(screen.getByText("Annulled at 4 - 4: both fencers can't win.")).toBeInTheDocument();
    });

    it("decides the bout when it brings one fencer to the target", async () => {
      await showBoard("epee", 4, 3);

      fireEvent.click(screen.getByRole("button", { name: "Double touch" }));
      await settle();

      expect(screen.getByRole("status", { name: "Result" })).toHaveTextContent("Alice Chen wins 5 - 4");
    });

    it("shows the server's message when it refuses the double touch", async () => {
      const { backend } = await showBoard("epee", 4, 3);

      backend.scores.push({ ...touches(0, 1)[0], id: 99, kind: "touch", carded_competitor_id: null, pair_id: null, revoked: false, created_at: "" });
      fireEvent.click(screen.getByRole("button", { name: "Double touch" }));
      await settle();

      expect(screen.getByRole("alert")).toHaveTextContent("a double touch at 4-4 is annulled: both fencers can't win");
    });
  });

  describe("overtime", () => {
    const tiedAt = (points: number) => [
      { id: 1, competitor_id: ALICE.id, points },
      { id: 2, competitor_id: BEN.id, points },
    ];

    async function showBoard(
      initial: { id: number; competitor_id: string; points: number }[],
      options: Parameters<typeof installBackend>[1] = {},
    ) {
      const installed = installBackend(initial, { refereeMode: "untimed", ...options });
      render(<Scoreboard boutId={BOUT_ID} eventId={EVENT_ID} />);
      await screen.findByLabelText("Alice Chen score");
      return installed;
    }

    async function startOvertime() {
      fireEvent.click(screen.getByRole("button", { name: "Start overtime" }));
      const dialog = within(screen.getByRole("dialog", { name: "Start overtime?" }));
      fireEvent.click(dialog.getByRole("button", { name: "Start overtime" }));
      await settle();
    }

    it.each([
      { name: "0 - 0", initial: [], score: 0 },
      { name: "3 - 3", initial: tiedAt(3), score: 3 },
    ])("an untimed bout tied at $name asks first, then starts overtime", async ({ initial, score }) => {
      const { backend } = await showBoard(initial);

      fireEvent.click(screen.getByRole("button", { name: "Start overtime" }));
      const dialog = within(screen.getByRole("dialog", { name: "Start overtime?" }));
      expect(
        dialog.getByText(`Tied ${score} - ${score}. Advantage is drawn at random, and overtime can't be undone.`),
      ).toBeInTheDocument();
      fireEvent.click(dialog.getByRole("button", { name: "Start overtime" }));
      await settle();

      expect(backend.overtimeStartedAt).not.toBeNull();
      expect(screen.getByRole("status", { name: "Overtime" })).toHaveTextContent("Advantage: Alice Chen");
      expect(screen.queryByRole("button", { name: "Start overtime" })).not.toBeInTheDocument();
    });

    it("Keep fencing cancels the start", async () => {
      const { backend } = await showBoard(tiedAt(2));

      fireEvent.click(screen.getByRole("button", { name: "Start overtime" }));
      fireEvent.click(screen.getByRole("button", { name: "Keep fencing" }));
      await settle();

      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(backend.overtimeStartedAt).toBeNull();
      expect(screen.queryByRole("status", { name: "Overtime" })).not.toBeInTheDocument();
    });

    it("isn't offered when the score isn't tied", async () => {
      await showBoard([{ id: 1, competitor_id: ALICE.id, points: 1 }]);

      expect(screen.queryByRole("button", { name: "Start overtime" })).not.toBeInTheDocument();
    });

    it.each([
      { name: "before time runs out", saved: 60_000, enabled: false },
      { name: "at 0:00", saved: 180_000, enabled: true },
    ])("a timed bout's Start overtime, $name", async ({ saved, enabled }) => {
      await showBoard(tiedAt(2), { refereeMode: "timed", clockElapsedMs: saved });

      const button = screen.getByRole("button", { name: "Start overtime" });
      if (enabled) {
        expect(button).toBeEnabled();
        expect(screen.queryByText("Overtime starts once time runs out.")).not.toBeInTheDocument();
      } else {
        expect(button).toBeDisabled();
        expect(screen.getByText("Overtime starts once time runs out.")).toBeInTheDocument();
      }
    });

    it("a timed bout's clock reads 1:00 once overtime starts", async () => {
      await showBoard(tiedAt(2), { refereeMode: "timed", clockElapsedMs: 180_000 });

      await startOvertime();

      expect(screen.getByLabelText("Time remaining")).toHaveTextContent("1:00");
      expect(screen.getByRole("status", { name: "Overtime" })).toBeInTheDocument();
    });

    it("shows who has advantage on the banner and the panel", async () => {
      await showBoard(tiedAt(1), { advantageId: BEN.id });

      await startOvertime();

      expect(screen.getByRole("status", { name: "Overtime" })).toHaveTextContent("Advantage: Ben Ortiz");
      expect(screen.getAllByText("Advantage")).toHaveLength(1);
      const panel = screen.getByLabelText("Ben Ortiz score").parentElement as HTMLElement;
      expect(within(panel).getByText("Advantage")).toBeInTheDocument();
    });

    it("disables Double touch with the overtime explanation in épée", async () => {
      await showBoard(tiedAt(1), { weapon: "epee" });

      await startOvertime();

      expect(screen.getByRole("button", { name: "Double touch" })).toBeDisabled();
      expect(
        screen.getByText("No double touches in overtime: the next touch decides the bout."),
      ).toBeInTheDocument();
    });

    it.each([
      { name: "a touch", tap: "Touch Ben Ortiz", winner: "Ben Ortiz wins 1 - 0" },
      { name: "a red card", tap: "Red card Alice Chen", winner: "Ben Ortiz wins 1 - 0" },
    ])("$name in overtime decides the bout", async ({ tap, winner }) => {
      await showBoard([]);
      await startOvertime();

      fireEvent.click(screen.getByRole("button", { name: tap }));
      await settle();

      expect(screen.getByRole("status", { name: "Result" })).toHaveTextContent(winner);
      expect(screen.queryByRole("button", { name: /^Touch / })).not.toBeInTheDocument();
    });

    it("undo takes back the deciding touch and returns to overtime", async () => {
      await showBoard(tiedAt(2));
      await startOvertime();
      fireEvent.click(screen.getByRole("button", { name: "Touch Ben Ortiz" }));
      await settle();

      fireEvent.click(screen.getByRole("button", { name: "Undo last action" }));
      await settle();

      expect(screen.queryByRole("status", { name: "Result" })).not.toBeInTheDocument();
      expect(screen.getByRole("status", { name: "Overtime" })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Touch Ben Ortiz" })).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Start overtime" })).not.toBeInTheDocument();
      expect(scoreOf("Ben Ortiz")).toBe("2");
    });

    it("ending a tied overtime confirms the advantage fencer wins on priority", async () => {
      const { backend } = await showBoard(tiedAt(3), { advantageId: BEN.id });
      await startOvertime();

      const dialog = askToEnd();
      expect(dialog.getByText("Ben Ortiz wins on priority, 3 - 3. Ending can't be undone.")).toBeInTheDocument();
      fireEvent.click(dialog.getByRole("button", { name: "End bout" }));
      await settle();

      expect(backend.status).toBe("ended");
      expect(screen.getByRole("status", { name: "Bout over" })).toHaveTextContent("Ben Ortiz wins");
    });

    it("lists the overtime start in the history with the advantage fencer", async () => {
      await showBoard(tiedAt(1));
      await startOvertime();

      expect(historyRows().some((row) => row?.includes("Overtime, advantage Alice Chen"))).toBe(true);
    });
  });
});
