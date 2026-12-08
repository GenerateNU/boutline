import { parseCompetitorImport } from "@/lib/competitor-import/parse-competitor-import";

import { DEMO_COMPETITORS_CSV } from "@/features/demo/lib/demo-competitors-csv";
import { DEMO_EVENT_NAME } from "@/features/demo/lib/demo-tournament-draft";

// jsdom's Blob lacks text(), which every browser has.
Blob.prototype.text ??= function (this: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsText(this);
  });
};

describe("DEMO_COMPETITORS_CSV", () => {
  it("parses into 24 valid rows for the demo event with no unknown columns", async () => {
    const file = new File([DEMO_COMPETITORS_CSV], "demo.csv", { type: "text/csv" });

    const { rows, unknownColumns } = await parseCompetitorImport(file);

    expect(unknownColumns).toEqual([]);
    expect(rows).toHaveLength(24);
    expect(rows.every((row) => row.status === "valid")).toBe(true);
    expect(rows.every((row) => row.competitor.event === DEMO_EVENT_NAME)).toBe(true);
  });
});
