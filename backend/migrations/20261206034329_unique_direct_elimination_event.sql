-- Drop index "idx_direct_eliminations_event_id" from table: "direct_eliminations"
DROP INDEX "idx_direct_eliminations_event_id";
-- Create index "idx_direct_eliminations_event_id" to table: "direct_eliminations"
CREATE UNIQUE INDEX "idx_direct_eliminations_event_id" ON "direct_eliminations" ("event_id");
