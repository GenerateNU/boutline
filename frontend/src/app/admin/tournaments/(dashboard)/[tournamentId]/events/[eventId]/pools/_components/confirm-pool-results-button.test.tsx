import { fireEvent, render, screen } from "@testing-library/react";

import { Toaster } from "@/components/primitives/toast";
import { apiPost } from "@/services/api-request";

import { ConfirmPoolResultsButton } from "./confirm-pool-results-button";

const push = jest.fn();
const refresh = jest.fn();

jest.mock("next/navigation", () => ({ useRouter: () => ({ push, refresh }) }));
jest.mock("../../../../../../../../../services/api-request", () => ({ apiPost: jest.fn() }));

const apiPostMock = jest.mocked(apiPost);

function renderButton(directEliminationId: string | null) {
  render(
    <Toaster>
      <ConfirmPoolResultsButton
        tournamentId="t1"
        eventId="e1"
        poolStageId="s1"
        directEliminationId={directEliminationId}
        places={[1, 2, 2, 4]}
        disabled={false}
      />
    </Toaster>,
  );
  fireEvent.click(screen.getByRole("button", { name: "Confirm Pool Results" }));
}

describe("ConfirmPoolResultsButton", () => {
  beforeEach(() => {
    push.mockClear();
    refresh.mockClear();
    apiPostMock.mockReset();
    apiPostMock.mockResolvedValue({ id: "new-de" });
  });

  const cases = [
    {
      name: "draws the tableau from the event's direct elimination",
      directEliminationId: "de1",
      paths: ["/pool-stages/s1/confirm", "/direct-eliminations/de1/generate"],
    },
    {
      name: "creates the direct elimination first when there is none",
      directEliminationId: null,
      paths: ["/pool-stages/s1/confirm", "/direct-eliminations", "/direct-eliminations/new-de/generate"],
    },
  ];

  it.each(cases)("$name", async ({ directEliminationId, paths }) => {
    renderButton(directEliminationId);
    fireEvent.click(await screen.findByRole("button", { name: "Generate Tableau" }));

    expect(await screen.findByText("Tableau drawn")).toBeInTheDocument();
    expect(apiPostMock.mock.calls.map(([path]) => path)).toEqual(paths);
    expect(push.mock.calls).toEqual([["/admin/tournaments/t1/events/e1/tableau"]]);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("previews how many fencers the advance percentage keeps", async () => {
    renderButton("de1");
    const field = await screen.findByLabelText(/Advance %/);
    expect(screen.getByText("4 of 4 fencers advance")).toBeInTheDocument();

    fireEvent.change(field, { target: { value: "25" } });
    expect(screen.getByText("1 of 4 fencers advance")).toBeInTheDocument();

    // A cut through a tie keeps everyone tied at that place.
    fireEvent.change(field, { target: { value: "50" } });
    expect(screen.getByText("3 of 4 fencers advance")).toBeInTheDocument();

    fireEvent.change(field, { target: { value: "" } });
    expect(screen.queryByText(/fencers advance/)).not.toBeInTheDocument();
  });

  it("refreshes the page when the confirmation is closed", async () => {
    renderButton("de1");
    fireEvent.click(await screen.findByRole("button", { name: "Close" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(refresh).toHaveBeenCalled();
  });

  it("shows the backend error and opens no confirmation when confirming fails", async () => {
    apiPostMock.mockRejectedValue(new Error("every bout must end before the pool results can be confirmed"));

    renderButton("de1");

    expect(await screen.findByText("every bout must end before the pool results can be confirmed")).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(refresh).toHaveBeenCalled();
  });
});
