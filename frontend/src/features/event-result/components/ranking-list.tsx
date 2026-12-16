import type { EventResult } from "../types/event-result";
import { RankingRow } from "./ranking-row";

function RankingList({ results }: { results: EventResult[] }) {
  return (
    <ul className="@container flex flex-col gap-3">
      {results.map((result) => (
        <li key={result.competitor_id}>
          <RankingRow result={result} />
        </li>
      ))}
    </ul>
  );
}

export { RankingList };
