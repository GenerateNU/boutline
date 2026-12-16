import { useTournamentDraft } from "@/features/tournament/hooks/use-tournament-draft";
import { withDemoDraft } from "@/lib/demo/demo-tournament-draft";

// Fills the creation form's draft with the demo tournament and opens the form.
export function usePrefillCreationForm(onNavigate: (href: string) => void) {
  const { updateDraft } = useTournamentDraft();

  function prefill() {
    updateDraft((current) => withDemoDraft(current));
    onNavigate("/admin/tournaments/new");
  }

  return prefill;
}
