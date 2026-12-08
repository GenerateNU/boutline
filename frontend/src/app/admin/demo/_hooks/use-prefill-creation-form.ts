import { useRouter } from "next/navigation";

import { useTournamentDraft } from "../../tournaments/new/_hooks/use-tournament-draft";
import { DEMO_LOCATION, demoEventFields, demoTournamentFields } from "../_utils/demo-tournament-draft";

// Replaces the creation form's draft with the demo tournament and opens the form.
export function usePrefillCreationForm() {
  const router = useRouter();
  const { clear, setField, setLocation, addEvent, updateEvent } = useTournamentDraft();

  function prefill() {
    clear();
    for (const [field, value] of Object.entries(demoTournamentFields())) {
      setField(field as Parameters<typeof setField>[0], value);
    }
    setLocation(DEMO_LOCATION);
    updateEvent(addEvent(), demoEventFields());
    router.push("/admin/tournaments/new");
  }

  return prefill;
}
