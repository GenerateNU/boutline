import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";

import { Toaster } from "@/components/primitives/toast";
import { ApiError, apiRequest } from "@/services/api-request";
import { REQUEST_TIMEOUT_MESSAGE, RequestTimeoutError } from "@/services/request-timeout-error";

import type { EventPools } from "../_services/get-tournament-pools";
import { AssignRefereeModal } from "./assign-referee-modal";
import type { AssignmentTarget } from "./assignment-selects";

const refresh = jest.fn();
const onOpenChange = jest.fn();

jest.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
jest.mock("../../../../../../../services/api-request", () => ({
  ...jest.requireActual("../../../../../../../services/api-request"),
  apiRequest: jest.fn(),
}));

const apiRequestMock = jest.mocked(apiRequest);

const YAN = { id: "y-1", name: "Yan Wang" };

const EVENTS: EventPools[] = [
  {
    id: "e-1",
    name: "Y14 Foil",
    pools: [
      {
        id: "p-1",
        label: "Pool 1",
        open: true,
        referee: null,
        bouts: [
          { id: "b-4", label: "Bout 4", upcoming: true, referee: null },
          { id: "b-5", label: "Bout 5", upcoming: true, referee: null },
        ],
      },
      {
        id: "p-2",
        label: "Pool 2",
        open: true,
        referee: YAN,
        bouts: [{ id: "b-6", label: "Bout 1", upcoming: true, referee: YAN }],
      },
      {
        id: "p-4",
        label: "Pool 4",
        open: true,
        referee: null,
        bouts: [{ id: "b-7", label: "Bout 1", upcoming: true, referee: { id: "j-1", name: "Jordan Lee" } }],
      },
      { id: "p-3", label: "Pool 3", open: true, referee: { id: "r-1", name: "Ana Diaz" }, bouts: [] },
    ],
  },
];

const EMPTY: AssignmentTarget = { eventId: "", poolId: "", boutId: "" };

beforeAll(() => {
  // jsdom lacks these; Radix calls them when opening and picking items.
  Element.prototype.scrollIntoView = jest.fn();
  Element.prototype.hasPointerCapture = jest.fn();
  Element.prototype.releasePointerCapture = jest.fn();
});

function renderModal(initial = EMPTY, previous: Pick<AssignmentTarget, "poolId" | "boutId"> | null = null) {
  render(
    <Toaster>
      <AssignRefereeModal
        refereeId="r-1"
        refereeName="Ana Diaz"
        events={EVENTS}
        initial={initial}
        previous={previous}
        open
        onOpenChange={onOpenChange}
        returnFocusTo={{ current: null }}
      />
    </Toaster>,
  );
}

function submit() {
  return act(async () => {
    fireEvent.click(screen.getByRole("button", { name: /Confirm edits|Retry/ }));
  });
}

