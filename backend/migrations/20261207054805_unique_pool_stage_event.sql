-- Delete each event's extra pool stages that hold no pools, keeping one with pools, else the oldest
DELETE FROM "pool_stages" s
USING (
  SELECT ps.id, row_number() OVER (
    PARTITION BY ps.event_id
    ORDER BY EXISTS (SELECT 1 FROM "pools" p WHERE p.pool_stage_id = ps.id) DESC, ps.created_at, ps.id
  ) AS rank
  FROM "pool_stages" ps
) ranked
WHERE s.id = ranked.id AND ranked.rank > 1
  AND NOT EXISTS (SELECT 1 FROM "pools" p WHERE p.pool_stage_id = s.id);
-- Drop index "idx_pool_stages_event_id" from table: "pool_stages"
DROP INDEX "idx_pool_stages_event_id";
-- Create index "idx_pool_stages_event_id" to table: "pool_stages"
CREATE UNIQUE INDEX "idx_pool_stages_event_id" ON "pool_stages" ("event_id");
