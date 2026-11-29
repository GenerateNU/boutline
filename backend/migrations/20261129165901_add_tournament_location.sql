-- Modify "tournaments" table
ALTER TABLE "tournaments" ADD CONSTRAINT "chk_tournaments_coordinates_paired" CHECK ((latitude IS NULL) = (longitude IS NULL)), ADD COLUMN "latitude" double precision NULL, ADD COLUMN "longitude" double precision NULL, ADD COLUMN "locality" text NULL, ADD COLUMN "state_code" text NULL;
-- Create index "idx_tournaments_latitude_longitude" to table: "tournaments"
CREATE INDEX "idx_tournaments_latitude_longitude" ON "tournaments" ("latitude", "longitude");
-- Create index "idx_tournaments_state_code" to table: "tournaments"
CREATE INDEX "idx_tournaments_state_code" ON "tournaments" ("state_code");
