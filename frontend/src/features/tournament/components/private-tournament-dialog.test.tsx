import { act, fireEvent, render, screen } from "@testing-library/react";

import { PrivateTournamentDialog } from "@/features/tournament/components/private-tournament-dialog";
import { listDemoTournaments } from "@/features/demo/services/list-demo-tournaments";
import { apiRequest } from "@/services/api-request";

const push = jest.fn();

jest.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
jest.mock("../../../services/api-request", () => ({ apiRequest: jest.fn() }));

jest.mock("../../demo/services/list-demo-tournaments", () => ({
  listDemoTournaments: jest.fn(),
}));

const listMock = jest.mocked(listDemoTournaments);
const apiRequestMock = jest.mocked(apiRequest);

async function submit(code: string) {
  render(
    <PrivateTournamentDialog
      open
      onOpenChange={jest.fn()}
      returnFocusTo={{ current: null }}
      signedIn={false}
    />,
  );
  fireEvent.change(screen.getByRole("textbox", { name: "Tournament code" }), {
    target: { value: code },
  });
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "Submit" }));
  });
}

describe("PrivateTournamentDialog", () => {
  beforeEach(() => {
    push.mockClear();
    apiRequestMock.mockReset();
  });

  it("opens the tournament when the code is found", async () => {
    apiRequestMock.mockResolvedValue({ id: "t-1" } as never);

    await submit("ABC123");

    expect(apiRequestMock).toHaveBeenCalledWith(
      "/tournaments/code/ABC123",
      expect.anything(),
    );
    expect(push).toHaveBeenCalledWith("/tournaments/t-1");
  });

  it.each([
    {
      name: "an API error message",
      rejection: new Error("Code not found"),
      text: "Code not found",
    },
    {
      name: "a non-Error rejection",
      rejection: "boom",
      text: "Tournament not found",
    },
  ])(
    "shows the error and marks the field invalid on $name",
    async ({ rejection, text }) => {
      apiRequestMock.mockRejectedValue(rejection);

      await submit("ZZZ999");

      expect(screen.getByText(text)).toBeInTheDocument();
      expect(
        screen.getByRole("textbox", { name: "Tournament code" }),
      ).toHaveAttribute("aria-invalid", "true");
      expect(push).not.toHaveBeenCalled();
    },
  );

  describe("Autofill", () => {
    function renderDialog(signedIn: boolean) {
      render(
        <PrivateTournamentDialog
          open
          onOpenChange={jest.fn()}
          returnFocusTo={{ current: null }}
          signedIn={signedIn}
        />,
      );
    }

    it("fills the newest demo tournament code", async () => {
      listMock.mockResolvedValue({
        data: [{ code: "DEMO42" }],
        total: 1,
        limit: 1,
        offset: 0,
      } as never);
      renderDialog(true);

      await act(async () => {
        fireEvent.click(screen.getByRole("button", { name: "Autofill" }));
      });

      expect(
        screen.getByRole("textbox", { name: "Tournament code" }),
      ).toHaveValue("DEMO42");
    });

    it("shows an inline error when there are no demo tournaments", async () => {
      listMock.mockResolvedValue({
        data: [],
        total: 0,
        limit: 1,
        offset: 0,
      } as never);
      renderDialog(true);

      await act(async () => {
        fireEvent.click(screen.getByRole("button", { name: "Autofill" }));
      });

      expect(screen.getByText("No demo tournaments yet.")).toBeInTheDocument();
    });

    it("is hidden when signed out", () => {
      renderDialog(false);

      expect(
        screen.queryByRole("button", { name: "Autofill" }),
      ).not.toBeInTheDocument();
    });
  });
});
