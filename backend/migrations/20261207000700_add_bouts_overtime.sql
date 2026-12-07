-- Modify "bouts" table
ALTER TABLE "bouts" ADD CONSTRAINT "chk_bouts_advantage_competitor" CHECK (advantage_competitor_id IN (competitor_1_id, competitor_2_id)), ADD CONSTRAINT "chk_bouts_overtime" CHECK ((overtime_started_at IS NULL) = (advantage_competitor_id IS NULL)), ADD COLUMN "advantage_competitor_id" uuid NULL, ADD COLUMN "overtime_started_at" timestamptz NULL;
