import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";

import { Toaster } from "@/components/primitives/toast";
import { ApiError, apiRequest } from "@/services/api-request";
import { REQUEST_TIMEOUT_MESSAGE, RequestTimeoutError } from "@/services/request-timeout-error";

import type { EventPools } from "@/services/referee/get-tournament-pools";
import { AddRefereeDialog } from "./add-referee-dialog";

const refresh = jest.fn();
const onOpenChange = jest.fn();

jest.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
jest.mock("../../../../../../../services/api-request", () => ({
  ...jest.requireActual("../../../../../../../services/api-request"),
  apiRequest: jest.fn(),
}));
jest.mock("../../../../../../../lib/demo/demo-tools-enabled", () => ({ DEMO_TOOLS_ENABLED: true }));

const apiRequestMock = jest.mocked(apiRequest);

const USERS = {
  data: [
    {
      id: "u-1",
      email: "ana@example.com",
      firstName: "Ana",
      lastName: "Diaz",
      createdAt: "",
      updatedAt: "",
    },
  ],
  total: 1,
  limit: 10,
  offset: 0,
};

// p-1 has started, so only p-2 and p-3 can take a referee, and only p-2's upcoming bout; p-3 has one.
const EVENTS: EventPools[] = [
  {
    id: "e-1",
    name: "Mixed Épée",
    pools: [
      { id: "p-1", label: "Pool 1", open: false, referee: null, bouts: [] },
      {
        id: "p-2",
        label: "Pool 2",
        open: true,
        referee: null,
        bouts: [
          { id: "b-1", label: "Bout 3", upcoming: false, referee: null },
          { id: "b-2", label: "Bout 4", upcoming: true, referee: null },
        ],
      },
      { id: "p-3", label: "Pool 3", open: true, referee: { id: "y-1", name: "Yan Wang" }, bouts: [] },
      { id: "p-4", label: "Pool 4", open: true, referee: { id: "u-1", name: "Ana Diaz" }, bouts: [] },
    ],
  },
];

const DUPLICATE = new ApiError("This user is already a referee in this tournament", 409);

async function pickUser() {
  fireEvent.change(screen.getByRole("searchbox", { name: "Name" }), {
    target: { value: "ana" },
  });
  fireEvent.click(await screen.findByText("Ana Diaz · ana@example.com"));
}

// Opening a Radix Select inside the modal is very slow in jsdom, so this picks
// through the native <select> Radix keeps in sync for forms (event, pool, bout
// in order). SelectField's own tests cover opening the list.
async function choose(index: number, value: string) {
  // Radix remounts the native select when its options change, so query it afresh.
  const option = await waitFor(() => {
    const found = document.querySelectorAll("select")[index]?.querySelector(`option[value="${value}"]`);
    expect(found).toBeTruthy();
    return found!;
  });
  fireEvent.change(option.parentElement!, { target: { value } });
}

async function submit() {
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "Add Referee" }));
  });
}

function mockApi(staffError?: Error) {
  apiRequestMock.mockImplementation(async (path) => {
    if (path.startsWith("/users")) {
      return USERS;
    }
    if (path.endsWith("/users") && staffError) {
      throw staffError;
    }
    return undefined;
  });
}

function renderDialog(events = EVENTS) {
  render(
    <Toaster>
      <AddRefereeDialog
        tournamentId="t-1"
        events={events}
        open
        onOpenChange={onOpenChange}
        returnFocusTo={{ current: null }}
      />
    </Toaster>,
  );
}

