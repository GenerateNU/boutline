import type { TournamentEvent } from "@/features/event/types/event";
import { apiRequest } from "@/services/api-request";
import type { PoolStage } from "@/features/pool-stage/types/pool-stage";

import { valuesFrom } from "../_lib/event-settings-values";
import { saveEventSettings } from "@/app/admin/tournaments/(dashboard)/[tournamentId]/events/[eventId]/settings/_services/save-event-settings";

jest.mock("../../../../../../../../../services/api-request", () => ({ apiRequest: jest.fn() }));

const apiRequestMock = jest.mocked(apiRequest);

const EVENT = { id: "e1", weapon: "foil", gender: "other", rating_limit: "open", start_time: null } as TournamentEvent;
const POOL_STAGE = { id: "s1", max_competitor_per_pool: 10, status: "upcoming" } as PoolStage;
const EVENT_PATCH = ["/events/e1", { method: "PATCH", body: JSON.stringify({ weapon: "foil", gender: "other", rating_limit: "open" }) }];

describe("saveEventSettings", () => {
  beforeEach(() => {
    apiRequestMock.mockReset();
    apiRequestMock.mockResolvedValue({});
  });

  it.each([
    {
      name: "creates the pool stage at the picked size when the event has none",
      poolStage: null,
      maxPerPool: 7,
      calls: [
        EVENT_PATCH,
        ["/pool-stages", { method: "POST", body: JSON.stringify({ event_id: "e1", max_competitor_per_pool: 7 }) }],
      ],
    },
    {
      name: "updates the existing pool stage to the picked size",
      poolStage: POOL_STAGE,
      maxPerPool: 6,
      calls: [
        EVENT_PATCH,
        ["/pool-stages/s1", { method: "PATCH", body: JSON.stringify({ max_competitor_per_pool: 6 }) }],
      ],
    },
    { name: "leaves the pool stage alone when the size is unchanged", poolStage: POOL_STAGE, maxPerPool: 10, calls: [EVENT_PATCH] },
    { name: "doesn't create a pool stage for the default size", poolStage: null, maxPerPool: 10, calls: [EVENT_PATCH] },
  ])("$name", async ({ poolStage, maxPerPool, calls }) => {
    const source = { event: EVENT, poolStage };

    await saveEventSettings({ ...valuesFrom(source), maxPerPool }, source);

    expect(apiRequestMock.mock.calls).toEqual(calls);
  });
});
