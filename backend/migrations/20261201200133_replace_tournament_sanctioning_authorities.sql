-- Modify "tournaments" table
ALTER TABLE "tournaments" DROP CONSTRAINT "chk_tournaments_sanctioning_authority";
-- USA Fencing carries over as USFA; askFRED, FIE and Other have no match in the new list.
UPDATE "tournaments" SET "sanctioning_authority" = 'usfa' WHERE "sanctioning_authority" = 'usa_fencing';
UPDATE "tournaments" SET "sanctioning_authority" = NULL WHERE "sanctioning_authority" IN ('askfred', 'fie', 'other');
ALTER TABLE "tournaments" ADD CONSTRAINT "chk_tournaments_sanctioning_authority" CHECK (sanctioning_authority = ANY (ARRAY['asa'::text, 'usfa'::text, 'usacfc'::text, 'ncaa'::text, 'njsiaa'::text]));
