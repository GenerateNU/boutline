import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";

import { ApiError } from "@/services/api-request";
import { REQUEST_TIMEOUT_MESSAGE, RequestTimeoutError } from "@/services/request-timeout-error";

import { updateTournamentStatus } from "../_services/update-tournament-status";

import { TournamentStatusAction } from "./tournament-status-action";

const refresh = jest.fn();

jest.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
jest.mock("../_services/update-tournament-status", () => ({ updateTournamentStatus: jest.fn() }));

const updateMock = jest.mocked(updateTournamentStatus);

function confirm(label: string) {
  fireEvent.click(screen.getByRole("button", { name: label }));
  fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: label }));
}

describe("TournamentStatusAction", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it.each([
    { action: "start" as const, label: "Start Tournament" },
    { action: "complete" as const, label: "Complete Tournament" },
  ])("posts $action after confirming, then refreshes", async ({ action, label }) => {
    updateMock.mockResolvedValue({});
    render(<TournamentStatusAction tournamentId="t1" action={action} />);

    confirm(label);

    await waitFor(() => expect(refresh).toHaveBeenCalled());
    expect(updateMock).toHaveBeenCalledWith("t1", action);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("can't be dismissed while the request is pending", async () => {
    let resolve: (value: unknown) => void = () => {};
    updateMock.mockReturnValue(new Promise((settle) => (resolve = settle)));
    render(<TournamentStatusAction tournamentId="t1" action="start" />);

    confirm("Start Tournament");

    const dialog = screen.getByRole("dialog");
    await waitFor(() => expect(within(dialog).getByRole("button", { name: "Start Tournament" })).toBeDisabled());
    expect(within(dialog).getByRole("button", { name: "Cancel" })).toBeDisabled();
    fireEvent.keyDown(dialog, { key: "Escape" });
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    resolve({});
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it.each([
    { status: 409, refreshes: true },
    { status: 400, refreshes: false },
  ])("shows a $status error inline, keeps the modal open, refreshes: $refreshes", async ({ status, refreshes }) => {
    updateMock.mockRejectedValue(new ApiError("Tournament already started", status));
    render(<TournamentStatusAction tournamentId="t1" action="start" />);

    confirm("Start Tournament");

    expect(await screen.findByRole("alert")).toHaveTextContent("Tournament already started");
    expect(refresh).toHaveBeenCalledTimes(refreshes ? 1 : 0);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("relabels submit Retry after a timeout", async () => {
    updateMock.mockRejectedValue(new RequestTimeoutError());
    render(<TournamentStatusAction tournamentId="t1" action="complete" />);

    confirm("Complete Tournament");

    expect(await screen.findByRole("alert")).toHaveTextContent(REQUEST_TIMEOUT_MESSAGE);
    expect(screen.getByRole("button", { name: "Retry" })).toBeEnabled();
  });

  it("refreshes when closed after a timeout, since the request may have gone through", async () => {
    updateMock.mockRejectedValue(new RequestTimeoutError());
    render(<TournamentStatusAction tournamentId="t1" action="start" />);

    confirm("Start Tournament");
    await screen.findByRole("alert");
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(refresh).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
