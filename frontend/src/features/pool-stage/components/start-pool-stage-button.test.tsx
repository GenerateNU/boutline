import { fireEvent, render, screen } from "@testing-library/react";

import { Toaster } from "@/components/primitives/toast";
import { apiRequest } from "@/services/api-request";

import { StartPoolStageButton } from "./start-pool-stage-button";

const refresh = jest.fn();

jest.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
jest.mock("../../../services/api-request", () => ({ apiRequest: jest.fn() }));

const apiRequestMock = jest.mocked(apiRequest);

describe("StartPoolStageButton", () => {
  beforeEach(() => {
    refresh.mockClear();
    apiRequestMock.mockReset();
  });

  const cases = [
    { name: "confirms and refreshes on success", result: () => Promise.resolve({}), message: "Pool stage started", refreshes: 1 },
    {
      name: "shows the error and stays put on failure",
      result: () => Promise.reject(new Error("a pool stage needs at least one pool before it can start")),
      message: "a pool stage needs at least one pool before it can start",
      refreshes: 0,
    },
  ];

  it.each(cases)("$name", async ({ result, message, refreshes }) => {
    apiRequestMock.mockImplementation(result);
    render(
      <Toaster>
        <StartPoolStageButton poolStageId="ps 1" />
      </Toaster>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Start pool stage" }));

    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(apiRequestMock).toHaveBeenCalledWith("/pool-stages/ps%201/start", { method: "POST" });
    expect(refresh).toHaveBeenCalledTimes(refreshes);
  });
});
