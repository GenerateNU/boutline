import { fireEvent, render, screen, within } from "@testing-library/react";

import { ALICE, BEN, BOUT_ID, REFEREE_ID, installBackend, settle } from "../fake-backend";

import { Scoreboard } from "./scoreboard";

function scoreOf(name: string) {
  return screen.getByLabelText(`${name} score`).textContent;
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
    render(<Scoreboard boutId={BOUT_ID} />);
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
      name: "a touch",
      initial: [{ id: 1, competitor_id: BEN.id, points: 1 }],
      tap: "Touch Alice Chen",
      expected: { alice: "1", ben: "1" },
    },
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
    render(<Scoreboard boutId={BOUT_ID} />);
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
    render(<Scoreboard boutId={BOUT_ID} />);
    await screen.findByLabelText("Alice Chen score");

    backend.failNextCreate = true;
    fireEvent.click(screen.getByRole("button", { name: "Touch Alice Chen" }));
    await settle();

    expect(screen.getByRole("alert")).toHaveTextContent("database unavailable");
    expect(scoreOf("Alice Chen")).toBe("0");
    expect(scoreOf("Ben Ortiz")).toBe("1");
    expect(live()).toHaveLength(1);
  });

  // The fake bout is first to 5.
  it.each([
    { name: "no banner short of match point", alice: 3, ben: 2, banner: null },
    { name: "names the fencer one touch from winning", alice: 4, ben: 2, banner: "Alice Chen" },
    { name: "names both fencers when tied on match point", alice: 4, ben: 4, banner: "Alice Chen and Ben Ortiz" },
    { name: "no banner once the bout is won", alice: 5, ben: 4, banner: null },
  ])("match point: $name", async ({ alice, ben, banner }) => {
    let id = 0;
    const touches = (competitorId: string, count: number) =>
      Array.from({ length: count }, () => ({ id: ++id, competitor_id: competitorId, points: 1 }));
    installBackend([...touches(ALICE.id, alice), ...touches(BEN.id, ben)]);
    render(<Scoreboard boutId={BOUT_ID} />);
    await screen.findByLabelText("Alice Chen score");

    const shown = screen.queryByRole("status", { name: "Match point" });
    if (banner === null) {
      expect(shown).not.toBeInTheDocument();
    } else {
      expect(shown).toHaveTextContent(banner);
    }
  });

  it("flashes the match point banner as soon as the touch is tapped", async () => {
    installBackend([
      { id: 1, competitor_id: BEN.id, points: 1 },
      { id: 2, competitor_id: BEN.id, points: 1 },
      { id: 3, competitor_id: BEN.id, points: 1 },
    ]);
    render(<Scoreboard boutId={BOUT_ID} />);
    await screen.findByLabelText("Alice Chen score");

    fireEvent.click(screen.getByRole("button", { name: "Touch Ben Ortiz" }));

    expect(screen.getByRole("status", { name: "Match point" })).toHaveTextContent("Ben Ortiz");
    await settle();
  });

  it("announces loading until the bout loads", async () => {
    installBackend([]);
    render(<Scoreboard boutId={BOUT_ID} />);

    expect(screen.getByRole("status")).toHaveTextContent("Loading bout");
    await screen.findByLabelText("Alice Chen score");
    expect(screen.queryByText("Loading bout")).not.toBeInTheDocument();
  });

  it("explains which field failed when the bout id is rejected", async () => {
    installBackend([]);
    render(<Scoreboard boutId="p1" />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "validation failed (path.id: expected string to be RFC 4122 uuid)",
    );
  });

  it.each([
    { name: "the assigned referee", refereeId: REFEREE_ID, expected: REFEREE_ID },
    { name: "the seeded fallback user when no referee is assigned", refereeId: null, expected: "a0000000-0000-4000-8000-000000000001" },
  ])("records touches as $name", async ({ refereeId, expected }) => {
    const { live } = installBackend([], { refereeId });
    render(<Scoreboard boutId={BOUT_ID} />);
    await screen.findByLabelText("Alice Chen score");

    fireEvent.click(screen.getByRole("button", { name: "Touch Alice Chen" }));
    await settle();

    expect(scoreOf("Alice Chen")).toBe("1");
    expect(live().map((score) => score.created_by)).toEqual([expected]);
  });

  const aliceOnMatchPoint = [1, 2, 3, 4].map((id) => ({ id, competitor_id: ALICE.id, points: 1 }));

  describe("confirming the result", () => {
    async function showConfirming(initial = aliceOnMatchPoint) {
      const installed = installBackend(initial);
      render(<Scoreboard boutId={BOUT_ID} />);
      await screen.findByLabelText("Alice Chen score");
      fireEvent.click(screen.getByRole("button", { name: "Touch Alice Chen" }));
      await settle();
      return installed;
    }

    it("the winning touch asks both fencers to confirm instead of ending the bout", async () => {
      const { backend } = await showConfirming();

      expect(screen.getByRole("status", { name: "Confirm result" })).toHaveTextContent(
        "Alice Chen wins 5 - 0",
      );
      expect(screen.queryByRole("button", { name: /^Touch / })).not.toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Confirm Alice Chen" })).toBeEnabled();
      expect(screen.getByRole("button", { name: "Confirm Ben Ortiz" })).toBeEnabled();
      expect(screen.getByRole("button", { name: "Undo last action" })).toBeEnabled();
      expect(backend.status).toBe("active");
    });

    it.each([
      {
        name: "one confirmation keeps the bout open",
        confirms: ["Confirm Alice Chen"],
        over: false,
        status: "active",
      },
      {
        name: "both confirmations end the bout",
        confirms: ["Confirm Alice Chen", "Confirm Ben Ortiz"],
        over: true,
        status: "ended",
      },
    ])("$name", async ({ confirms, over, status }) => {
      const { backend } = await showConfirming();

      for (const label of confirms) {
        fireEvent.click(screen.getByRole("button", { name: label }));
      }
      await settle();

      const bout = screen.queryByRole("status", { name: "Bout over" });
      if (over) {
        expect(bout).toHaveTextContent("Alice Chen wins");
        expect(screen.queryByRole("button")).not.toBeInTheDocument();
      } else {
        expect(bout).not.toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Alice Chen confirmed" })).toBeDisabled();
      }
      expect(backend.status).toBe(status);
    });

    it("undo after one confirmation reopens scoring and resets the confirmations", async () => {
      await showConfirming();

      fireEvent.click(screen.getByRole("button", { name: "Confirm Alice Chen" }));
      fireEvent.click(screen.getByRole("button", { name: "Undo last action" }));
      await settle();

      expect(screen.getByRole("button", { name: "Touch Alice Chen" })).toBeInTheDocument();
      expect(scoreOf("Alice Chen")).toBe("4");
      expect(scoreOf("Ben Ortiz")).toBe("0");
      expect(screen.queryByRole("button", { name: /^Confirm / })).not.toBeInTheDocument();
      expect(historyRows()[0]).toContain("Alice Chen5 - 0Revoked");
      expect(historyRows()[1]).toContain("Alice Chen4 - 0");

      fireEvent.click(screen.getByRole("button", { name: "Touch Alice Chen" }));
      await settle();
      expect(screen.getByRole("button", { name: "Confirm Alice Chen" })).toBeEnabled();
    });

    it("voids confirmations given while a failed end is still recovering", async () => {
      const { backend } = await showConfirming();

      backend.failNextEnd = true;
      let releaseHistory = () => {};
      backend.historyGate = new Promise((resolve) => {
        releaseHistory = resolve;
      });
      fireEvent.click(screen.getByRole("button", { name: "Confirm Alice Chen" }));
      fireEvent.click(screen.getByRole("button", { name: "Confirm Ben Ortiz" }));
      await settle();
      // The reload is waiting on the history, so the end's recovery is still running.
      fireEvent.click(screen.getByRole("button", { name: "Confirm Alice Chen" }));
      fireEvent.click(screen.getByRole("button", { name: "Confirm Ben Ortiz" }));
      releaseHistory();
      await settle();

      expect(screen.getByRole("button", { name: "Confirm Alice Chen" })).toBeEnabled();
      expect(screen.getByRole("button", { name: "Confirm Ben Ortiz" })).toBeEnabled();
      expect(backend.status).toBe("active");
    });

    it("shows the error and asks again when the bout cannot be ended", async () => {
      const { backend } = await showConfirming();

      backend.failNextEnd = true;
      fireEvent.click(screen.getByRole("button", { name: "Confirm Alice Chen" }));
      fireEvent.click(screen.getByRole("button", { name: "Confirm Ben Ortiz" }));
      await settle();

      expect(screen.getByRole("alert")).toHaveTextContent("could not end bout");
      expect(screen.getByRole("status", { name: "Confirm result" })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Confirm Alice Chen" })).toBeEnabled();
      expect(screen.getByRole("button", { name: "Confirm Ben Ortiz" })).toBeEnabled();
      expect(backend.status).toBe("active");
    });
  });

  it("an upcoming bout shows Start match instead of scoring, and starting opens the normal flow", async () => {
    const { backend } = installBackend([], { status: "upcoming" });
    render(<Scoreboard boutId={BOUT_ID} />);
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
    render(<Scoreboard boutId={BOUT_ID} />);
    await screen.findByLabelText("Alice Chen score");

    fireEvent.click(screen.getByRole("button", { name: "Start match" }));
    await settle();

    expect(backend.status).toBe("active");
    expect(backend.refereeId).toBe(expected);
    expect(screen.getByRole("button", { name: "Touch Alice Chen" })).toBeInTheDocument();
  });

  it("keeps Start match and shows the reason when the backend refuses to start", async () => {
    const { backend } = installBackend([], { status: "upcoming" });
    render(<Scoreboard boutId={BOUT_ID} />);
    await screen.findByLabelText("Alice Chen score");

    // Another device started it after this screen loaded.
    backend.status = "active";
    fireEvent.click(screen.getByRole("button", { name: "Start match" }));
    await settle();

    expect(screen.getByRole("alert")).toHaveTextContent("only an upcoming bout can be started");
    expect(backend.refereeId).toBe(REFEREE_ID);
  });

  it("shows only the final score for a bout that has already ended, without naming a winner short of the target", async () => {
    installBackend([{ id: 1, competitor_id: BEN.id, points: 1 }], { status: "ended" });
    render(<Scoreboard boutId={BOUT_ID} />);
    await screen.findByLabelText("Alice Chen score");

    expect(screen.getByRole("status", { name: "Bout over" })).not.toHaveTextContent("wins");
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
    render(<Scoreboard boutId={BOUT_ID} />);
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
    render(<Scoreboard boutId={BOUT_ID} />);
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
    const keepTime = () => fireEvent.click(screen.getByRole("switch", { name: "Keep time on this screen" }));

    it.each([
      { name: "the clock is hidden until the referee turns timekeeping on", toggle: false, clock: null },
      { name: "turning timekeeping on shows the bout's time limit", toggle: true, clock: "3:00" },
    ])("$name", async ({ toggle, clock }) => {
      installBackend([]);
      render(<Scoreboard boutId={BOUT_ID} />);
      await screen.findByLabelText("Alice Chen score");

      if (toggle) {
        keepTime();
      }

      expect(screen.queryByLabelText("Time remaining")?.textContent ?? null).toBe(clock);
    });

    it("reopening a bout whose clock has run shows the clock at its saved time", async () => {
      installBackend([], { clockElapsedMs: 60_000 });
      render(<Scoreboard boutId={BOUT_ID} />);
      await screen.findByLabelText("Alice Chen score");

      expect(screen.getByRole("switch", { name: "Keep time on this screen" })).toBeChecked();
      expect(screen.getByLabelText("Time remaining")).toHaveTextContent("2:00");
    });

    it("can't run the clock before the bout starts", async () => {
      installBackend([], { status: "upcoming" });
      render(<Scoreboard boutId={BOUT_ID} />);
      await screen.findByLabelText("Alice Chen score");

      keepTime();

      expect(screen.getByRole("button", { name: "Start clock" })).toBeDisabled();
    });

    it.each([
      { name: "typing m:ss", typed: "1:30", shown: "1:30", stored: 90_000 },
      { name: "typing plain seconds", typed: "45", shown: "0:45", stored: 135_000 },
    ])("tapping the time sets it by $name and saves it", async ({ typed, shown, stored }) => {
      const { backend } = installBackend([], { clockElapsedMs: 30_000 });
      render(<Scoreboard boutId={BOUT_ID} />);
      await screen.findByLabelText("Alice Chen score");

      fireEvent.click(screen.getByRole("button", { name: "Edit time remaining" }));
      fireEvent.change(screen.getByRole("textbox", { name: "Time remaining" }), { target: { value: typed } });
      fireEvent.click(screen.getByRole("button", { name: "Set" }));
      await settle();

      expect(screen.getByLabelText("Time remaining")).toHaveTextContent(shown);
      expect(backend.clockElapsedMs).toBe(stored);
    });

    it("refuses a typed time past the limit and keeps the editor open", async () => {
      installBackend([], { clockElapsedMs: 30_000 });
      render(<Scoreboard boutId={BOUT_ID} />);
      await screen.findByLabelText("Alice Chen score");

      fireEvent.click(screen.getByRole("button", { name: "Edit time remaining" }));
      fireEvent.change(screen.getByRole("textbox", { name: "Time remaining" }), { target: { value: "4:00" } });
      fireEvent.click(screen.getByRole("button", { name: "Set" }));

      expect(screen.getByRole("alert")).toHaveTextContent("Enter the time as m:ss, up to 3:00.");
      expect(screen.getByRole("textbox", { name: "Time remaining" })).toBeInTheDocument();
    });

    it("cancelling the editor leaves the time alone", async () => {
      const { backend } = installBackend([], { clockElapsedMs: 30_000 });
      render(<Scoreboard boutId={BOUT_ID} />);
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
      const { backend } = installBackend([], { clockElapsedMs: 30_000 });
      render(<Scoreboard boutId={BOUT_ID} />);
      await screen.findByLabelText("Alice Chen score");

      fireEvent.click(screen.getByRole("button", { name: button }));
      await settle();

      expect(screen.getByLabelText("Time remaining")).toHaveTextContent(shown);
      expect(backend.clockElapsedMs).toBe(stored);
    });

    it("can't change the time before the bout starts", async () => {
      installBackend([], { status: "upcoming" });
      render(<Scoreboard boutId={BOUT_ID} />);
      await screen.findByLabelText("Alice Chen score");

      keepTime();

      expect(screen.queryByRole("button", { name: "Edit time remaining" })).not.toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Put 10 seconds back on the clock" })).toBeDisabled();
      expect(screen.getByRole("button", { name: "Take 10 seconds off the clock" })).toBeDisabled();
    });

    it("a touch stops the running clock", async () => {
      installBackend([]);
      render(<Scoreboard boutId={BOUT_ID} />);
      await screen.findByLabelText("Alice Chen score");

      keepTime();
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
      render(<Scoreboard boutId={BOUT_ID} />);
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
      render(<Scoreboard boutId={BOUT_ID} />);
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

    it("a red card at match point moves the bout to confirming", async () => {
      installBackend([1, 2, 3, 4].map((id) => ({ id, competitor_id: ALICE.id, points: 1 })));
      render(<Scoreboard boutId={BOUT_ID} />);
      await screen.findByLabelText("Alice Chen score");

      fireEvent.click(screen.getByRole("button", { name: "Red card Ben Ortiz" }));
      await settle();

      expect(scoreOf("Alice Chen")).toBe("5");
      expect(screen.getByRole("button", { name: /Confirm.*Alice Chen/i })).toBeInTheDocument();
    });

    it("undo takes back the last card", async () => {
      const { live } = installBackend([]);
      render(<Scoreboard boutId={BOUT_ID} />);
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
});
