-- Modify "bouts" table
ALTER TABLE "bouts" ADD CONSTRAINT "chk_bouts_referee_mode" CHECK (referee_mode = ANY (ARRAY['timed'::text, 'untimed'::text, 'result'::text])), DROP COLUMN "timed", ADD COLUMN "referee_mode" text NULL;
