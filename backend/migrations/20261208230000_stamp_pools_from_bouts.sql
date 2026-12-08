-- Pools never completed when their last bout ended, so a fully fenced pool stayed open
-- and its stage couldn't end. This sets each such pool's missing end to its last bout's end.
UPDATE "pools" p SET "completed_at" = b.last_end, "updated_at" = now()
FROM (SELECT "pool_id", max("completed_at") AS last_end,
        count(*) FILTER (WHERE "status" <> 'ended') AS open
      FROM "bouts" WHERE "pool_id" IS NOT NULL GROUP BY "pool_id") b
WHERE p."id" = b."pool_id" AND p."completed_at" IS NULL AND b.open = 0 AND b.last_end IS NOT NULL;
