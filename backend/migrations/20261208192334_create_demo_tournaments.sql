-- Create "demo_tournaments" table
CREATE TABLE "demo_tournaments" (
  "tournament_id" uuid NOT NULL,
  "event_id" uuid NOT NULL,
  "referee_id" uuid NOT NULL,
  "scenario" text NOT NULL,
  "created_at" timestamptz NULL,
  "updated_at" timestamptz NULL,
  PRIMARY KEY ("tournament_id"),
  CONSTRAINT "fk_demo_tournaments_event" FOREIGN KEY ("event_id") REFERENCES "events" ("id") ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT "fk_demo_tournaments_referee" FOREIGN KEY ("referee_id") REFERENCES "users" ("id") ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT "fk_demo_tournaments_tournament" FOREIGN KEY ("tournament_id") REFERENCES "tournaments" ("id") ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT "chk_demo_tournaments_scenario" CHECK (scenario = ANY (ARRAY['created'::text, 'pools_started'::text, 'pools_one_left'::text, 'de_started'::text, 'de_final'::text]))
);
-- Create index "idx_demo_tournaments_referee_id" to table: "demo_tournaments"
CREATE INDEX "idx_demo_tournaments_referee_id" ON "demo_tournaments" ("referee_id");
-- Create index "uq_demo_tournaments_event_id" to table: "demo_tournaments"
CREATE UNIQUE INDEX "uq_demo_tournaments_event_id" ON "demo_tournaments" ("event_id");
