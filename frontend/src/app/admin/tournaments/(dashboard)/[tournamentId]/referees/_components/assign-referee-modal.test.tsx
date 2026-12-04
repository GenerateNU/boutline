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
        tournamentId="t-1"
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

// The body of each request, all of which must be the one move endpoint.
function sentBodies() {
  return apiRequestMock.mock.calls.map(([path, init]) => {
    expect(path).toBe("/tournaments/t-1/users/r-1/assignment");
    expect(init?.method).toBe("PUT");
    return JSON.parse(String(init?.body));
  });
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
      to: { pool_id: "p-1", bout_id: "b-4" },
      toast: "Assigned Ana Diaz to Pool 1 · Bout 4",
    },
    {
      name: "only a pool",
      initial: { eventId: "e-1", poolId: "p-1", boutId: "" },
      to: { pool_id: "p-1" },
      toast: "Assigned Ana Diaz to Pool 1",
    },
  ])("assigns the referee to $name", async ({ initial, to, toast }) => {
    renderModal(initial);

    await submit();

    expect(await screen.findByText(toast)).toBeInTheDocument();
    expect(sentBodies()).toEqual([{ to }]);
    expect(refresh).toHaveBeenCalled();
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it.each([
    { name: "moves off the old bout", previous: { poolId: "p-1", boutId: "b-4" }, from: { pool_id: "p-1", bout_id: "b-4" } },
    { name: "moves off the old pool", previous: { poolId: "p-1", boutId: "" }, from: { pool_id: "p-1" } },
    { name: "moves off a tableau bout", previous: { poolId: "", boutId: "de-1" }, from: { bout_id: "de-1" } },
    { name: "only assigns when the target is unchanged", previous: { poolId: "p-1", boutId: "b-5" }, from: undefined },
  ])("Reassign $name in one request", async ({ previous, from }) => {
    renderModal({ eventId: "e-1", poolId: "p-1", boutId: "b-5" }, previous);

    await submit();

    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
    expect(sentBodies()).toEqual([{ from, to: { pool_id: "p-1", bout_id: "b-5" } }]);
  });

  it.each([
    { name: "a pool", initial: { eventId: "e-1", poolId: "p-2", boutId: "" }, holder: "Yan Wang", to: { pool_id: "p-2" } },
    {
      name: "a bout",
      initial: { eventId: "e-1", poolId: "p-2", boutId: "b-6" },
      holder: "Yan Wang",
      to: { pool_id: "p-2", bout_id: "b-6" },
    },
  ])("warns before replacing the referee of $name", async ({ initial, holder, to }) => {
    renderModal(initial);

    await submit();

    expect(screen.getByRole("alert")).toHaveTextContent(
      `${holder} already referees this. Press Confirm edits again to replace them with Ana Diaz.`,
    );
    expect(apiRequestMock).not.toHaveBeenCalled();

    await submit();

    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
    expect(sentBodies()).toEqual([{ to }]);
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
