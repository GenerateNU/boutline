import { fencerProfileBody } from "@/features/competitor/lib/fencer-profile-body";
import { normalizeGender } from "@/features/competitor/lib/normalize-gender";
import { parseCompetitorImport } from "@/lib/competitor-import/parse-competitor-import";
import { createCompetitor } from "@/features/competitor/services/createCompetitor";
import { ApiError } from "@/services/api-request";
import { errorMessage } from "@/utils/error-message";

interface ImportResult {
  added: number;
  skipped: number;
  rejected: string[];
}

// The API's validation errors are about one row (e.g. a malformed member number), so they skip
// that row instead of stopping the import.
const SKIPPED_ROW_STATUSES = new Set([400, 409, 422]);

// Adds every valid row of a registration CSV to the event, one request each. Invalid rows,
// rows missing what the API requires but the CSV doesn't, fencers already in the event
// (a 409, so re-uploading after a failure picks up where it stopped) and rows the API rejects
// are skipped; `rejected` names each rejected row with the API's reason.
// Any other failed request stops the import and says how many got in.
export async function importFencers(file: File, eventId: string): Promise<ImportResult> {
  const { rows } = await parseCompetitorImport(file);
  const valid = rows
    .filter(({ status }) => status === "valid")
    .map(({ competitor }) => ({ ...competitor, gender: normalizeGender(competitor.gender) }))
    .filter(
      (competitor) =>
        competitor.firstName.trim() &&
        competitor.lastName.trim() &&
        competitor.gender &&
        competitor.birthdate &&
        competitor.division.trim(),
    );
  let added = 0;
  const rejected: string[] = [];

  for (const competitor of valid) {
    try {
      await createCompetitor({
        eventId,
        ...fencerProfileBody(competitor),
        gender: competitor.gender,
        birthdate: competitor.birthdate,
        division: competitor.division.trim(),
        rating: competitor.rating || "U",
        ratingYear: competitor.ratingYear === undefined ? undefined : competitor.ratingYear % 100,
        memberNumber: competitor.memberNumber.trim(),
      });
      added++;
    } catch (err) {
      if (err instanceof ApiError && SKIPPED_ROW_STATUSES.has(err.status)) {
        if (err.status !== 409) {
          rejected.push(`${competitor.firstName.trim()} ${competitor.lastName.trim()}: ${err.message}`);
        }
        continue;
      }
      throw new Error(`Added ${added} of ${valid.length} fencers, then: ${errorMessage(err)}`);
    }
  }

  return { added, skipped: rows.length - added, rejected };
}
