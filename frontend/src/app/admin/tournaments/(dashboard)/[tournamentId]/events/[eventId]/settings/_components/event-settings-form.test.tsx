import { fireEvent, render, screen } from "@testing-library/react";

import { Toaster } from "@/components/primitives/toast";
import type { TournamentEvent } from "@/features/event/types/event";
import { apiRequest } from "@/services/api-request";
import type { PoolStage } from "@/features/pool-stage/types/pool-stage";

import { EventSettingsForm } from "./event-settings-form";

const refresh = jest.fn();

jest.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
jest.mock("../../../../../../../../../services/api-request", () => ({ apiRequest: jest.fn() }));

const apiRequestMock = jest.mocked(apiRequest);

const EVENT: TournamentEvent = {
  id: "e1",
  tournament_id: "t1",
  format: "pool_then_direct_elimination",
  name: "Div I-A Junior Mixed Foil",
  type: "individual",
  weapon: "foil",
  gender: "other",
  age_category: "junior",
  rating_limit: "c_and_under",
  qualifier: false,
  competitor_count: 0,
  status: "upcoming",
  start_time: "2026-10-19T08:00:00.000Z",
  started_at: null,
  completed_at: null,
  created_at: "2026-10-01T00:00:00.000Z",
  updated_at: "2026-10-01T00:00:00.000Z",
};

const POOL_STAGE: PoolStage = {
  id: "s1",
  event_id: "e1",
  max_competitor_per_pool: 10,
  status: "upcoming",
  start_time: null,
  started_at: null,
  completed_at: null,
  created_at: "2026-10-01T00:00:00.000Z",
  updated_at: "2026-10-01T00:00:00.000Z",
};

function renderForm(event: Partial<TournamentEvent> = {}, poolStage: PoolStage | null = null) {
  render(
    <Toaster>
      <EventSettingsForm event={{ ...EVENT, ...event }} poolStage={poolStage} />
    </Toaster>,
  );
}

function pressed(name: string) {
  return screen.getByRole("button", { name }).getAttribute("aria-pressed");
}

describe("EventSettingsForm", () => {
  beforeEach(() => {
    refresh.mockClear();
    apiRequestMock.mockReset();
  });

  it("shows the event's current values, read-only", () => {
    renderForm();

    expect(screen.getByRole("combobox", { name: "Type of Event" })).toHaveTextContent("Individual");
    expect(screen.getByRole("combobox", { name: "Rating Level" })).toHaveTextContent("Division II (C & under)");
    expect(screen.getByRole("combobox", { name: "Time" })).toHaveTextContent("8:00 AM");
    expect(pressed("Foil")).toBe("true");
    expect(pressed("Mixed")).toBe("true");
    expect(screen.getByRole("button", { name: "Sabre" })).toBeDisabled();
  });

  it.each([
    { name: "an upcoming event can be edited", status: "upcoming", disabled: false, note: false },
    { name: "a started event can't be edited", status: "active", disabled: true, note: true },
    { name: "an ended event can't be edited", status: "ended", disabled: true, note: true },
  ] as const)("$name", ({ status, disabled, note }) => {
    renderForm({ status });

    expect(screen.getByRole("button", { name: "Edit" })).toHaveProperty("disabled", disabled);
    expect(screen.queryByText("Events can only be edited before they start.") !== null).toBe(note);
  });

  it("saves the edited event and refreshes", async () => {
    apiRequestMock.mockResolvedValue({});
    renderForm();

    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    fireEvent.click(screen.getByRole("button", { name: "Sabre" }));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(await screen.findByText("Event updated")).toBeInTheDocument();
    expect(apiRequestMock).toHaveBeenCalledWith("/events/e1", {
      method: "PATCH",
      body: JSON.stringify({
        start_time: "2026-10-19T08:00:00.000Z",
        type: "individual",
        weapon: "sabre",
        gender: "other",
        age_category: "junior",
        rating_limit: "c_and_under",
      }),
    });
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "Edit" })).toBeInTheDocument();
  });

  it.each([
    { name: "a cleared type as None", event: { type: null }, field: "Type of Event", text: "None" },
    { name: "a cleared age category as None", event: { age_category: null }, field: "Age Category", text: "None" },
    { name: "a retired age category", event: { age_category: "y8" }, field: "Age Category", text: "Y8" },
    { name: "a retired rating limit", event: { rating_limit: "b_and_under" }, field: "Rating Level", text: "B & under" },
  ] as const)("shows $name", ({ event, field, text }) => {
    renderForm(event);

    expect(screen.getByRole("combobox", { name: field })).toHaveTextContent(text);
  });

  it("shows a refreshed event when not editing", () => {
    const { rerender } = render(
      <Toaster>
        <EventSettingsForm event={EVENT} poolStage={null} />
      </Toaster>,
    );
    rerender(
      <Toaster>
        <EventSettingsForm event={{ ...EVENT, weapon: "epee" }} poolStage={null} />
      </Toaster>,
    );

    expect(pressed("Epee")).toBe("true");
  });

  it.each([
    { name: "an upcoming pool stage's size can be changed", status: "upcoming", disabled: false },
    { name: "a started pool stage's size can't be changed", status: "active", disabled: true },
  ] as const)("$name", ({ status, disabled }) => {
    renderForm({}, { ...POOL_STAGE, max_competitor_per_pool: 8, status });

    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    const field = screen.getByRole("combobox", { name: "Max Fencers per Pool" });

    expect(field).toHaveTextContent("8");
    expect(field).toHaveProperty("disabled", disabled);
  });

  it("won't save a date without a time", () => {
    renderForm({ start_time: null });

    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    fireEvent.click(screen.getByRole("combobox", { name: "Date" }));
    fireEvent.click(screen.getAllByRole("gridcell")[10].querySelector("button")!);
    fireEvent.click(screen.getByRole("button", { name: "Choose Date" }));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(screen.getByText("Pick both a date and a time")).toBeInTheDocument();
    expect(apiRequestMock).not.toHaveBeenCalled();
  });

  it("no longer shows a Qualifier setting", () => {
    renderForm();

    expect(screen.queryByText("Qualifier")).not.toBeInTheDocument();
  });

  it("cancelling restores the saved values without a request", () => {
    renderForm();

    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    fireEvent.click(screen.getByRole("button", { name: "Sabre" }));
    fireEvent.click(screen.getByRole("button", { name: "Cancel editing" }));

    expect(pressed("Foil")).toBe("true");
    expect(screen.getByRole("button", { name: "Edit" })).toBeInTheDocument();
    expect(apiRequestMock).not.toHaveBeenCalled();
  });

  it("shows the error and stays in edit mode when saving fails", async () => {
    apiRequestMock.mockRejectedValue(new Error("only an upcoming event can be edited"));
    renderForm();

    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(await screen.findByText("only an upcoming event can be edited")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save" })).toBeInTheDocument();
    expect(refresh).not.toHaveBeenCalled();
  });
});
