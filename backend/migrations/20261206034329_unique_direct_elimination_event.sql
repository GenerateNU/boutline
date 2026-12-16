-- Delete each event's extra rounds that hold no entries or bouts, keeping a referenced one, else the oldest
DELETE FROM "direct_eliminations" d
USING (
  SELECT de.id, row_number() OVER (
    PARTITION BY de.event_id
    ORDER BY (EXISTS (SELECT 1 FROM "direct_elimination_entries" e WHERE e.direct_elimination_id = de.id)
      OR EXISTS (SELECT 1 FROM "bouts" b WHERE b.direct_elimination_id = de.id)) DESC, de.created_at, de.id
  ) AS rank
  FROM "direct_eliminations" de
) ranked
WHERE d.id = ranked.id AND ranked.rank > 1
  AND NOT EXISTS (SELECT 1 FROM "direct_elimination_entries" e WHERE e.direct_elimination_id = d.id)
  AND NOT EXISTS (SELECT 1 FROM "bouts" b WHERE b.direct_elimination_id = d.id);
-- Drop index "idx_direct_eliminations_event_id" from table: "direct_eliminations"
DROP INDEX "idx_direct_eliminations_event_id";
-- Create index "idx_direct_eliminations_event_id" to table: "direct_eliminations"
CREATE UNIQUE INDEX "idx_direct_eliminations_event_id" ON "direct_eliminations" ("event_id");