describe("AssignRefereeModal", () => {
  beforeEach(() => {
    refresh.mockClear();
    onOpenChange.mockClear();
    apiRequestMock.mockReset();
    apiRequestMock.mockResolvedValue(undefined);
  });

  it("seeds the selects from the initial target", () => {
    renderModal({ eventId: "e-1", poolId: "p-1", boutId: "b-4" });

    expect(screen.getByRole("combobox", { name: "Event" })).toHaveTextContent("Y14 Foil");
    expect(screen.getByRole("combobox", { name: "Pool" })).toHaveTextContent("Pool 1");
    expect(screen.getByRole("combobox", { name: "Bout" })).toHaveTextContent("Bout 4");
  });

  it.each([
    {
      name: "a bout",
      initial: { eventId: "e-1", poolId: "p-1", boutId: "b-4" },
      path: "/bouts/b-4",
      toast: "Assigned Ana Diaz to Pool 1 · Bout 4",
    },
    {
      name: "only a pool",
      initial: { eventId: "e-1", poolId: "p-1", boutId: "" },
      path: "/pools/p-1",
      toast: "Assigned Ana Diaz to Pool 1",
    },
  ])("assigns the referee to $name", async ({ initial, path, toast }) => {
    renderModal(initial);

    await submit();

    expect(await screen.findByText(toast)).toBeInTheDocument();
    expect(apiRequestMock).toHaveBeenCalledWith(
      path,
      expect.objectContaining({ method: "PATCH", body: JSON.stringify({ referee_id: "r-1" }) }),
    );
    expect(refresh).toHaveBeenCalled();
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it.each([
    {
      name: "clears the old bout before assigning the new one",
      previous: { poolId: "p-1", boutId: "b-4" },
      calls: [
        ["/bouts/b-4", ""],
        ["/bouts/b-5", "r-1"],
      ],
    },
    {
      name: "clears the old pool before assigning a bout of it",
      previous: { poolId: "p-1", boutId: "" },
      calls: [
        ["/pools/p-1", ""],
        ["/bouts/b-5", "r-1"],
      ],
    },
    { name: "sends only the assign when the target is unchanged", previous: { poolId: "p-1", boutId: "b-5" }, calls: [["/bouts/b-5", "r-1"]] },
  ])("Reassign $name", async ({ previous, calls }) => {
    renderModal({ eventId: "e-1", poolId: "p-1", boutId: "b-5" }, previous);

    await submit();

    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
    expect(apiRequestMock.mock.calls.map(([path, init]) => [path, JSON.parse(String(init?.body)).referee_id])).toEqual(calls);
  });

  it.each([
    { name: "a pool", initial: { eventId: "e-1", poolId: "p-2", boutId: "" }, holder: "Yan Wang", path: "/pools/p-2" },
    { name: "a bout", initial: { eventId: "e-1", poolId: "p-2", boutId: "b-6" }, holder: "Yan Wang", path: "/bouts/b-6" },
  ])("warns before replacing the referee of $name", async ({ initial, holder, path }) => {
    renderModal(initial);

    await submit();

    expect(screen.getByRole("alert")).toHaveTextContent(
      `${holder} already referees this. Press Confirm edits again to replace them with Ana Diaz.`,
    );
    expect(apiRequestMock).not.toHaveBeenCalled();

    await submit();

    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
    expect(apiRequestMock).toHaveBeenCalledWith(path, expect.objectContaining({ method: "PATCH" }));
  });

  it.each([
    { name: "the referee already holds the pool", poolId: "p-3" },
    { name: "only a bout of the pool has someone else, who keeps it", poolId: "p-4" },
  ])("assigns without a warning when $name", async ({ poolId }) => {
    renderModal({ eventId: "e-1", poolId, boutId: "" });

    await submit();

    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
    expect(screen.queryByText(/already referees/)).not.toBeInTheDocument();
  });

  it("puts the referee back when the move's assign fails", async () => {
    apiRequestMock.mockImplementation(async (path, init) => {
      if (path === "/bouts/b-5" && JSON.parse(String(init?.body)).referee_id === "r-1") {
        throw new ApiError("Bout already started", 409);
      }
      return undefined;
    });
    renderModal({ eventId: "e-1", poolId: "p-1", boutId: "b-5" }, { poolId: "p-1", boutId: "b-4" });

    await submit();

    expect(await screen.findByRole("alert")).toHaveTextContent("Bout already started");
    expect(apiRequestMock.mock.calls.map(([path, init]) => [path, JSON.parse(String(init?.body)).referee_id])).toEqual([
      ["/bouts/b-4", ""],
      ["/bouts/b-5", "r-1"],
      ["/bouts/b-4", "r-1"],
    ]);
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it.each([
    { name: "nothing is picked", initial: EMPTY },
    { name: "only an event is picked", initial: { ...EMPTY, eventId: "e-1" } },
  ])("marks Pool invalid and sends nothing when $name", async ({ initial }) => {
    renderModal(initial);

    await submit();

    expect(screen.getByRole("combobox", { name: "Pool" })).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByRole("alert")).toHaveTextContent("Pick an event and a pool.");
    expect(apiRequestMock).not.toHaveBeenCalled();
  });

  it("shows the error when the request fails", async () => {
    apiRequestMock.mockRejectedValue(new ApiError("Pool already started", 409));
    renderModal({ eventId: "e-1", poolId: "p-1", boutId: "" });

    await submit();

    expect(await screen.findByRole("alert")).toHaveTextContent("Pool already started");
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("offers Retry after the request times out", async () => {
    apiRequestMock.mockRejectedValueOnce(new RequestTimeoutError());
    renderModal({ eventId: "e-1", poolId: "p-1", boutId: "" });

    await submit();
    expect(await screen.findByRole("alert")).toHaveTextContent(REQUEST_TIMEOUT_MESSAGE);
    await waitFor(() => expect(screen.getByRole("button", { name: "Retry" })).toBeEnabled());
    await submit();

    expect(await screen.findByText("Assigned Ana Diaz to Pool 1")).toBeInTheDocument();
  });

  it("closes on Cancel without sending anything", () => {
    renderModal({ eventId: "e-1", poolId: "p-1", boutId: "" });

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(apiRequestMock).not.toHaveBeenCalled();
  });

  it("can't be closed while the request is in flight", async () => {
    let finish!: () => void;
    apiRequestMock.mockReturnValue(new Promise((resolve) => (finish = () => resolve({}))));
    renderModal({ eventId: "e-1", poolId: "p-1", boutId: "" });

    await submit();
    fireEvent.keyDown(document.activeElement!, { key: "Escape" });

    expect(onOpenChange).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Confirm edits" })).toBeDisabled();
    await act(async () => finish());
  });
});
