import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";

import { Toaster } from "@/components/primitives/toast";
import type { Tournament } from "@/features/tournament/types/tournament";
import { ApiError } from "@/services/api-request";
import { REQUEST_TIMEOUT_MESSAGE, RequestTimeoutError } from "@/services/request-timeout-error";

import { updateTournamentStatus } from "@/features/tournament/services/update-tournament-status";

import { TournamentStatusAction } from "./tournament-status-action";

const refresh = jest.fn();

jest.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
jest.mock("../services/update-tournament-status", () => ({ updateTournamentStatus: jest.fn() }));

const updateMock = jest.mocked(updateTournamentStatus);
const TOURNAMENT = { id: "t1" } as Tournament;

function renderAction(props: React.ComponentProps<typeof TournamentStatusAction>) {
  render(
    <Toaster>
      <TournamentStatusAction {...props} />
    </Toaster>,
  );
}

function confirm(label: string, confirmLabel: string) {
  fireEvent.click(screen.getByRole("button", { name: label }));
  fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: confirmLabel }));
}

describe("TournamentStatusAction", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it.each([
    { action: "start" as const, label: "Start Tournament", confirmLabel: "Start" },
    { action: "complete" as const, label: "Complete Tournament", confirmLabel: "Complete" },
  ])("posts $action after confirming, then refreshes", async ({ action, label, confirmLabel }) => {
    updateMock.mockResolvedValue(TOURNAMENT);
    renderAction({ tournamentId: "t1", action });

    confirm(label, confirmLabel);

    await waitFor(() => expect(refresh).toHaveBeenCalled());
    expect(updateMock).toHaveBeenCalledWith("t1", action);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("can't be dismissed while the request is pending", async () => {
    let resolve: (value: Tournament) => void = () => {};
    updateMock.mockReturnValue(new Promise((settle) => (resolve = settle)));
    renderAction({ tournamentId: "t1", action: "start" });

    confirm("Start Tournament", "Start");

    const dialog = screen.getByRole("dialog");
    await waitFor(() => expect(within(dialog).getByRole("button", { name: "Start" })).toBeDisabled());
    expect(within(dialog).getByRole("button", { name: "Cancel" })).toBeDisabled();
    fireEvent.keyDown(dialog, { key: "Escape" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Close" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    resolve(TOURNAMENT);
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("shows other errors inline and keeps the modal open", async () => {
    updateMock.mockRejectedValue(new ApiError("Something broke", 400));
    renderAction({ tournamentId: "t1", action: "start" });

    confirm("Start Tournament", "Start");

    expect(await screen.findByRole("alert")).toHaveTextContent("Something broke");
    expect(refresh).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  // The refresh remounts the action under the new status, so the message must outlive the modal.
  it("toasts a 409 and refreshes", async () => {
    updateMock.mockRejectedValue(new ApiError("only a pending tournament can be started", 409));
    renderAction({ tournamentId: "t1", action: "start" });

    confirm("Start Tournament", "Start");

    expect(await screen.findByText("only a pending tournament can be started")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it("disables the button and shows why when blocked", () => {
    renderAction({ tournamentId: "t1", action: "start", blockedReason: "Add an event before starting." });

    expect(screen.getByRole("button", { name: "Start Tournament" })).toBeDisabled();
    expect(screen.getByText("Add an event before starting.")).toBeInTheDocument();
  });

  it.each([
    { active: 3, upcoming: 12, warning: "3 bouts are still being fenced and 12 bouts haven't started." },
    { active: 1, upcoming: 0, warning: "1 bout is still being fenced." },
    { active: 0, upcoming: 1, warning: "1 bout hasn't started." },
    { active: 0, upcoming: 0, warning: null },
  ])("warns about  active and  upcoming bouts", ({ active, upcoming, warning }) => {
    renderAction({ tournamentId: "t1", action: "complete", unfinishedBouts: { active, upcoming } });

    fireEvent.click(screen.getByRole("button", { name: "Complete Tournament" }));

    const dialog = screen.getByRole("dialog");
    if (warning) {
      expect(within(dialog).getByText(warning)).toBeInTheDocument();
    } else {
      expect(within(dialog).queryByText(/bouts? (is|are|hasn't|haven't)/)).not.toBeInTheDocument();
    }
  });

  it("relabels submit Retry after a timeout", async () => {
    updateMock.mockRejectedValue(new RequestTimeoutError());
    renderAction({ tournamentId: "t1", action: "complete" });

    confirm("Complete Tournament", "Complete");

    expect(await screen.findByRole("alert")).toHaveTextContent(REQUEST_TIMEOUT_MESSAGE);
    await waitFor(() => expect(screen.getByRole("button", { name: "Retry" })).toBeEnabled());
  });

  it("refreshes when closed after a timeout, since the request may have gone through", async () => {
    updateMock.mockRejectedValue(new RequestTimeoutError());
    renderAction({ tournamentId: "t1", action: "start" });

    confirm("Start Tournament", "Start");
    await screen.findByRole("alert");
    const cancel = screen.getByRole("button", { name: "Cancel" });
    await waitFor(() => expect(cancel).toBeEnabled());
    fireEvent.click(cancel);

    expect(refresh).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("still refreshes on close when a Retry after a timeout fails", async () => {
    updateMock
      .mockRejectedValueOnce(new RequestTimeoutError())
      .mockRejectedValueOnce(new ApiError("Service unavailable", 503));
    renderAction({ tournamentId: "t1", action: "start" });

    confirm("Start Tournament", "Start");
    const retry = await screen.findByRole("button", { name: "Retry" });
    await waitFor(() => expect(retry).toBeEnabled());
    fireEvent.click(retry);
    expect(await screen.findByRole("alert")).toHaveTextContent("Service unavailable");
    const cancel = screen.getByRole("button", { name: "Cancel" });
    await waitFor(() => expect(cancel).toBeEnabled());
    fireEvent.click(cancel);

    expect(refresh).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("says when the unfinished bouts couldn't be counted", () => {
    renderAction({ tournamentId: "t1", action: "complete", unfinishedBouts: null });

    fireEvent.click(screen.getByRole("button", { name: "Complete Tournament" }));

    expect(within(screen.getByRole("dialog")).getByText("Couldn't check for unfinished bouts.")).toBeInTheDocument();
  });
});
