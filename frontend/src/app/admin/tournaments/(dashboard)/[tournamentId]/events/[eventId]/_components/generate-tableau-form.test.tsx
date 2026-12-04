import { fireEvent, render, screen } from "@testing-library/react";

import { Toaster } from "@/components/primitives/toast";
import { apiRequest } from "@/services/api-request";

import { GenerateTableauForm } from "./generate-tableau-form";

const push = jest.fn();
const TABLEAU_HREF = "/tournaments/t-1/events/e-1/tableau";

jest.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
jest.mock("../../../../../../../../services/api-request", () => ({ apiRequest: jest.fn() }));

const apiRequestMock = jest.mocked(apiRequest);

function renderForm(directEliminationId: string | null = "de 1") {
  render(
    <Toaster>
      <GenerateTableauForm
        tournamentId="t-1"
        eventId="e-1"
        directEliminationId={directEliminationId}
        places={[1, 2, 3, 3, 5]}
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

describe("GenerateTableauForm", () => {
  beforeEach(() => {
    push.mockClear();
    apiRequestMock.mockReset();
  });

  const outcomes = [
    {
      name: "confirms and goes to the tableau on success",
      result: () => Promise.resolve({}),
      message: "Tableau drawn",
      pushes: [[TABLEAU_HREF]],
    },
    {
      name: "shows the backend error and stays put on failure",
      result: () => Promise.reject(new Error("at least 2 fencers must advance to draw a tableau")),
      message: "at least 2 fencers must advance to draw a tableau",
      pushes: [],
    },
  ];

  it.each(outcomes)("$name", async ({ result, message, pushes }) => {
    apiRequestMock.mockImplementation(result);

    renderForm();
    submit();

    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(push.mock.calls).toEqual(pushes);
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
    apiRequestMock.mockResolvedValue({ id: "new-de" });

    renderForm(directEliminationId);
    submit(percent);

    await screen.findByText("Tableau drawn");
    expect(apiRequestMock.mock.calls.map(([path, init]) => [path, JSON.parse(String(init?.body))])).toEqual(calls);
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
});