describe("AddRefereeDialog", () => {
  beforeEach(() => {
    refresh.mockClear();
    onOpenChange.mockClear();
    apiRequestMock.mockReset();
  });

  it("Autofill picks the demo referee", async () => {
    apiRequestMock.mockResolvedValue({
      data: [{ ...USERS.data[0], id: "u-9", email: "jordan.lee@boutline.dev", firstName: "Jordan", lastName: "Lee" }],
    });
    renderDialog();

    fireEvent.click(screen.getByRole("button", { name: "Autofill" }));

    expect(await screen.findByText("Jordan Lee · jordan.lee@boutline.dev")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add Referee" })).toHaveProperty("disabled", false);
  });

  it("Autofill says so when the demo referee account is missing", async () => {
    apiRequestMock.mockResolvedValue({ data: [] });
    renderDialog();

    fireEvent.click(screen.getByRole("button", { name: "Autofill" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Demo referee account not found.");
  });

  it("keeps Add Referee disabled until a user is picked", async () => {
    mockApi();
    renderDialog();
    const add = screen.getByRole("button", { name: "Add Referee" });
    expect(add).toBeDisabled();

    await pickUser();

    expect(add).toBeEnabled();
  });

  it("adds the picked user without a pool", async () => {
    mockApi();
    renderDialog();
    await pickUser();

    await submit();

    expect(await screen.findByText("Added Ana Diaz as a referee")).toBeInTheDocument();
    expect(apiRequestMock).toHaveBeenLastCalledWith(
      "/tournaments/t-1/users",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ user_id: "u-1", role: "referee" }),
      }),
    );
    expect(refresh).toHaveBeenCalled();
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it.each([
    {
      name: "a pool",
      picks: [[0, "e-1"], [1, "p-2"]] as const,
      patch: "/pools/p-2",
      toast: "Added Ana Diaz as the referee for Mixed Épée · Pool 2",
    },
    {
      name: "a bout",
      picks: [[0, "e-1"], [1, "p-2"], [2, "b-2"]] as const,
      patch: "/bouts/b-2",
      toast: "Added Ana Diaz as the referee for Mixed Épée · Pool 2 · Bout 4",
    },
  ])("sends the right requests for $name", async ({ picks, patch, toast }) => {
    mockApi();
    renderDialog();
    await pickUser();
    for (const [index, value] of picks) {
      await choose(index, value);
    }

    await submit();

    expect(await screen.findByText(toast)).toBeInTheDocument();
    const calls = apiRequestMock.mock.calls.filter(([path]) => !path.startsWith("/users"));
    expect(calls.map(([path, init]) => [path, init?.method])).toEqual([
      ["/tournaments/t-1/users", "POST"],
      [patch, "PATCH"],
    ]);
    expect(calls[0][1]?.body).toBe(JSON.stringify({ user_id: "u-1", role: "referee" }));
    expect(calls[1][1]?.body).toBe(JSON.stringify({ referee_id: "u-1" }));
    expect(refresh).toHaveBeenCalled();
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("flags the Pool field and sends nothing when an event has no pool", async () => {
    mockApi();
    renderDialog();
    await pickUser();
    await choose(0, "e-1");

    await submit();

    expect(screen.getByRole("combobox", { name: "Pool Number" })).toHaveAttribute("aria-invalid", "true");
    expect(apiRequestMock.mock.calls.filter(([path]) => !path.startsWith("/users"))).toEqual([]);
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it.each([
    { name: "the user is already on the staff and a pool is chosen", picks: true, error: DUPLICATE },
    { name: "the request fails", picks: false, error: new ApiError("Request failed with status 500", 500) },
  ])("shows the staff error and assigns nothing when $name", async ({ picks, error }) => {
    mockApi(error);
    renderDialog();
    await pickUser();
    if (picks) {
      await choose(0, "e-1");
      await choose(1, "p-2");
    }

    await submit();

    expect(await screen.findByRole("alert")).toHaveTextContent(error.message);
    expect(apiRequestMock.mock.calls.filter(([, init]) => init?.method === "PATCH")).toEqual([]);
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("retries only the assign after the add went through", async () => {
    let assignFails = true;
    apiRequestMock.mockImplementation(async (path) => {
      if (path.startsWith("/users")) {
        return USERS;
      }
      if (path === "/pools/p-2" && assignFails) {
        assignFails = false;
        throw new ApiError("Request failed with status 500", 500);
      }
      return undefined;
    });
    renderDialog();
    await pickUser();
    await choose(0, "e-1");
    await choose(1, "p-2");

    await submit();
    expect(await screen.findByRole("alert")).toHaveTextContent("Request failed with status 500");
    expect(refresh).toHaveBeenCalled();
    await submit();

    expect(await screen.findByText("Added Ana Diaz as the referee for Mixed Épée · Pool 2")).toBeInTheDocument();
    const writes = apiRequestMock.mock.calls.filter(([path]) => !path.startsWith("/users?"));
    expect(writes.map(([path, init]) => [path, init?.method])).toEqual([
      ["/tournaments/t-1/users", "POST"],
      ["/pools/p-2", "PATCH"],
      ["/pools/p-2", "PATCH"],
    ]);
  });

  it("adds without a warning when the pool is already theirs", async () => {
    mockApi();
    renderDialog();
    await pickUser();
    await choose(0, "e-1");
    await choose(1, "p-4");

    await submit();

    expect(await screen.findByText("Added Ana Diaz as the referee for Mixed Épée · Pool 4")).toBeInTheDocument();
    expect(screen.queryByText(/already referees/)).not.toBeInTheDocument();
  });

  it("warns before replacing the pool's referee, then replaces them", async () => {
    mockApi();
    renderDialog();
    await pickUser();
    await choose(0, "e-1");
    await choose(1, "p-3");

    await submit();

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Yan Wang already referees this. Press Add Referee again to replace them with Ana Diaz.",
    );
    expect(apiRequestMock.mock.calls.filter(([path]) => !path.startsWith("/users"))).toEqual([]);

    await submit();

    expect(await screen.findByText("Added Ana Diaz as the referee for Mixed Épée · Pool 3")).toBeInTheDocument();
  });

  it("offers only open pools and upcoming bouts", async () => {
    mockApi();
    renderDialog();
    await choose(0, "e-1");
    await choose(1, "p-2");

    await waitFor(() => expect(document.querySelector('select option[value="b-2"]')).not.toBeNull());
    expect(document.querySelector('select option[value="p-1"]')).toBeNull();
    expect(document.querySelector('select option[value="b-1"]')).toBeNull();
  });

  it("can't be closed while the save is in flight", async () => {
    mockApi();
    renderDialog();
    await pickUser();
    let finishSave!: () => void;
    apiRequestMock.mockReturnValue(new Promise((resolve) => (finishSave = () => resolve({}))));

    await submit();
    fireEvent.keyDown(document.activeElement!, { key: "Escape" });
    fireEvent.pointerDown(document.querySelector(".fixed.inset-0")!);

    expect(onOpenChange).not.toHaveBeenCalled();
    await act(async () => finishSave());
  });

  it("offers Retry after the save times out", async () => {
    mockApi(new RequestTimeoutError());
    renderDialog();
    await pickUser();

    await submit();
    expect(await screen.findByRole("alert")).toHaveTextContent(REQUEST_TIMEOUT_MESSAGE);
    mockApi();
    await act(async () => {
      await waitFor(() => expect(screen.getByRole("button", { name: "Retry" })).toBeEnabled());
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    });

    expect(await screen.findByText("Added Ana Diaz as a referee")).toBeInTheDocument();
  });
});
