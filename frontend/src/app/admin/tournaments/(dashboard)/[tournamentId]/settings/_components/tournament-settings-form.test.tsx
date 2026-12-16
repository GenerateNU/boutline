import { fireEvent, render, screen } from "@testing-library/react";

import { Toaster } from "@/components/primitives/toast";
import type { Tournament } from "@/features/tournament/types/tournament";
import { apiRequest } from "@/services/api-request";

import { TournamentSettingsForm } from "./tournament-settings-form";

const refresh = jest.fn();

jest.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
jest.mock("../../../../../../../services/api-request", () => ({ apiRequest: jest.fn() }));

const apiRequestMock = jest.mocked(apiRequest);

const START = new Date(2026, 3, 11, 9, 0).toISOString();

const TOURNAMENT: Tournament = {
  id: "t1",
  name: "Boutline Open",
  visibility: "public",
  code: "ABC123",
  status: "active",
  created_by: "u1",
  start_time: START,
  city: "Boston",
  country: "US",
  venue: "Sherman Center",
  latitude: 42.3601,
  longitude: -71.0589,
  state_code: "MA",
  sanctioning_authority: "usfa",
  started_at: null,
  completed_at: null,
  created_at: "2026-10-06T12:00:00Z",
  updated_at: "2026-10-06T12:00:00Z",
  role: "admin",
};

function renderForm(tournament: Partial<Tournament> = {}, canManage = true) {
  render(
    <Toaster>
      <TournamentSettingsForm tournament={{ ...TOURNAMENT, ...tournament }} canManage={canManage} />
    </Toaster>,
  );
}

describe("TournamentSettingsForm", () => {
  beforeEach(() => {
    refresh.mockClear();
    apiRequestMock.mockReset();
  });

  it("shows the tournament's current values, read-only", () => {
    renderForm();

    expect(screen.getByRole("textbox", { name: "Tournament Name" })).toHaveValue("Boutline Open");
    expect(screen.getByRole("textbox", { name: "Location" })).toHaveValue("Boston");
    expect(screen.getByRole("textbox", { name: "Venue" })).toHaveValue("Sherman Center");
    expect(screen.getByRole("combobox", { name: "Authority" })).toHaveTextContent("USFA - United States Fencing Association");
    expect(screen.getByRole("combobox", { name: "Time" })).toHaveTextContent("9:00 AM");
    expect(screen.getByRole("textbox", { name: "Venue" })).toBeDisabled();
  });

  it.each([
    { name: "an admin can edit a pending tournament", status: "pending", canManage: true, edit: "enabled", note: false },
    { name: "an admin can edit an active tournament", status: "active", canManage: true, edit: "enabled", note: false },
    { name: "an admin can't edit an ended tournament", status: "ended", canManage: true, edit: "disabled", note: true },
    { name: "a referee gets no Edit button", status: "active", canManage: false, edit: "absent", note: false },
  ] as const)("$name", ({ status, canManage, edit, note }) => {
    renderForm({ status }, canManage);

    const button = screen.queryByRole("button", { name: "Edit" });
    if (edit === "absent") {
      expect(button).not.toBeInTheDocument();
    } else {
      expect(button).toHaveProperty("disabled", edit === "disabled");
    }
    expect(screen.queryByText("Tournaments can't be edited once they end.") !== null).toBe(note);
  });

  it("saves the edited tournament and refreshes", async () => {
    apiRequestMock.mockResolvedValue({});
    renderForm();

    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Venue" }), { target: { value: " Cabot Center " } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(await screen.findByText("Tournament updated")).toBeInTheDocument();
    expect(apiRequestMock).toHaveBeenCalledWith("/tournaments/t1", {
      method: "PATCH",
      body: JSON.stringify({
        name: "Boutline Open",
        start_time: START,
        city: "Boston",
        venue: "Cabot Center",
        sanctioning_authority: "usfa",
      }),
    });
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "Edit" })).toBeInTheDocument();
  });

  it("shows a tournament without an authority as None", () => {
    renderForm({ sanctioning_authority: null });

    expect(screen.getByRole("combobox", { name: "Authority" })).toHaveTextContent("None");
  });

  it("won't save a blank name", () => {
    renderForm();

    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Tournament Name" }), { target: { value: " " } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(screen.getByText("Enter a tournament name")).toBeInTheDocument();
    expect(apiRequestMock).not.toHaveBeenCalled();
  });

  it("cancelling restores the saved values without a request", () => {
    renderForm();

    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Venue" }), { target: { value: "Elsewhere" } });
    fireEvent.click(screen.getByRole("button", { name: "Cancel editing" }));

    expect(screen.getByRole("textbox", { name: "Venue" })).toHaveValue("Sherman Center");
    expect(screen.getByRole("button", { name: "Edit" })).toBeInTheDocument();
    expect(apiRequestMock).not.toHaveBeenCalled();
  });

  it("shows the error and stays in edit mode when saving fails", async () => {
    apiRequestMock.mockRejectedValue(new Error("tournament has ended"));
    renderForm();

    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(await screen.findByText("tournament has ended")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save" })).toBeInTheDocument();
    expect(refresh).not.toHaveBeenCalled();
  });
});
