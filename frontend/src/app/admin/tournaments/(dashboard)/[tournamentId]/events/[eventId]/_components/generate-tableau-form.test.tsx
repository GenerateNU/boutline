import { fireEvent, render, screen, waitFor } from "@testing-library/react";

import { Toaster } from "@/components/primitives/toast";
import { ApiError, apiPost } from "@/services/api-request";
import { RequestTimeoutError } from "@/services/request-timeout-error";

import { checkTableauDrawn } from "../_services/check-tableau-drawn";
import { GenerateTableauForm } from "./generate-tableau-form";

const push = jest.fn();
const onDrawn = jest.fn();

jest.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
jest.mock("../../../../../../../../services/api-request", () => ({
  ...jest.requireActual("../../../../../../../../services/api-request"),
  apiPost: jest.fn(),
}));
jest.mock("../_services/check-tableau-drawn", () => ({ checkTableauDrawn: jest.fn() }));

const apiPostMock = jest.mocked(apiPost);
const checkTableauDrawnMock = jest.mocked(checkTableauDrawn);

function renderForm(directEliminationId: string | null = "de 1") {
  render(
    <Toaster>
      <GenerateTableauForm
        tournamentId="t-1"
        eventId="e-1"
        directEliminationId={directEliminationId}
        places={[1, 2, 3, 3, 5]}
        onDrawn={onDrawn}
      />
    </Toaster>,
  );
}

function submit(percent?: string) {
  if (percent) {
    fireEvent.change(screen.getByLabelText(/Advance %/), { target: { value: percent } });
  }
  fireEvent.click(screen.getByRole("button", { name: "Generate Tableau" }));
}

// Retry shows a render before the transition ends, while still disabled.
async function clickRetry() {
  const retry = await screen.findByRole("button", { name: "Retry" });
  await waitFor(() => expect(retry).toBeEnabled());
  fireEvent.click(retry);
}

describe("GenerateTableauForm", () => {
  beforeEach(() => {
    push.mockClear();
    onDrawn.mockClear();
    apiPostMock.mockReset();
    checkTableauDrawnMock.mockReset();
  });

  const outcomes = [
    {
      name: "confirms and opens the admin tableau on success",
      result: () => Promise.resolve({}),
      message: "Tableau drawn",
      navigations: 1,
    },
    {
      name: "shows the backend error and stays put on failure",
      result: () => Promise.reject(new Error("at least 2 fencers must advance to draw a tableau")),
      message: "at least 2 fencers must advance to draw a tableau",
      navigations: 0,
    },
  ];

  it.each(outcomes)("$name", async ({ result, message, navigations }) => {
    apiPostMock.mockImplementation(result);

    renderForm();
    submit();

    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(push.mock.calls).toEqual(navigations ? [["/admin/tournaments/t-1/events/e-1/tableau"]] : []);
    expect(onDrawn).toHaveBeenCalledTimes(navigations);
  });

  const requests = [
    {
      name: "draws everyone by default",
      directEliminationId: "de 1",
      percent: undefined,
      calls: [["/direct-eliminations/de%201/generate", { advance_percent: 100 }]],
    },
    {
      name: "posts the edited percentage",
      directEliminationId: "de 1",
      percent: "80",
      calls: [["/direct-eliminations/de%201/generate", { advance_percent: 80 }]],
    },
    {
      name: "creates the direct elimination first when there is none",
      directEliminationId: null,
      percent: undefined,
      calls: [
        ["/direct-eliminations", { event_id: "e-1" }],
        ["/direct-eliminations/new-de/generate", { advance_percent: 100 }],
      ],
    },
  ];

  it.each(requests)("$name", async ({ directEliminationId, percent, calls }) => {
    apiPostMock.mockResolvedValue({ id: "new-de" });

    renderForm(directEliminationId);
    submit(percent);

    await screen.findByText("Tableau drawn");
    expect(apiPostMock.mock.calls).toEqual(calls);
  });

  it("creates again when the draw is retried, since creating is idempotent", async () => {
    apiPostMock
      .mockResolvedValueOnce({ id: "new-de" })
      .mockRejectedValueOnce(new Error("at least 2 fencers must advance to draw a tableau"))
      .mockResolvedValueOnce({ id: "new-de" })
      .mockResolvedValueOnce({});

    renderForm(null);
    submit("10");
    await screen.findByText("at least 2 fencers must advance to draw a tableau");
    submit("100");

    await screen.findByText("Tableau drawn");
    expect(apiPostMock.mock.calls.map(([path]) => path)).toEqual([
      "/direct-eliminations",
      "/direct-eliminations/new-de/generate",
      "/direct-eliminations",
      "/direct-eliminations/new-de/generate",
    ]);
  });

  it.each([
    { name: "a conflict", error: new ApiError("the tableau has already been drawn", 409) },
    { name: "a refusal", error: new ApiError("the direct elimination must be upcoming", 422) },
    { name: "a network error", error: new Error("offline") },
  ])("opens the admin tableau when a retry after a timeout fails with $name but finds it drawn", async ({ error }) => {
    apiPostMock.mockRejectedValueOnce(new RequestTimeoutError()).mockRejectedValueOnce(error);
    checkTableauDrawnMock.mockResolvedValue(true);

    renderForm();
    submit();
    await clickRetry();

    await waitFor(() => expect(push.mock.calls).toEqual([["/admin/tournaments/t-1/events/e-1/tableau"]]));
  });

  it.each([
    { name: "no tableau", check: () => Promise.resolve(false) },
    { name: "a failed check", check: () => Promise.reject(new Error("offline")) },
  ])("shows a retry's conflict and stays put after $name", async ({ check }) => {
    const refusal = "the event's pool stage must end before the tableau can be drawn";
    apiPostMock.mockRejectedValueOnce(new RequestTimeoutError()).mockRejectedValueOnce(new ApiError(refusal, 409));
    checkTableauDrawnMock.mockImplementation(check);

    renderForm();
    submit();
    await clickRetry();

    expect(await screen.findByText(refusal)).toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();
  });

  it("shows a conflict that follows no timeout and stays put", async () => {
    apiPostMock.mockRejectedValueOnce(new ApiError("the tableau has already been drawn", 409));

    renderForm();
    submit();

    expect(await screen.findByText("the tableau has already been drawn")).toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();
  });

  it.each([
    { percent: "100", want: "5 of 5 fencers advance" },
    { percent: "40", want: "2 of 5 fencers advance" },
    { percent: "60", want: "4 of 5 fencers advance" },
  ])("previews $want at $percent%", ({ percent, want }) => {
    renderForm();

    fireEvent.change(screen.getByLabelText(/Advance %/), { target: { value: percent } });

    expect(screen.getByText(want)).toBeInTheDocument();
  });

  it("hides the preview while the percentage is out of range", () => {
    renderForm();

    fireEvent.change(screen.getByLabelText(/Advance %/), { target: { value: "0" } });

    expect(screen.queryByText(/fencers advance/)).not.toBeInTheDocument();
  });

  it("fills the field from a suggested bracket size", () => {
    renderForm();

    fireEvent.click(screen.getByRole("radio", { name: "4 fencers · 80%" }));

    expect(screen.getByLabelText(/Advance %/)).toHaveValue(80);
    expect(screen.getByText("4 of 5 fencers advance")).toBeInTheDocument();
  });
});
