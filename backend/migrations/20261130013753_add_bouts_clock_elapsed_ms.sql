-- Modify "bouts" table
ALTER TABLE "bouts" ADD CONSTRAINT "chk_bouts_clock_elapsed_ms" CHECK (clock_elapsed_ms >= 0), ADD COLUMN "clock_elapsed_ms" bigint NOT NULL DEFAULT 0;
