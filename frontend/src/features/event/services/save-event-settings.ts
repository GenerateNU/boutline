import { updateEvent } from "@/features/event/services/update-event";
import { apiRequest } from "@/services/api-request";

import { type EventSettingsSource, type EventSettingsValues, poolSizeOf, updateFrom } from "@/features/event/lib/event-settings-values";

// The pool size lives on the event's pool stage, which an event only gets on first use, so picking
// a size before then creates the stage at that size.
export async function saveEventSettings(values: EventSettingsValues, { event, poolStage }: EventSettingsSource) {
  await updateEvent(event.id, updateFrom(values, event));
  if (values.maxPerPool === poolSizeOf(poolStage)) {
    return;
  }
  if (poolStage) {
    await apiRequest(`/pool-stages/${encodeURIComponent(poolStage.id)}`, {
      method: "PATCH",
      body: JSON.stringify({ max_competitor_per_pool: values.maxPerPool }),
    });
  } else {
    await apiRequest("/pool-stages", {
      method: "POST",
      body: JSON.stringify({ event_id: event.id, max_competitor_per_pool: values.maxPerPool }),
    });
  }
}
