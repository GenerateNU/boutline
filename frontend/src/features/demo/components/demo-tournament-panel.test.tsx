import { fireEvent, render, screen, waitFor } from "@testing-library/react";

import { DemoTournamentPanel } from "@/features/demo/components/demo-tournament-panel";
import { DemoTournamentState } from "@/features/demo/types/demo";

const STATE: DemoTournamentState = {
  tournament_id: "t1",
  event_id: "e1",
  code: "ABC123",
  name: "Demo · Pools underway · ABC123",
  referee_email: "ref@boutline.dev",
  created_at: "2026-12-08T00:00:00Z",
  stage: "pools",
  focus: { pool_id: "p1", bout_id: "b1" },
  can_reset: true,
};

function renderPanel(state: DemoTournamentState) {
  const onNavigate = jest.fn();
  const onClose = jest.fn();
  render(
    <DemoTournamentPanel query={{ state, status: "ready", retry: jest.fn() }} onNavigate={onNavigate} onClose={onClose} />,
  );
  return { onNavigate, onClose };
}

describe("DemoTournamentPanel", () => {
  const fetchMock = jest.fn();

  beforeEach(() => {
    global.fetch = fetchMock;
  });

  afterEach(() => {
    fetchMock.mockReset();
  });

  it("renders the demo details, shortcuts and the three device steps", () => {
    renderPanel(STATE);

    expect(screen.getByLabelText("Join code")).toHaveTextContent("ABC123");
    expect(screen.getByText("Pools underway")).toBeInTheDocument();
    expect(screen.getByText("On the referee phone, sign in as ref@boutline.dev")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Pool to referee" })).toHaveAttribute(
      "href",
      "/admin/tournaments/t1/events/e1/pools/p1",
    );
    expect(screen.getByRole("link", { name: "Referee next bout" })).toHaveAttribute(
      "href",
      "/tournaments/t1/events/e1/bout/b1/referee",
    );
    expect(screen.getByRole("link", { name: "Spectator view" })).toHaveAttribute(
      "href",
      "/tournaments/t1/events/e1/pooling",
    );
    expect(screen.getByText("Admin laptop")).toBeInTheDocument();
    expect(screen.getByText("Referee phone")).toBeInTheDocument();
    expect(screen.getByText("Spectator devices")).toBeInTheDocument();
  });

  it("closes the sheet when a shortcut is followed", () => {
    const { onClose } = renderPanel(STATE);

    fireEvent.click(screen.getByRole("link", { name: "Tournament dashboard" }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("hides the jump options when the user cannot reset", () => {
    renderPanel({ ...STATE, can_reset: false });

    expect(screen.queryByText(/Jump to:/)).not.toBeInTheDocument();
  });

  it("sends one reset after arming then confirming a jump, then navigates", async () => {
    const result = { ...STATE, focus: { bout_id: "b9" } };
    fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => result });
    const { onNavigate } = renderPanel(STATE);

    const option = screen.getByRole("button", { name: /Jump to: Final to fence/ });
    fireEvent.click(option);
    expect(fetchMock).not.toHaveBeenCalled();
    fireEvent.click(option);
    fireEvent.click(option);

    await waitFor(() => expect(onNavigate).toHaveBeenCalledWith("/tournaments/t1/events/e1/bout/b9/referee"));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: "PUT", body: JSON.stringify({ scenario: "de_final" }) });
  });

  it("offers a retry on error", () => {
    const retry = jest.fn();
    render(<DemoTournamentPanel query={{ state: null, status: "error", retry }} onNavigate={jest.fn()} onClose={jest.fn()} />);

    fireEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(retry).toHaveBeenCalledTimes(1);
  });
});
