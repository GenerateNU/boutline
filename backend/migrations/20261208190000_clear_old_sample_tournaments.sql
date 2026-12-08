-- Older seeds left stale sample tournaments (e.g. the pagination fixtures) that
-- the seed's ON CONFLICT DO NOTHING can't replace. This deletes every seed-owned
-- tournament, ids starting b0000000-0000-4000-8000-, so the next seed loads fresh.
-- Children that block deletes go first; the tournament delete cascades the rest.

-- Touches on sample tournaments' bouts
DELETE FROM "scorings"
WHERE "bout_id" IN (SELECT "id" FROM "bouts" WHERE "tournament_id"::text LIKE 'b0000000-0000-4000-8000-%');

-- Tableau entries of sample fencers, or on seed-id tableaus
DELETE FROM "direct_elimination_entries"
WHERE "competitor_id" IN (SELECT "id" FROM "competitors" WHERE "tournament_id"::text LIKE 'b0000000-0000-4000-8000-%')
   OR "direct_elimination_id"::text LIKE 'f0000000-0000-4000-8000-%';

-- Sample tournaments' bouts
DELETE FROM "bouts" WHERE "tournament_id"::text LIKE 'b0000000-0000-4000-8000-%';

-- Sample events' tableaus, and seed-id tableaus whose event is gone
DELETE FROM "direct_eliminations"
WHERE "event_id" IN (SELECT "id" FROM "events" WHERE "tournament_id"::text LIKE 'b0000000-0000-4000-8000-%')
   OR "id"::text LIKE 'f0000000-0000-4000-8000-%';

-- Sample tournaments; events, fencers, pools and staff cascade
DELETE FROM "tournaments" WHERE "id"::text LIKE 'b0000000-0000-4000-8000-%';
