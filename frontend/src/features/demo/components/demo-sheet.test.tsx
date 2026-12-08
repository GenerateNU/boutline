import { fireEvent, render, screen } from "@testing-library/react";

import { DemoSheet } from "@/features/demo/components/demo-sheet";

jest.mock("next/navigation", () => ({ useRouter: () => ({ push: jest.fn() }) }));

const STATE = {
  tournament_id: "t1",
  event_id: "e1",
  code: "ABC123",
  name: "Demo · Pools underway · ABC123",
  referee_email: "ref@boutline.dev",
  created_at: "2026-12-08T00:00:00Z",
  stage: "pools",
  focus: {},
  can_reset: false,
};

const OTHER = { ...STATE, tournament_id: "t2", code: "ZZZ999", name: "Demo · Other · ZZZ999" };

function mockApi(routes: Record<string, { status: number; body?: unknown }>) {
  global.fetch = jest.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    const key = Object.keys(routes).find((path) => url.includes(path));
    const route = key ? routes[key] : { status: 404 };
    return { ok: route.status < 400, status: route.status, json: async () => route.body ?? {} } as Response;
  }) as typeof fetch;
}

function renderSheet(tournamentId: string | null) {
  render(
    <DemoSheet
      open
      onOpenChange={jest.fn()}
      tournamentId={tournamentId}
      onNavigate={jest.fn()}
      onClose={jest.fn()}
      onResetPosition={jest.fn()}
    />,
  );
}

describe("DemoSheet", () => {
  it("shows the demo's join code on the This demo tab", async () => {
    mockApi({ "/demo/tournaments/t1": { status: 200, body: STATE } });
    renderSheet("t1");

    expect(await screen.findByLabelText("Join code")).toHaveTextContent("ABC123");
    expect(screen.getByRole("tab", { name: "This demo" })).toBeInTheDocument();
  });

  it("falls back to New demo when the tournament is not a demo", async () => {
    mockApi({ "/demo/tournaments/t1": { status: 404 } });
    renderSheet("t1");

    expect(await screen.findByRole("button", { name: "Create Not started" })).toBeInTheDocument();
    expect(screen.queryByRole("tab", { name: "This demo" })).not.toBeInTheDocument();
  });

  it("opens New demo with no tournament in the URL", () => {
    mockApi({});
    renderSheet(null);

    expect(screen.getByRole("button", { name: "Create Not started" })).toBeInTheDocument();
  });

  it("switches to This demo for a picked recent demo", async () => {
    mockApi({
      "/demo/tournaments/t2": { status: 200, body: OTHER },
      "/demo/tournaments?": { status: 200, body: { data: [OTHER], total: 1, limit: 5, offset: 0 } },
    });
    renderSheet(null);

    fireEvent.mouseDown(screen.getByRole("tab", { name: "Your demos" }));
    fireEvent.click(await screen.findByRole("button", { name: /Demo · Other/ }));

    expect(await screen.findByLabelText("Join code")).toHaveTextContent("ZZZ999");
  });
});
