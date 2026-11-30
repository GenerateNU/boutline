-- Modify "scorings" table
ALTER TABLE "scorings" DROP CONSTRAINT "chk_scorings_kind", ADD CONSTRAINT "chk_scorings_kind" CHECK (kind = ANY (ARRAY['touch'::text, 'yellow'::text, 'red'::text, 'yellow_red'::text]));
