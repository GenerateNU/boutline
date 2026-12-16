import { DemoFencerRegistration } from "@/features/demo/services/register-demo-fencers";

export function demoRegistrationMessage({ registered, failed, checkedIn, checkInFailed }: DemoFencerRegistration): string {
  const added = `Added ${registered} demo fencers`;
  const missed = failed > 0 ? `; ${failed} couldn't be added, so import the demo CSV in Add Fencers` : "";
  if (checkInFailed) {
    return `${added}${missed}. Check-in failed, so check them in from the dashboard.`;
  }
  return `${added}, ${checkedIn} checked in${missed}.`;
}
