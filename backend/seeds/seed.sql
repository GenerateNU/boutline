-- Sample data for local development. Every row has a fixed id and every insert
-- skips conflicts, so rerunning this is a no-op rather than a duplicate set.
-- Times are relative to now() so the active tournament is always in progress
-- and the pending one is always ahead; now() is fixed for the transaction.
--
-- Every seeded account's password is "password123".

BEGIN;

INSERT INTO users (id, email, password, first_name, last_name, created_at, updated_at) VALUES
  ('a0000000-0000-4000-8000-000000000001', 'alex.morgan@boutline.dev',  '$2a$10$DOaE.gxzhdP6pfsKK4XnDOyjjlI/1eb1yhikghBaU1m6kCu3AdqCq', 'Alex',   'Morgan', now(), now()),
  ('a0000000-0000-4000-8000-000000000002', 'jordan.lee@boutline.dev',   '$2a$10$DOaE.gxzhdP6pfsKK4XnDOyjjlI/1eb1yhikghBaU1m6kCu3AdqCq', 'Jordan', 'Lee',    now(), now()),
  ('a0000000-0000-4000-8000-000000000003', 'sam.rivera@boutline.dev',   '$2a$10$DOaE.gxzhdP6pfsKK4XnDOyjjlI/1eb1yhikghBaU1m6kCu3AdqCq', 'Sam',    'Rivera', now(), now()),
  ('a0000000-0000-4000-8000-000000000004', 'taylor.kim@boutline.dev',   '$2a$10$DOaE.gxzhdP6pfsKK4XnDOyjjlI/1eb1yhikghBaU1m6kCu3AdqCq', 'Taylor', 'Kim',    now(), now()),
  ('a0000000-0000-4000-8000-000000000005', 'casey.nguyen@boutline.dev', '$2a$10$DOaE.gxzhdP6pfsKK4XnDOyjjlI/1eb1yhikghBaU1m6kCu3AdqCq', 'Casey',  'Nguyen', now(), now())
ON CONFLICT DO NOTHING;

-- Codes use the service's alphabet, which leaves out 0, 1, I, L and O.
-- Toronto and Paris deliberately carry no coordinates: they exercise the
-- city-only display path, and a tournament with no point is never "nearby".
INSERT INTO tournaments (id, name, visibility, code, status, created_by, start_time, started_at, completed_at, created_at, updated_at, city, latitude, longitude, state_code, country) VALUES
  ('b0000000-0000-4000-8000-000000000001', 'Fall Open 2026',           'public',  'F7KQ2M', 'active',  'a0000000-0000-4000-8000-000000000001', now() - interval '3 hours',  now() - interval '3 hours',  NULL,                                          now() - interval '14 days', now(), 'Boston', 42.3601, -71.0589, 'MA', 'US'),
  ('b0000000-0000-4000-8000-000000000002', 'Winter Classic 2026',      'private', 'W9TXH3', 'pending', 'a0000000-0000-4000-8000-000000000004', now() + interval '30 days',  NULL,                        NULL,                                          now() - interval '2 days',  now(), 'Toronto', NULL, NULL, NULL, 'CA'),
  ('b0000000-0000-4000-8000-000000000003', 'Summer Invitational 2026', 'public',  'S4NPR8', 'ended',   'a0000000-0000-4000-8000-000000000001', now() - interval '90 days',  now() - interval '90 days',  now() - interval '90 days' + interval '9 hours', now() - interval '120 days', now(), 'Paris', NULL, NULL, NULL, 'FR'),
  ('b0000000-0000-4000-8000-00000000001a', 'Spring Regional 2027',     'public',  'J5RGN7', 'pending', 'a0000000-0000-4000-8000-000000000002', now() + interval '60 days',  NULL,                        NULL,                                          now() - interval '1 day',   now(), 'Providence', 41.8240, -71.4128, 'RI', 'US')
ON CONFLICT DO NOTHING;

-- Spread around Boston so a radius search has something to include and exclude:
-- Cambridge 2.8mi out, Worcester 38.6, Providence 41.2, New York 186.1,
-- Chicago 848.6, Los Angeles 2590.9. A 50-mile radius around Boston should
-- return the first three of these plus Fall Open above.
INSERT INTO tournaments (id, name, visibility, code, status, created_by, start_time, started_at, completed_at, created_at, updated_at, city, latitude, longitude, state_code, country) VALUES
  ('b0000000-0000-4000-8000-000000000020', 'Cambridge Cup 2027',       'public', 'C2MB20', 'pending', 'a0000000-0000-4000-8000-000000000001', now() + interval '20 days', NULL, NULL, now() - interval '20 days', now(), 'Cambridge',   42.3736, -71.1097, 'MA', 'US'),
  ('b0000000-0000-4000-8000-000000000021', 'Worcester Open 2027',      'public', 'W0RC21', 'pending', 'a0000000-0000-4000-8000-000000000001', now() + interval '21 days', NULL, NULL, now() - interval '21 days', now(), 'Worcester',   42.2626, -71.8023, 'MA', 'US'),
  ('b0000000-0000-4000-8000-000000000022', 'New York Invitational',    'public', 'N2YC22', 'pending', 'a0000000-0000-4000-8000-000000000001', now() + interval '22 days', NULL, NULL, now() - interval '22 days', now(), 'New York',    40.7128, -74.0060, 'NY', 'US'),
  ('b0000000-0000-4000-8000-000000000023', 'Chicago Challenge',        'public', 'C4HG23', 'pending', 'a0000000-0000-4000-8000-000000000001', now() + interval '23 days', NULL, NULL, now() - interval '23 days', now(), 'Chicago',     41.8781, -87.6298, 'IL', 'US'),
  ('b0000000-0000-4000-8000-000000000024', 'Los Angeles Open',         'public', 'L5AX24', 'pending', 'a0000000-0000-4000-8000-000000000001', now() + interval '24 days', NULL, NULL, now() - interval '24 days', now(), 'Los Angeles', 34.0522, -118.2437, 'CA', 'US')
ON CONFLICT DO NOTHING;

-- Bare tournaments with no events or competitors, solely to push the unfiltered
-- row count past the default page size (20) so list/search pagination has a
-- second page to exercise. created_at is spaced one hour apart per row so
-- created_at DESC ordering (the no-term sort) is deterministic across pages.
INSERT INTO tournaments (id, name, visibility, code, status, created_by, start_time, started_at, completed_at, created_at, updated_at) VALUES
  ('b0000000-0000-4000-8000-000000000004', 'Pagination Fixture 01', 'public', 'P0FX01', 'pending', 'a0000000-0000-4000-8000-000000000001', NULL, NULL, NULL, now() - interval '200 days' + interval '1 hour',  now()),
  ('b0000000-0000-4000-8000-000000000005', 'Pagination Fixture 02', 'public', 'P0FX02', 'pending', 'a0000000-0000-4000-8000-000000000001', NULL, NULL, NULL, now() - interval '200 days' + interval '2 hours', now()),
  ('b0000000-0000-4000-8000-000000000006', 'Pagination Fixture 03', 'public', 'P0FX03', 'pending', 'a0000000-0000-4000-8000-000000000001', NULL, NULL, NULL, now() - interval '200 days' + interval '3 hours', now()),
  ('b0000000-0000-4000-8000-000000000007', 'Pagination Fixture 04', 'public', 'P0FX04', 'pending', 'a0000000-0000-4000-8000-000000000001', NULL, NULL, NULL, now() - interval '200 days' + interval '4 hours', now()),
  ('b0000000-0000-4000-8000-000000000008', 'Pagination Fixture 05', 'public', 'P0FX05', 'pending', 'a0000000-0000-4000-8000-000000000001', NULL, NULL, NULL, now() - interval '200 days' + interval '5 hours', now()),
  ('b0000000-0000-4000-8000-000000000009', 'Pagination Fixture 06', 'public', 'P0FX06', 'pending', 'a0000000-0000-4000-8000-000000000001', NULL, NULL, NULL, now() - interval '200 days' + interval '6 hours', now()),
  ('b0000000-0000-4000-8000-00000000000a', 'Pagination Fixture 07', 'public', 'P0FX07', 'pending', 'a0000000-0000-4000-8000-000000000001', NULL, NULL, NULL, now() - interval '200 days' + interval '7 hours', now()),
  ('b0000000-0000-4000-8000-00000000000b', 'Pagination Fixture 08', 'public', 'P0FX08', 'pending', 'a0000000-0000-4000-8000-000000000001', NULL, NULL, NULL, now() - interval '200 days' + interval '8 hours', now()),
  ('b0000000-0000-4000-8000-00000000000c', 'Pagination Fixture 09', 'public', 'P0FX09', 'pending', 'a0000000-0000-4000-8000-000000000001', NULL, NULL, NULL, now() - interval '200 days' + interval '9 hours', now()),
  ('b0000000-0000-4000-8000-00000000000d', 'Pagination Fixture 10', 'public', 'P0FX10', 'pending', 'a0000000-0000-4000-8000-000000000001', NULL, NULL, NULL, now() - interval '200 days' + interval '10 hours', now()),
  ('b0000000-0000-4000-8000-00000000000e', 'Pagination Fixture 11', 'public', 'P0FX11', 'pending', 'a0000000-0000-4000-8000-000000000001', NULL, NULL, NULL, now() - interval '200 days' + interval '11 hours', now()),
  ('b0000000-0000-4000-8000-00000000000f', 'Pagination Fixture 12', 'public', 'P0FX12', 'pending', 'a0000000-0000-4000-8000-000000000001', NULL, NULL, NULL, now() - interval '200 days' + interval '12 hours', now()),
  ('b0000000-0000-4000-8000-000000000010', 'Pagination Fixture 13', 'public', 'P0FX13', 'pending', 'a0000000-0000-4000-8000-000000000001', NULL, NULL, NULL, now() - interval '200 days' + interval '13 hours', now()),
  ('b0000000-0000-4000-8000-000000000011', 'Pagination Fixture 14', 'public', 'P0FX14', 'pending', 'a0000000-0000-4000-8000-000000000001', NULL, NULL, NULL, now() - interval '200 days' + interval '14 hours', now()),
  ('b0000000-0000-4000-8000-000000000012', 'Pagination Fixture 15', 'public', 'P0FX15', 'pending', 'a0000000-0000-4000-8000-000000000001', NULL, NULL, NULL, now() - interval '200 days' + interval '15 hours', now()),
  ('b0000000-0000-4000-8000-000000000013', 'Pagination Fixture 16', 'public', 'P0FX16', 'pending', 'a0000000-0000-4000-8000-000000000001', NULL, NULL, NULL, now() - interval '200 days' + interval '16 hours', now()),
  ('b0000000-0000-4000-8000-000000000014', 'Pagination Fixture 17', 'public', 'P0FX17', 'pending', 'a0000000-0000-4000-8000-000000000001', NULL, NULL, NULL, now() - interval '200 days' + interval '17 hours', now()),
  ('b0000000-0000-4000-8000-000000000015', 'Pagination Fixture 18', 'public', 'P0FX18', 'pending', 'a0000000-0000-4000-8000-000000000001', NULL, NULL, NULL, now() - interval '200 days' + interval '18 hours', now()),
  ('b0000000-0000-4000-8000-000000000016', 'Pagination Fixture 19', 'public', 'P0FX19', 'pending', 'a0000000-0000-4000-8000-000000000001', NULL, NULL, NULL, now() - interval '200 days' + interval '19 hours', now()),
  ('b0000000-0000-4000-8000-000000000017', 'Pagination Fixture 20', 'public', 'P0FX20', 'pending', 'a0000000-0000-4000-8000-000000000001', NULL, NULL, NULL, now() - interval '200 days' + interval '20 hours', now()),
  ('b0000000-0000-4000-8000-000000000018', 'Pagination Fixture 21', 'public', 'P0FX21', 'pending', 'a0000000-0000-4000-8000-000000000001', NULL, NULL, NULL, now() - interval '200 days' + interval '21 hours', now()),
  ('b0000000-0000-4000-8000-000000000019', 'Pagination Fixture 22', 'public', 'P0FX22', 'pending', 'a0000000-0000-4000-8000-000000000001', NULL, NULL, NULL, now() - interval '200 days' + interval '22 hours', now())
ON CONFLICT DO NOTHING;

-- The fixtures' creator is their admin, matching what creating a tournament
-- through the API now does (#4), so they can be edited in dev.
INSERT INTO tournament_users (user_id, tournament_id, role, created_at, updated_at) VALUES
  ('a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000004', 'admin',now(), now()),
  ('a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000005', 'admin',now(), now()),
  ('a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000006', 'admin',now(), now()),
  ('a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000007', 'admin',now(), now()),
  ('a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000008', 'admin',now(), now()),
  ('a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000009', 'admin',now(), now()),
  ('a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-00000000000a', 'admin',now(), now()),
  ('a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-00000000000b', 'admin',now(), now()),
  ('a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-00000000000c', 'admin',now(), now()),
  ('a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-00000000000d', 'admin',now(), now()),
  ('a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-00000000000e', 'admin',now(), now()),
  ('a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-00000000000f', 'admin',now(), now()),
  ('a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000010', 'admin',now(), now()),
  ('a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000011', 'admin',now(), now()),
  ('a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000012', 'admin',now(), now()),
  ('a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000013', 'admin',now(), now()),
  ('a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000014', 'admin',now(), now()),
  ('a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000015', 'admin',now(), now()),
  ('a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000016', 'admin',now(), now()),
  ('a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000017', 'admin',now(), now()),
  ('a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000018', 'admin',now(), now()),
  ('a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000019', 'admin',now(), now())
ON CONFLICT DO NOTHING;

-- Casey has no memberships, to exercise a signed-in user with nothing to run.
-- Jordan referees Fall Open and Winter Classic and runs Spring Regional, so their
-- admin home shows both roles.
INSERT INTO tournament_users (user_id, tournament_id, role, created_at, updated_at) VALUES
  ('a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'admin',   now(), now()),
  ('a0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000001', 'admin',   now(), now()),
  ('a0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000001', 'referee', now(), now()),
  ('a0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000001', 'referee', now(), now()),
  ('a0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000002', 'admin',   now(), now()),
  ('a0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000002', 'referee', now(), now()),
  ('a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000003', 'admin',   now(), now()),
  ('a0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000003', 'referee', now(), now()),
  ('a0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-00000000001a', 'admin',   now(), now()),
  ('a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000020', 'admin',   now(), now()),
  ('a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000021', 'admin',   now(), now()),
  ('a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000022', 'admin',   now(), now()),
  ('a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000023', 'admin',   now(), now()),
  ('a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000024', 'admin',   now(), now())
ON CONFLICT DO NOTHING;

INSERT INTO events (id, tournament_id, name, status, start_time, started_at, completed_at, created_at, updated_at, weapon, age_category) VALUES
  ('c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'Mixed Épée',    'active',   now() - interval '3 hours',  now() - interval '3 hours',  NULL,                                          now() - interval '14 days',  now(), 'epee',  'senior'),
  ('c0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000001', 'Women''s Foil', 'upcoming', now() + interval '4 hours',  NULL,                        NULL,                                          now() - interval '14 days',  now(), 'foil',  'junior'),
  ('c0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000002', 'Open Sabre',    'upcoming', now() + interval '30 days',  NULL,                        NULL,                                          now() - interval '2 days',   now(), 'sabre', 'open'),
  ('c0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000003', 'Open Épée',     'ended',    now() - interval '90 days',  now() - interval '90 days',  now() - interval '90 days' + interval '9 hours', now() - interval '120 days', now(), 'epee',  'veteran')
ON CONFLICT DO NOTHING;

-- Competitors are entered in an event and tagged with that event's
-- tournament. Grace lists Allez Fencing as both clubs, so /clubs
-- must still count her once.
INSERT INTO competitors (id, event_id, tournament_id, first_name, last_name, rating, team, gender, birthdate, division, created_at, updated_at, primary_club, secondary_club) VALUES
  ('d0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'Maya', 'Chen', 'A', 'Boston Fencing Club', 'F', '1998-04-12', 'Division I-A', now(), now(), 'Boston Fencing Club', NULL),
  ('d0000000-0000-4000-8000-000000000002', 'c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'Liam', 'O''Brien', 'B', 'Northeastern Fencing', 'M', '2001-09-03', 'Division I-A', now(), now(), 'Northeastern Fencing', NULL),
  ('d0000000-0000-4000-8000-000000000003', 'c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'Priya', 'Patel', 'C', 'Cambridge FC', 'F', '1995-01-27', 'Division I (C & above)', now(), now(), 'Cambridge FC', NULL),
  ('d0000000-0000-4000-8000-000000000004', 'c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'Diego', 'Martinez', 'U', '', 'M', '2003-06-18', 'Unrated only', now(), now(), NULL, NULL),
  ('d0000000-0000-4000-8000-000000000005', 'c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'Hana', 'Sato', 'A', 'Northeastern Fencing', 'F', '1999-11-30', 'Division I-A', now(), now(), 'Northeastern Fencing', NULL),
  ('d0000000-0000-4000-8000-000000000006', 'c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'Noah', 'Williams', 'D', 'Boston Fencing Club', 'O', '2000-02-14', 'Division III (D & under)', now(), now(), 'Boston Fencing Club', NULL),
  ('d0000000-0000-4000-8000-000000000007', 'c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'Amara', 'Okafor', 'B', 'Cambridge FC', 'F', '1997-07-08', 'Division I-A', now(), now(), 'Cambridge FC', NULL),
  ('d0000000-0000-4000-8000-000000000008', 'c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'Ethan', 'Kowalski', 'E', '', 'M', '2004-12-21', 'E & under', now(), now(), NULL, NULL),
  ('d0000000-0000-4000-8000-000000000017', 'c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'Isabel', 'Moreau', 'B', 'Cambridge FC', 'F', '1997-02-11', 'Division I-A', now(), now(), 'Cambridge FC', NULL),
  ('d0000000-0000-4000-8000-000000000018', 'c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'Tomas', 'Novak', 'C', 'Boston Fencing Club', 'M', '1995-08-23', 'Division I (C & above)', now(), now(), 'Boston Fencing Club', NULL),
  ('d0000000-0000-4000-8000-000000000019', 'c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'Grace', 'Lindqvist', 'A', 'Allez Fencing', 'F', '2000-05-19', 'Division I-A', now(), now(), 'Allez Fencing', 'Allez Fencing'),
  ('d0000000-0000-4000-8000-000000000020', 'c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'Omar', 'Haddad', 'D', 'Allez Fencing', 'M', '1998-12-02', 'Division III (D & under)', now(), now(), 'Allez Fencing', NULL),
  ('d0000000-0000-4000-8000-000000000021', 'c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'Yuki', 'Mori', 'U', 'Northeastern Fencing', 'O', '2002-03-30', 'Unrated only', now(), now(), 'Northeastern Fencing', NULL),
  ('d0000000-0000-4000-8000-000000000022', 'c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'Elena', 'Petrova', 'B', 'Cambridge FC', 'F', '1996-09-14', 'Division I-A', now(), now(), 'Cambridge FC', NULL),
  ('d0000000-0000-4000-8000-000000000023', 'c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'Samuel', 'Adeyemi', 'C', 'Allez Fencing', 'M', '1999-01-07', 'Division I (C & above)', now(), now(), 'Allez Fencing', NULL),
  ('d0000000-0000-4000-8000-000000000024', 'c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'Clara', 'Bauer', 'E', 'Boston Fencing Club', 'F', '2001-06-26', 'E & under', now(), now(), 'Boston Fencing Club', NULL),
  ('d0000000-0000-4000-8000-000000000025', 'c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'Nina', 'Kovacs', 'A', 'Northeastern Fencing', 'F', '1994-11-18', 'Division I-A', now(), now(), 'Northeastern Fencing', NULL),
  ('d0000000-0000-4000-8000-000000000026', 'c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'Felix', 'Dubois', 'D', 'Cambridge FC', 'M', '2003-04-09', 'Division III (D & under)', now(), now(), 'Cambridge FC', NULL),
  ('d0000000-0000-4000-8000-000000000027', 'c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'Aisha', 'Rahman', 'B', '', 'F', '1998-07-21', 'Division I-A', now(), now(), NULL, NULL),
  ('d0000000-0000-4000-8000-000000000028', 'c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'Jonas', 'Berg', 'C', 'Allez Fencing', 'M', '1993-10-05', 'Division I (C & above)', now(), now(), 'Allez Fencing', NULL),
  ('d0000000-0000-4000-8000-000000000029', 'c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'Mei', 'Lin', 'U', 'Boston Fencing Club', 'F', '2000-08-13', 'Unrated only', now(), now(), 'Boston Fencing Club', NULL),
  ('d0000000-0000-4000-8000-000000000030', 'c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'Pablo', 'Ruiz', 'E', 'Northeastern Fencing', 'M', '1997-12-29', 'E & under', now(), now(), 'Northeastern Fencing', NULL),
  ('d0000000-0000-4000-8000-000000000031', 'c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'Freya', 'Olsen', 'A', 'Allez Fencing', 'F', '1995-03-16', 'Division I-A', now(), now(), 'Allez Fencing', NULL),
  ('d0000000-0000-4000-8000-000000000032', 'c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'Andre', 'Silva', 'D', 'Cambridge FC', 'M', '2002-09-01', 'Division III (D & under)', now(), now(), 'Cambridge FC', NULL),
  ('d0000000-0000-4000-8000-000000000033', 'c0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000001', 'Sofia', 'Russo', 'A', 'Cambridge FC', 'F', '1997-03-14', 'Division I-A', now(), now(), 'Cambridge FC', NULL),
  ('d0000000-0000-4000-8000-000000000034', 'c0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000001', 'Lena', 'Fischer', 'B', 'Northeastern Fencing', 'F', '2000-08-02', 'Division I-A', now(), now(), 'Northeastern Fencing', NULL),
  ('d0000000-0000-4000-8000-000000000035', 'c0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000001', 'Mei', 'Tanaka', 'C', 'Cambridge FC', 'F', '1999-11-23', 'Division I (C & above)', now(), now(), 'Cambridge FC', NULL),
  ('d0000000-0000-4000-8000-000000000036', 'c0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000001', 'Zara', 'Ahmed', 'B', 'Allez Fencing', 'F', '2002-05-30', 'Division I-A', now(), now(), 'Allez Fencing', NULL),
  ('d0000000-0000-4000-8000-000000000037', 'c0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000001', 'Chloe', 'Martin', 'D', 'Allez Fencing', 'F', '2003-01-09', 'Division III (D & under)', now(), now(), 'Allez Fencing', NULL),
  ('d0000000-0000-4000-8000-000000000038', 'c0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000001', 'Ines', 'Costa', 'A', 'Northeastern Fencing', 'F', '1996-07-18', 'Division I-A', now(), now(), 'Northeastern Fencing', NULL),
  ('d0000000-0000-4000-8000-000000000039', 'c0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000001', 'Freya', 'Hansen', 'E', '', 'F', '2004-10-05', 'E & under', now(), now(), NULL, NULL),
  ('d0000000-0000-4000-8000-000000000040', 'c0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000001', 'Leah', 'Goldberg', 'C', 'Allez Fencing', 'F', '2001-02-27', 'Division I (C & above)', now(), now(), 'Allez Fencing', NULL),
  ('d0000000-0000-4000-8000-000000000041', 'c0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000001', 'Ava', 'Nguyen', 'U', 'Cambridge FC', 'F', '2005-06-11', 'Unrated only', now(), now(), 'Cambridge FC', NULL),
  ('d0000000-0000-4000-8000-000000000042', 'c0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000001', 'Maria', 'Lopez', 'B', 'Northeastern Fencing', 'F', '1998-12-03', 'Division I-A', now(), now(), 'Northeastern Fencing', NULL),
  ('d0000000-0000-4000-8000-000000000043', 'c0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000001', 'Ruth', 'Okoro', 'D', 'Allez Fencing', 'F', '2000-04-21', 'Division III (D & under)', now(), now(), 'Allez Fencing', NULL),
  ('d0000000-0000-4000-8000-000000000044', 'c0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000001', 'Julia', 'Novak', 'C', 'Northeastern Fencing', 'F', '1999-09-16', 'Division I (C & above)', now(), now(), 'Northeastern Fencing', NULL),
  ('d0000000-0000-4000-8000-000000000009', 'c0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000002', 'Sofia', 'Rossi', 'C', 'Boston Fencing Club', 'F', '1996-03-05', 'Division I (C & above)', now(), now(), 'Boston Fencing Club', NULL),
  ('d0000000-0000-4000-8000-000000000010', 'c0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000002', 'Kenji', 'Tanaka', 'U', 'Northeastern Fencing', 'M', '2002-08-16', 'Unrated only', now(), now(), 'Northeastern Fencing', NULL),
  ('d0000000-0000-4000-8000-000000000011', 'c0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000002', 'Leila', 'Haddad', 'D', 'Cambridge FC', 'F', '1994-10-09', 'Division III (D & under)', now(), now(), 'Cambridge FC', NULL),
  ('d0000000-0000-4000-8000-000000000012', 'c0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000002', 'Marcus', 'Johnson', 'B', '', 'M', '1993-05-25', 'Division I-A', now(), now(), NULL, NULL),
  ('d0000000-0000-4000-8000-000000000013', 'c0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000003', 'Maya', 'Chen', 'A', 'Boston Fencing Club', 'F', '1998-04-12', 'Division I-A', now(), now(), 'Boston Fencing Club', NULL),
  ('d0000000-0000-4000-8000-000000000014', 'c0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000003', 'Kenji', 'Tanaka', 'U', 'Northeastern Fencing', 'M', '2002-08-16', 'Unrated only', now(), now(), 'Northeastern Fencing', 'Tokyo Fencing Club'),
  ('d0000000-0000-4000-8000-000000000015', 'c0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000003', 'Hana', 'Sato', 'A', 'Northeastern Fencing', 'F', '1999-11-30', 'Division I-A', now(), now(), 'Northeastern Fencing', NULL),
  ('d0000000-0000-4000-8000-000000000016', 'c0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000003', 'Sofia', 'Rossi', 'C', 'Boston Fencing Club', 'F', '1996-03-05', 'Division I (C & above)', now(), now(), 'Boston Fencing Club', NULL)
ON CONFLICT DO NOTHING;

-- Maya and Kenji each entered two events; the shared athlete row is what
-- ties their per-event competitor records together.
INSERT INTO athletes (id, member_number, created_at, updated_at) VALUES
  ('aa000000-0000-4000-8000-000000000001', '100000001', now(), now()),
  ('aa000000-0000-4000-8000-000000000002', '100000002', now(), now())
ON CONFLICT DO NOTHING;

UPDATE competitors SET member_number = v.member_number, athlete_id = athletes.id
FROM (VALUES
  ('d0000000-0000-4000-8000-000000000001'::uuid, '100000001'),
  ('d0000000-0000-4000-8000-000000000013'::uuid, '100000001'),
  ('d0000000-0000-4000-8000-000000000010'::uuid, '100000002'),
  ('d0000000-0000-4000-8000-000000000014'::uuid, '100000002')
) v(id, member_number)
JOIN athletes ON athletes.member_number = v.member_number
WHERE competitors.id = v.id;

-- Mixed Épée is mid-way through its pool stage; Women's Foil has one planned
-- but not yet split into pools.
INSERT INTO pool_stages (id, event_id, max_competitor_per_pool, status, start_time, started_at, completed_at, created_at, updated_at) VALUES
  ('f0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000001', 4, 'active',   now() - interval '3 hours', now() - interval '3 hours', NULL, now() - interval '14 days', now()),
  ('f0000000-0000-4000-8000-000000000002', 'c0000000-0000-4000-8000-000000000002', 6, 'upcoming', now() + interval '4 hours', NULL,                       NULL, now() - interval '14 days', now())
ON CONFLICT DO NOTHING;

INSERT INTO pools (id, pool_stage_id, number, strip, referee_id, start_time, started_at, completed_at, created_at, updated_at) VALUES
  ('f1000000-0000-4000-8000-000000000001', 'f0000000-0000-4000-8000-000000000001', 1, 'Strip 1', 'a0000000-0000-4000-8000-000000000002', now() - interval '3 hours', now() - interval '3 hours', NULL, now() - interval '1 day', now()),
  ('f1000000-0000-4000-8000-000000000002', 'f0000000-0000-4000-8000-000000000001', 2, 'Strip 2', 'a0000000-0000-4000-8000-000000000003', now() - interval '3 hours', now() - interval '3 hours', NULL, now() - interval '1 day', now())
ON CONFLICT DO NOTHING;

-- Open Épée's round is the finished table in the bouts below; Mixed Épée's waits on its pools.
-- Women's Foil's table is drawn ahead of its pools so one tournament has pools and a
-- drawn tableau together, for trying pins.
INSERT INTO direct_eliminations (id, status, event_id, started_at, completed_at, created_at, updated_at) VALUES
  ('f0000000-0000-4000-8000-000000000001', 'ended',    'c0000000-0000-4000-8000-000000000004', now() - interval '90 days' + interval '5 hours', now() - interval '90 days' + interval '7 hours 30 minutes', now() - interval '91 days', now()),
  ('f0000000-0000-4000-8000-000000000002', 'upcoming', 'c0000000-0000-4000-8000-000000000001', NULL,                                          NULL,                                                      now() - interval '1 day',  now()),
  ('f0000000-0000-4000-8000-000000000003', 'upcoming', 'c0000000-0000-4000-8000-000000000002', NULL, NULL, now() - interval '1 day', now())
ON CONFLICT DO NOTHING;

-- Open Épée's four-fencer table: semis 1v4 and 2v3, then the final. Mixed Épée's
-- has no entries, so its tableau reads as not yet drawn.
INSERT INTO direct_elimination_entries (direct_elimination_id, competitor_id, seed) VALUES
  ('f0000000-0000-4000-8000-000000000001', 'd0000000-0000-4000-8000-000000000013', 1),
  ('f0000000-0000-4000-8000-000000000001', 'd0000000-0000-4000-8000-000000000015', 2),
  ('f0000000-0000-4000-8000-000000000001', 'd0000000-0000-4000-8000-000000000016', 3),
  ('f0000000-0000-4000-8000-000000000001', 'd0000000-0000-4000-8000-000000000014', 4)
ON CONFLICT DO NOTHING;

-- Women's Foil's table of 8, seeded by rating.
INSERT INTO direct_elimination_entries (direct_elimination_id, competitor_id, seed) VALUES
  ('f0000000-0000-4000-8000-000000000003', 'd0000000-0000-4000-8000-000000000033', 1),
  ('f0000000-0000-4000-8000-000000000003', 'd0000000-0000-4000-8000-000000000038', 2),
  ('f0000000-0000-4000-8000-000000000003', 'd0000000-0000-4000-8000-000000000034', 3),
  ('f0000000-0000-4000-8000-000000000003', 'd0000000-0000-4000-8000-000000000036', 4),
  ('f0000000-0000-4000-8000-000000000003', 'd0000000-0000-4000-8000-000000000042', 5),
  ('f0000000-0000-4000-8000-000000000003', 'd0000000-0000-4000-8000-000000000035', 6),
  ('f0000000-0000-4000-8000-000000000003', 'd0000000-0000-4000-8000-000000000040', 7),
  ('f0000000-0000-4000-8000-000000000003', 'd0000000-0000-4000-8000-000000000044', 8)
ON CONFLICT DO NOTHING;

-- Fall Open runs two pools of four as round robins, mid-way through: pool 1 has
-- an active bout, and pool 2 has a bout still waiting on a referee. Summer
-- Invitational's bouts are its finished direct-elimination table (group 0).
INSERT INTO bouts (id, tournament_id, location, start_time, started_at, completed_at, referee_id, time_limit_seconds, points_to_win, group_number, status, competitor_1_id, competitor_2_id, pool_id, direct_elimination_id, round_size, slot, created_at, updated_at) VALUES
  ('e0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'Strip 1', now() - interval '3 hours',             now() - interval '3 hours',             now() - interval '170 minutes', 'a0000000-0000-4000-8000-000000000002', 180, 5, 1, 'ended',    'd0000000-0000-4000-8000-000000000001', 'd0000000-0000-4000-8000-000000000002', 'f1000000-0000-4000-8000-000000000001', NULL, NULL, 1, now() - interval '1 day', now()),
  ('e0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000001', 'Strip 1', now() - interval '165 minutes',          now() - interval '165 minutes',          now() - interval '155 minutes', 'a0000000-0000-4000-8000-000000000002', 180, 5, 1, 'ended',    'd0000000-0000-4000-8000-000000000003', 'd0000000-0000-4000-8000-000000000004', 'f1000000-0000-4000-8000-000000000001', NULL, NULL, 2, now() - interval '1 day', now()),
  ('e0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000001', 'Strip 1', now() - interval '150 minutes',          now() - interval '150 minutes',          now() - interval '140 minutes', 'a0000000-0000-4000-8000-000000000002', 180, 5, 1, 'ended',    'd0000000-0000-4000-8000-000000000001', 'd0000000-0000-4000-8000-000000000003', 'f1000000-0000-4000-8000-000000000001', NULL, NULL, 3, now() - interval '1 day', now()),
  ('e0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000001', 'Strip 1', now() - interval '135 minutes',          now() - interval '135 minutes',          now() - interval '125 minutes', 'a0000000-0000-4000-8000-000000000002', 180, 5, 1, 'ended',    'd0000000-0000-4000-8000-000000000002', 'd0000000-0000-4000-8000-000000000004', 'f1000000-0000-4000-8000-000000000001', NULL, NULL, 4, now() - interval '1 day', now()),
  ('e0000000-0000-4000-8000-000000000005', 'b0000000-0000-4000-8000-000000000001', 'Strip 1', now() - interval '5 minutes',            now() - interval '5 minutes',            NULL,                           'a0000000-0000-4000-8000-000000000002', 180, 5, 1, 'active',   'd0000000-0000-4000-8000-000000000001', 'd0000000-0000-4000-8000-000000000004', 'f1000000-0000-4000-8000-000000000001', NULL, NULL, 5, now() - interval '1 day', now()),
  ('e0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000001', 'Strip 1', now() + interval '10 minutes',           NULL,                                    NULL,                           'a0000000-0000-4000-8000-000000000002', 180, 5, 1, 'upcoming', 'd0000000-0000-4000-8000-000000000002', 'd0000000-0000-4000-8000-000000000003', 'f1000000-0000-4000-8000-000000000001', NULL, NULL, 6, now() - interval '1 day', now()),
  ('e0000000-0000-4000-8000-000000000007', 'b0000000-0000-4000-8000-000000000001', 'Strip 2', now() - interval '3 hours',             now() - interval '3 hours',             now() - interval '170 minutes', 'a0000000-0000-4000-8000-000000000003', 180, 5, 2, 'ended',    'd0000000-0000-4000-8000-000000000005', 'd0000000-0000-4000-8000-000000000006', 'f1000000-0000-4000-8000-000000000002', NULL, NULL, 1, now() - interval '1 day', now()),
  ('e0000000-0000-4000-8000-000000000008', 'b0000000-0000-4000-8000-000000000001', 'Strip 2', now() - interval '165 minutes',          now() - interval '165 minutes',          now() - interval '155 minutes', 'a0000000-0000-4000-8000-000000000003', 180, 5, 2, 'ended',    'd0000000-0000-4000-8000-000000000007', 'd0000000-0000-4000-8000-000000000008', 'f1000000-0000-4000-8000-000000000002', NULL, NULL, 2, now() - interval '1 day', now()),
  ('e0000000-0000-4000-8000-000000000009', 'b0000000-0000-4000-8000-000000000001', 'Strip 2', now() + interval '5 minutes',            NULL,                                    NULL,                           'a0000000-0000-4000-8000-000000000003', 180, 5, 2, 'upcoming', 'd0000000-0000-4000-8000-000000000005', 'd0000000-0000-4000-8000-000000000007', 'f1000000-0000-4000-8000-000000000002', NULL, NULL, 3, now() - interval '1 day', now()),
  ('e0000000-0000-4000-8000-000000000010', 'b0000000-0000-4000-8000-000000000001', 'Strip 2', now() + interval '20 minutes',           NULL,                                    NULL,                           'a0000000-0000-4000-8000-000000000003', 180, 5, 2, 'upcoming', 'd0000000-0000-4000-8000-000000000006', 'd0000000-0000-4000-8000-000000000008', 'f1000000-0000-4000-8000-000000000002', NULL, NULL, 4, now() - interval '1 day', now()),
  ('e0000000-0000-4000-8000-000000000011', 'b0000000-0000-4000-8000-000000000001', 'Strip 2', now() + interval '35 minutes',           NULL,                                    NULL,                           NULL,                                   180, 5, 2, 'upcoming', 'd0000000-0000-4000-8000-000000000005', 'd0000000-0000-4000-8000-000000000008', 'f1000000-0000-4000-8000-000000000002', NULL, NULL, 5, now() - interval '1 day', now()),
  ('e0000000-0000-4000-8000-000000000012', 'b0000000-0000-4000-8000-000000000001', 'Strip 2', now() + interval '50 minutes',           NULL,                                    NULL,                           NULL,                                   180, 5, 2, 'upcoming', 'd0000000-0000-4000-8000-000000000006', 'd0000000-0000-4000-8000-000000000007', 'f1000000-0000-4000-8000-000000000002', NULL, NULL, 6, now() - interval '1 day', now()),
  ('e0000000-0000-4000-8000-000000000013', 'b0000000-0000-4000-8000-000000000002', NULL,      now() + interval '30 days',             NULL,                                    NULL,                           NULL,                                   180, 5, 1, 'upcoming', 'd0000000-0000-4000-8000-000000000009', 'd0000000-0000-4000-8000-000000000010', NULL, NULL, NULL, NULL, now() - interval '2 days', now()),
  ('e0000000-0000-4000-8000-000000000014', 'b0000000-0000-4000-8000-000000000002', NULL,      now() + interval '30 days',             NULL,                                    NULL,                           NULL,                                   180, 5, 1, 'upcoming', 'd0000000-0000-4000-8000-000000000011', 'd0000000-0000-4000-8000-000000000012', NULL, NULL, NULL, NULL, now() - interval '2 days', now()),
  ('e0000000-0000-4000-8000-000000000015', 'b0000000-0000-4000-8000-000000000003', 'Strip 1', now() - interval '90 days' + interval '5 hours', now() - interval '90 days' + interval '5 hours', now() - interval '90 days' + interval '5 hours 20 minutes', 'a0000000-0000-4000-8000-000000000003', 540, 15, 0, 'ended', 'd0000000-0000-4000-8000-000000000013', 'd0000000-0000-4000-8000-000000000014', NULL, 'f0000000-0000-4000-8000-000000000001', 4, 1, now() - interval '91 days', now()),
  ('e0000000-0000-4000-8000-000000000016', 'b0000000-0000-4000-8000-000000000003', 'Strip 2', now() - interval '90 days' + interval '5 hours', now() - interval '90 days' + interval '5 hours', now() - interval '90 days' + interval '5 hours 25 minutes', 'a0000000-0000-4000-8000-000000000003', 540, 15, 0, 'ended', 'd0000000-0000-4000-8000-000000000015', 'd0000000-0000-4000-8000-000000000016', NULL, 'f0000000-0000-4000-8000-000000000001', 4, 2, now() - interval '91 days', now()),
  ('e0000000-0000-4000-8000-000000000017', 'b0000000-0000-4000-8000-000000000003', 'Strip 1', now() - interval '90 days' + interval '7 hours', now() - interval '90 days' + interval '7 hours', now() - interval '90 days' + interval '7 hours 30 minutes', 'a0000000-0000-4000-8000-000000000003', 540, 15, 0, 'ended', 'd0000000-0000-4000-8000-000000000013', 'd0000000-0000-4000-8000-000000000015', NULL, 'f0000000-0000-4000-8000-000000000001', 2, 1, now() - interval '91 days', now()),
  ('e0000000-0000-4000-8000-000000000018', 'b0000000-0000-4000-8000-000000000001', 'Strip 1', now() + interval '5 hours', NULL, NULL, NULL, 180, 15, 0, 'upcoming', 'd0000000-0000-4000-8000-000000000033', 'd0000000-0000-4000-8000-000000000044', NULL, 'f0000000-0000-4000-8000-000000000003', 8, 1, now() - interval '1 day', now()),
  ('e0000000-0000-4000-8000-000000000019', 'b0000000-0000-4000-8000-000000000001', 'Strip 2', now() + interval '5 hours', NULL, NULL, NULL, 180, 15, 0, 'upcoming', 'd0000000-0000-4000-8000-000000000036', 'd0000000-0000-4000-8000-000000000042', NULL, 'f0000000-0000-4000-8000-000000000003', 8, 2, now() - interval '1 day', now()),
  ('e0000000-0000-4000-8000-000000000020', 'b0000000-0000-4000-8000-000000000001', 'Strip 3', now() + interval '5 hours', NULL, NULL, NULL, 180, 15, 0, 'upcoming', 'd0000000-0000-4000-8000-000000000034', 'd0000000-0000-4000-8000-000000000035', NULL, 'f0000000-0000-4000-8000-000000000003', 8, 3, now() - interval '1 day', now()),
  ('e0000000-0000-4000-8000-000000000021', 'b0000000-0000-4000-8000-000000000001', 'Strip 4', now() + interval '5 hours', NULL, NULL, NULL, 180, 15, 0, 'upcoming', 'd0000000-0000-4000-8000-000000000038', 'd0000000-0000-4000-8000-000000000040', NULL, 'f0000000-0000-4000-8000-000000000003', 8, 4, now() - interval '1 day', now())
ON CONFLICT DO NOTHING;

-- Touches for every finished bout and for Maya's live bout against Diego, where one touch
-- was revoked so replay has something to show. Each winner reaches the target on the last touch.
INSERT INTO scorings (id, created_by, points, competitor_id, bout_id, revoked_at, revoked_by, created_at, updated_at) VALUES
  (1,  'a0000000-0000-4000-8000-000000000002', 1, 'd0000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-000000000001', NULL,                          NULL,                                   now() - interval '179 minutes', now() - interval '179 minutes'),
  (2,  'a0000000-0000-4000-8000-000000000002', 1, 'd0000000-0000-4000-8000-000000000002', 'e0000000-0000-4000-8000-000000000001', NULL,                          NULL,                                   now() - interval '178 minutes', now() - interval '178 minutes'),
  (3,  'a0000000-0000-4000-8000-000000000002', 1, 'd0000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-000000000001', NULL,                          NULL,                                   now() - interval '177 minutes', now() - interval '177 minutes'),
  (4,  'a0000000-0000-4000-8000-000000000002', 1, 'd0000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-000000000001', NULL,                          NULL,                                   now() - interval '175 minutes', now() - interval '175 minutes'),
  (5,  'a0000000-0000-4000-8000-000000000002', 1, 'd0000000-0000-4000-8000-000000000002', 'e0000000-0000-4000-8000-000000000001', NULL,                          NULL,                                   now() - interval '174 minutes', now() - interval '174 minutes'),
  (6,  'a0000000-0000-4000-8000-000000000002', 1, 'd0000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-000000000001', NULL,                          NULL,                                   now() - interval '172 minutes', now() - interval '172 minutes'),
  (7,  'a0000000-0000-4000-8000-000000000002', 1, 'd0000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-000000000001', NULL,                          NULL,                                   now() - interval '171 minutes', now() - interval '171 minutes'),
  (8,  'a0000000-0000-4000-8000-000000000002', 1, 'd0000000-0000-4000-8000-000000000004', 'e0000000-0000-4000-8000-000000000005', NULL,                          NULL,                                   now() - interval '4 minutes',   now() - interval '4 minutes'),
  (9,  'a0000000-0000-4000-8000-000000000002', 1, 'd0000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-000000000005', NULL,                          NULL,                                   now() - interval '3 minutes',   now() - interval '3 minutes'),
  (10, 'a0000000-0000-4000-8000-000000000002', 1, 'd0000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-000000000005', now() - interval '2 minutes', 'a0000000-0000-4000-8000-000000000002', now() - interval '150 seconds', now() - interval '2 minutes'),
  (11, 'a0000000-0000-4000-8000-000000000002', 1, 'd0000000-0000-4000-8000-000000000004', 'e0000000-0000-4000-8000-000000000005', NULL,                          NULL,                                   now() - interval '1 minute',    now() - interval '1 minute'),
  (12, 'a0000000-0000-4000-8000-000000000002', 1, 'd0000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-000000000005', NULL,                          NULL,                                   now() - interval '30 seconds',  now() - interval '30 seconds'),
  (13, 'a0000000-0000-4000-8000-000000000002', 1, 'd0000000-0000-4000-8000-000000000004', 'e0000000-0000-4000-8000-000000000002', NULL, NULL, now() - interval '165 minutes' + interval '66 seconds', now() - interval '165 minutes' + interval '66 seconds'),
  (14, 'a0000000-0000-4000-8000-000000000002', 1, 'd0000000-0000-4000-8000-000000000003', 'e0000000-0000-4000-8000-000000000002', NULL, NULL, now() - interval '165 minutes' + interval '132 seconds', now() - interval '165 minutes' + interval '132 seconds'),
  (15, 'a0000000-0000-4000-8000-000000000002', 1, 'd0000000-0000-4000-8000-000000000004', 'e0000000-0000-4000-8000-000000000002', NULL, NULL, now() - interval '165 minutes' + interval '198 seconds', now() - interval '165 minutes' + interval '198 seconds'),
  (16, 'a0000000-0000-4000-8000-000000000002', 1, 'd0000000-0000-4000-8000-000000000003', 'e0000000-0000-4000-8000-000000000002', NULL, NULL, now() - interval '165 minutes' + interval '264 seconds', now() - interval '165 minutes' + interval '264 seconds'),
  (17, 'a0000000-0000-4000-8000-000000000002', 1, 'd0000000-0000-4000-8000-000000000004', 'e0000000-0000-4000-8000-000000000002', NULL, NULL, now() - interval '165 minutes' + interval '330 seconds', now() - interval '165 minutes' + interval '330 seconds'),
  (18, 'a0000000-0000-4000-8000-000000000002', 1, 'd0000000-0000-4000-8000-000000000003', 'e0000000-0000-4000-8000-000000000002', NULL, NULL, now() - interval '165 minutes' + interval '396 seconds', now() - interval '165 minutes' + interval '396 seconds'),
  (19, 'a0000000-0000-4000-8000-000000000002', 1, 'd0000000-0000-4000-8000-000000000003', 'e0000000-0000-4000-8000-000000000002', NULL, NULL, now() - interval '165 minutes' + interval '462 seconds', now() - interval '165 minutes' + interval '462 seconds'),
  (20, 'a0000000-0000-4000-8000-000000000002', 1, 'd0000000-0000-4000-8000-000000000003', 'e0000000-0000-4000-8000-000000000002', NULL, NULL, now() - interval '165 minutes' + interval '528 seconds', now() - interval '165 minutes' + interval '528 seconds'),
  (21, 'a0000000-0000-4000-8000-000000000002', 1, 'd0000000-0000-4000-8000-000000000003', 'e0000000-0000-4000-8000-000000000003', NULL, NULL, now() - interval '150 minutes' + interval '60 seconds', now() - interval '150 minutes' + interval '60 seconds'),
  (22, 'a0000000-0000-4000-8000-000000000002', 1, 'd0000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-000000000003', NULL, NULL, now() - interval '150 minutes' + interval '120 seconds', now() - interval '150 minutes' + interval '120 seconds'),
  (23, 'a0000000-0000-4000-8000-000000000002', 1, 'd0000000-0000-4000-8000-000000000003', 'e0000000-0000-4000-8000-000000000003', NULL, NULL, now() - interval '150 minutes' + interval '180 seconds', now() - interval '150 minutes' + interval '180 seconds'),
  (24, 'a0000000-0000-4000-8000-000000000002', 1, 'd0000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-000000000003', NULL, NULL, now() - interval '150 minutes' + interval '240 seconds', now() - interval '150 minutes' + interval '240 seconds'),
  (25, 'a0000000-0000-4000-8000-000000000002', 1, 'd0000000-0000-4000-8000-000000000003', 'e0000000-0000-4000-8000-000000000003', NULL, NULL, now() - interval '150 minutes' + interval '300 seconds', now() - interval '150 minutes' + interval '300 seconds'),
  (26, 'a0000000-0000-4000-8000-000000000002', 1, 'd0000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-000000000003', NULL, NULL, now() - interval '150 minutes' + interval '360 seconds', now() - interval '150 minutes' + interval '360 seconds'),
  (27, 'a0000000-0000-4000-8000-000000000002', 1, 'd0000000-0000-4000-8000-000000000003', 'e0000000-0000-4000-8000-000000000003', NULL, NULL, now() - interval '150 minutes' + interval '420 seconds', now() - interval '150 minutes' + interval '420 seconds'),
  (28, 'a0000000-0000-4000-8000-000000000002', 1, 'd0000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-000000000003', NULL, NULL, now() - interval '150 minutes' + interval '480 seconds', now() - interval '150 minutes' + interval '480 seconds'),
  (29, 'a0000000-0000-4000-8000-000000000002', 1, 'd0000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-000000000003', NULL, NULL, now() - interval '150 minutes' + interval '540 seconds', now() - interval '150 minutes' + interval '540 seconds'),
  (30, 'a0000000-0000-4000-8000-000000000002', 1, 'd0000000-0000-4000-8000-000000000002', 'e0000000-0000-4000-8000-000000000004', NULL, NULL, now() - interval '135 minutes' + interval '75 seconds', now() - interval '135 minutes' + interval '75 seconds'),
  (31, 'a0000000-0000-4000-8000-000000000002', 1, 'd0000000-0000-4000-8000-000000000004', 'e0000000-0000-4000-8000-000000000004', NULL, NULL, now() - interval '135 minutes' + interval '150 seconds', now() - interval '135 minutes' + interval '150 seconds'),
  (32, 'a0000000-0000-4000-8000-000000000002', 1, 'd0000000-0000-4000-8000-000000000004', 'e0000000-0000-4000-8000-000000000004', NULL, NULL, now() - interval '135 minutes' + interval '225 seconds', now() - interval '135 minutes' + interval '225 seconds'),
  (33, 'a0000000-0000-4000-8000-000000000002', 1, 'd0000000-0000-4000-8000-000000000002', 'e0000000-0000-4000-8000-000000000004', NULL, NULL, now() - interval '135 minutes' + interval '300 seconds', now() - interval '135 minutes' + interval '300 seconds'),
  (34, 'a0000000-0000-4000-8000-000000000002', 1, 'd0000000-0000-4000-8000-000000000004', 'e0000000-0000-4000-8000-000000000004', NULL, NULL, now() - interval '135 minutes' + interval '375 seconds', now() - interval '135 minutes' + interval '375 seconds'),
  (35, 'a0000000-0000-4000-8000-000000000002', 1, 'd0000000-0000-4000-8000-000000000004', 'e0000000-0000-4000-8000-000000000004', NULL, NULL, now() - interval '135 minutes' + interval '450 seconds', now() - interval '135 minutes' + interval '450 seconds'),
  (36, 'a0000000-0000-4000-8000-000000000002', 1, 'd0000000-0000-4000-8000-000000000004', 'e0000000-0000-4000-8000-000000000004', NULL, NULL, now() - interval '135 minutes' + interval '525 seconds', now() - interval '135 minutes' + interval '525 seconds'),
  (37, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000006', 'e0000000-0000-4000-8000-000000000007', NULL, NULL, now() - interval '3 hours' + interval '85 seconds', now() - interval '3 hours' + interval '85 seconds'),
  (38, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000005', 'e0000000-0000-4000-8000-000000000007', NULL, NULL, now() - interval '3 hours' + interval '170 seconds', now() - interval '3 hours' + interval '170 seconds'),
  (39, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000005', 'e0000000-0000-4000-8000-000000000007', NULL, NULL, now() - interval '3 hours' + interval '255 seconds', now() - interval '3 hours' + interval '255 seconds'),
  (40, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000005', 'e0000000-0000-4000-8000-000000000007', NULL, NULL, now() - interval '3 hours' + interval '340 seconds', now() - interval '3 hours' + interval '340 seconds'),
  (41, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000005', 'e0000000-0000-4000-8000-000000000007', NULL, NULL, now() - interval '3 hours' + interval '425 seconds', now() - interval '3 hours' + interval '425 seconds'),
  (42, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000005', 'e0000000-0000-4000-8000-000000000007', NULL, NULL, now() - interval '3 hours' + interval '510 seconds', now() - interval '3 hours' + interval '510 seconds'),
  (43, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000007', 'e0000000-0000-4000-8000-000000000008', NULL, NULL, now() - interval '165 minutes' + interval '60 seconds', now() - interval '165 minutes' + interval '60 seconds'),
  (44, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000008', 'e0000000-0000-4000-8000-000000000008', NULL, NULL, now() - interval '165 minutes' + interval '120 seconds', now() - interval '165 minutes' + interval '120 seconds'),
  (45, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000007', 'e0000000-0000-4000-8000-000000000008', NULL, NULL, now() - interval '165 minutes' + interval '180 seconds', now() - interval '165 minutes' + interval '180 seconds'),
  (46, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000008', 'e0000000-0000-4000-8000-000000000008', NULL, NULL, now() - interval '165 minutes' + interval '240 seconds', now() - interval '165 minutes' + interval '240 seconds'),
  (47, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000007', 'e0000000-0000-4000-8000-000000000008', NULL, NULL, now() - interval '165 minutes' + interval '300 seconds', now() - interval '165 minutes' + interval '300 seconds'),
  (48, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000008', 'e0000000-0000-4000-8000-000000000008', NULL, NULL, now() - interval '165 minutes' + interval '360 seconds', now() - interval '165 minutes' + interval '360 seconds'),
  (49, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000007', 'e0000000-0000-4000-8000-000000000008', NULL, NULL, now() - interval '165 minutes' + interval '420 seconds', now() - interval '165 minutes' + interval '420 seconds'),
  (50, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000008', 'e0000000-0000-4000-8000-000000000008', NULL, NULL, now() - interval '165 minutes' + interval '480 seconds', now() - interval '165 minutes' + interval '480 seconds'),
  (51, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000008', 'e0000000-0000-4000-8000-000000000008', NULL, NULL, now() - interval '165 minutes' + interval '540 seconds', now() - interval '165 minutes' + interval '540 seconds'),
  (52, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000014', 'e0000000-0000-4000-8000-000000000015', NULL, NULL, now() - interval '90 days' + interval '5 hours' + interval '44 seconds', now() - interval '90 days' + interval '5 hours' + interval '44 seconds'),
  (53, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000013', 'e0000000-0000-4000-8000-000000000015', NULL, NULL, now() - interval '90 days' + interval '5 hours' + interval '88 seconds', now() - interval '90 days' + interval '5 hours' + interval '88 seconds'),
  (54, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000014', 'e0000000-0000-4000-8000-000000000015', NULL, NULL, now() - interval '90 days' + interval '5 hours' + interval '132 seconds', now() - interval '90 days' + interval '5 hours' + interval '132 seconds'),
  (55, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000013', 'e0000000-0000-4000-8000-000000000015', NULL, NULL, now() - interval '90 days' + interval '5 hours' + interval '176 seconds', now() - interval '90 days' + interval '5 hours' + interval '176 seconds'),
  (56, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000014', 'e0000000-0000-4000-8000-000000000015', NULL, NULL, now() - interval '90 days' + interval '5 hours' + interval '220 seconds', now() - interval '90 days' + interval '5 hours' + interval '220 seconds'),
  (57, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000013', 'e0000000-0000-4000-8000-000000000015', NULL, NULL, now() - interval '90 days' + interval '5 hours' + interval '264 seconds', now() - interval '90 days' + interval '5 hours' + interval '264 seconds'),
  (58, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000014', 'e0000000-0000-4000-8000-000000000015', NULL, NULL, now() - interval '90 days' + interval '5 hours' + interval '308 seconds', now() - interval '90 days' + interval '5 hours' + interval '308 seconds'),
  (59, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000013', 'e0000000-0000-4000-8000-000000000015', NULL, NULL, now() - interval '90 days' + interval '5 hours' + interval '352 seconds', now() - interval '90 days' + interval '5 hours' + interval '352 seconds'),
  (60, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000013', 'e0000000-0000-4000-8000-000000000015', NULL, NULL, now() - interval '90 days' + interval '5 hours' + interval '396 seconds', now() - interval '90 days' + interval '5 hours' + interval '396 seconds'),
  (61, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000014', 'e0000000-0000-4000-8000-000000000015', NULL, NULL, now() - interval '90 days' + interval '5 hours' + interval '440 seconds', now() - interval '90 days' + interval '5 hours' + interval '440 seconds'),
  (62, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000013', 'e0000000-0000-4000-8000-000000000015', NULL, NULL, now() - interval '90 days' + interval '5 hours' + interval '484 seconds', now() - interval '90 days' + interval '5 hours' + interval '484 seconds'),
  (63, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000014', 'e0000000-0000-4000-8000-000000000015', NULL, NULL, now() - interval '90 days' + interval '5 hours' + interval '528 seconds', now() - interval '90 days' + interval '5 hours' + interval '528 seconds'),
  (64, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000013', 'e0000000-0000-4000-8000-000000000015', NULL, NULL, now() - interval '90 days' + interval '5 hours' + interval '572 seconds', now() - interval '90 days' + interval '5 hours' + interval '572 seconds'),
  (65, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000014', 'e0000000-0000-4000-8000-000000000015', NULL, NULL, now() - interval '90 days' + interval '5 hours' + interval '616 seconds', now() - interval '90 days' + interval '5 hours' + interval '616 seconds'),
  (66, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000013', 'e0000000-0000-4000-8000-000000000015', NULL, NULL, now() - interval '90 days' + interval '5 hours' + interval '660 seconds', now() - interval '90 days' + interval '5 hours' + interval '660 seconds'),
  (67, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000014', 'e0000000-0000-4000-8000-000000000015', NULL, NULL, now() - interval '90 days' + interval '5 hours' + interval '704 seconds', now() - interval '90 days' + interval '5 hours' + interval '704 seconds'),
  (68, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000013', 'e0000000-0000-4000-8000-000000000015', NULL, NULL, now() - interval '90 days' + interval '5 hours' + interval '748 seconds', now() - interval '90 days' + interval '5 hours' + interval '748 seconds'),
  (69, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000013', 'e0000000-0000-4000-8000-000000000015', NULL, NULL, now() - interval '90 days' + interval '5 hours' + interval '792 seconds', now() - interval '90 days' + interval '5 hours' + interval '792 seconds'),
  (70, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000014', 'e0000000-0000-4000-8000-000000000015', NULL, NULL, now() - interval '90 days' + interval '5 hours' + interval '836 seconds', now() - interval '90 days' + interval '5 hours' + interval '836 seconds'),
  (71, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000013', 'e0000000-0000-4000-8000-000000000015', NULL, NULL, now() - interval '90 days' + interval '5 hours' + interval '880 seconds', now() - interval '90 days' + interval '5 hours' + interval '880 seconds'),
  (72, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000014', 'e0000000-0000-4000-8000-000000000015', NULL, NULL, now() - interval '90 days' + interval '5 hours' + interval '924 seconds', now() - interval '90 days' + interval '5 hours' + interval '924 seconds'),
  (73, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000013', 'e0000000-0000-4000-8000-000000000015', NULL, NULL, now() - interval '90 days' + interval '5 hours' + interval '968 seconds', now() - interval '90 days' + interval '5 hours' + interval '968 seconds'),
  (74, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000014', 'e0000000-0000-4000-8000-000000000015', NULL, NULL, now() - interval '90 days' + interval '5 hours' + interval '1012 seconds', now() - interval '90 days' + interval '5 hours' + interval '1012 seconds'),
  (75, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000013', 'e0000000-0000-4000-8000-000000000015', NULL, NULL, now() - interval '90 days' + interval '5 hours' + interval '1056 seconds', now() - interval '90 days' + interval '5 hours' + interval '1056 seconds'),
  (76, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000013', 'e0000000-0000-4000-8000-000000000015', NULL, NULL, now() - interval '90 days' + interval '5 hours' + interval '1100 seconds', now() - interval '90 days' + interval '5 hours' + interval '1100 seconds'),
  (77, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000013', 'e0000000-0000-4000-8000-000000000015', NULL, NULL, now() - interval '90 days' + interval '5 hours' + interval '1144 seconds', now() - interval '90 days' + interval '5 hours' + interval '1144 seconds'),
  (78, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000016', 'e0000000-0000-4000-8000-000000000016', NULL, NULL, now() - interval '90 days' + interval '5 hours' + interval '51 seconds', now() - interval '90 days' + interval '5 hours' + interval '51 seconds'),
  (79, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000015', 'e0000000-0000-4000-8000-000000000016', NULL, NULL, now() - interval '90 days' + interval '5 hours' + interval '102 seconds', now() - interval '90 days' + interval '5 hours' + interval '102 seconds'),
  (80, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000016', 'e0000000-0000-4000-8000-000000000016', NULL, NULL, now() - interval '90 days' + interval '5 hours' + interval '153 seconds', now() - interval '90 days' + interval '5 hours' + interval '153 seconds'),
  (81, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000015', 'e0000000-0000-4000-8000-000000000016', NULL, NULL, now() - interval '90 days' + interval '5 hours' + interval '204 seconds', now() - interval '90 days' + interval '5 hours' + interval '204 seconds'),
  (82, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000016', 'e0000000-0000-4000-8000-000000000016', NULL, NULL, now() - interval '90 days' + interval '5 hours' + interval '255 seconds', now() - interval '90 days' + interval '5 hours' + interval '255 seconds'),
  (83, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000015', 'e0000000-0000-4000-8000-000000000016', NULL, NULL, now() - interval '90 days' + interval '5 hours' + interval '306 seconds', now() - interval '90 days' + interval '5 hours' + interval '306 seconds'),
  (84, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000016', 'e0000000-0000-4000-8000-000000000016', NULL, NULL, now() - interval '90 days' + interval '5 hours' + interval '357 seconds', now() - interval '90 days' + interval '5 hours' + interval '357 seconds'),
  (85, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000015', 'e0000000-0000-4000-8000-000000000016', NULL, NULL, now() - interval '90 days' + interval '5 hours' + interval '408 seconds', now() - interval '90 days' + interval '5 hours' + interval '408 seconds'),
  (86, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000016', 'e0000000-0000-4000-8000-000000000016', NULL, NULL, now() - interval '90 days' + interval '5 hours' + interval '459 seconds', now() - interval '90 days' + interval '5 hours' + interval '459 seconds'),
  (87, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000015', 'e0000000-0000-4000-8000-000000000016', NULL, NULL, now() - interval '90 days' + interval '5 hours' + interval '510 seconds', now() - interval '90 days' + interval '5 hours' + interval '510 seconds'),
  (88, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000016', 'e0000000-0000-4000-8000-000000000016', NULL, NULL, now() - interval '90 days' + interval '5 hours' + interval '561 seconds', now() - interval '90 days' + interval '5 hours' + interval '561 seconds'),
  (89, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000015', 'e0000000-0000-4000-8000-000000000016', NULL, NULL, now() - interval '90 days' + interval '5 hours' + interval '612 seconds', now() - interval '90 days' + interval '5 hours' + interval '612 seconds'),
  (90, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000016', 'e0000000-0000-4000-8000-000000000016', NULL, NULL, now() - interval '90 days' + interval '5 hours' + interval '663 seconds', now() - interval '90 days' + interval '5 hours' + interval '663 seconds'),
  (91, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000015', 'e0000000-0000-4000-8000-000000000016', NULL, NULL, now() - interval '90 days' + interval '5 hours' + interval '714 seconds', now() - interval '90 days' + interval '5 hours' + interval '714 seconds'),
  (92, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000016', 'e0000000-0000-4000-8000-000000000016', NULL, NULL, now() - interval '90 days' + interval '5 hours' + interval '765 seconds', now() - interval '90 days' + interval '5 hours' + interval '765 seconds'),
  (93, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000015', 'e0000000-0000-4000-8000-000000000016', NULL, NULL, now() - interval '90 days' + interval '5 hours' + interval '816 seconds', now() - interval '90 days' + interval '5 hours' + interval '816 seconds'),
  (94, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000016', 'e0000000-0000-4000-8000-000000000016', NULL, NULL, now() - interval '90 days' + interval '5 hours' + interval '867 seconds', now() - interval '90 days' + interval '5 hours' + interval '867 seconds'),
  (95, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000015', 'e0000000-0000-4000-8000-000000000016', NULL, NULL, now() - interval '90 days' + interval '5 hours' + interval '918 seconds', now() - interval '90 days' + interval '5 hours' + interval '918 seconds'),
  (96, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000016', 'e0000000-0000-4000-8000-000000000016', NULL, NULL, now() - interval '90 days' + interval '5 hours' + interval '969 seconds', now() - interval '90 days' + interval '5 hours' + interval '969 seconds'),
  (97, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000015', 'e0000000-0000-4000-8000-000000000016', NULL, NULL, now() - interval '90 days' + interval '5 hours' + interval '1020 seconds', now() - interval '90 days' + interval '5 hours' + interval '1020 seconds'),
  (98, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000016', 'e0000000-0000-4000-8000-000000000016', NULL, NULL, now() - interval '90 days' + interval '5 hours' + interval '1071 seconds', now() - interval '90 days' + interval '5 hours' + interval '1071 seconds'),
  (99, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000015', 'e0000000-0000-4000-8000-000000000016', NULL, NULL, now() - interval '90 days' + interval '5 hours' + interval '1122 seconds', now() - interval '90 days' + interval '5 hours' + interval '1122 seconds'),
  (100, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000016', 'e0000000-0000-4000-8000-000000000016', NULL, NULL, now() - interval '90 days' + interval '5 hours' + interval '1173 seconds', now() - interval '90 days' + interval '5 hours' + interval '1173 seconds'),
  (101, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000015', 'e0000000-0000-4000-8000-000000000016', NULL, NULL, now() - interval '90 days' + interval '5 hours' + interval '1224 seconds', now() - interval '90 days' + interval '5 hours' + interval '1224 seconds'),
  (102, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000016', 'e0000000-0000-4000-8000-000000000016', NULL, NULL, now() - interval '90 days' + interval '5 hours' + interval '1275 seconds', now() - interval '90 days' + interval '5 hours' + interval '1275 seconds'),
  (103, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000015', 'e0000000-0000-4000-8000-000000000016', NULL, NULL, now() - interval '90 days' + interval '5 hours' + interval '1326 seconds', now() - interval '90 days' + interval '5 hours' + interval '1326 seconds'),
  (104, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000015', 'e0000000-0000-4000-8000-000000000016', NULL, NULL, now() - interval '90 days' + interval '5 hours' + interval '1377 seconds', now() - interval '90 days' + interval '5 hours' + interval '1377 seconds'),
  (105, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000015', 'e0000000-0000-4000-8000-000000000016', NULL, NULL, now() - interval '90 days' + interval '5 hours' + interval '1428 seconds', now() - interval '90 days' + interval '5 hours' + interval '1428 seconds'),
  (106, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000015', 'e0000000-0000-4000-8000-000000000017', NULL, NULL, now() - interval '90 days' + interval '7 hours' + interval '64 seconds', now() - interval '90 days' + interval '7 hours' + interval '64 seconds'),
  (107, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000013', 'e0000000-0000-4000-8000-000000000017', NULL, NULL, now() - interval '90 days' + interval '7 hours' + interval '128 seconds', now() - interval '90 days' + interval '7 hours' + interval '128 seconds'),
  (108, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000015', 'e0000000-0000-4000-8000-000000000017', NULL, NULL, now() - interval '90 days' + interval '7 hours' + interval '192 seconds', now() - interval '90 days' + interval '7 hours' + interval '192 seconds'),
  (109, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000013', 'e0000000-0000-4000-8000-000000000017', NULL, NULL, now() - interval '90 days' + interval '7 hours' + interval '256 seconds', now() - interval '90 days' + interval '7 hours' + interval '256 seconds'),
  (110, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000015', 'e0000000-0000-4000-8000-000000000017', NULL, NULL, now() - interval '90 days' + interval '7 hours' + interval '320 seconds', now() - interval '90 days' + interval '7 hours' + interval '320 seconds'),
  (111, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000013', 'e0000000-0000-4000-8000-000000000017', NULL, NULL, now() - interval '90 days' + interval '7 hours' + interval '384 seconds', now() - interval '90 days' + interval '7 hours' + interval '384 seconds'),
  (112, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000015', 'e0000000-0000-4000-8000-000000000017', NULL, NULL, now() - interval '90 days' + interval '7 hours' + interval '448 seconds', now() - interval '90 days' + interval '7 hours' + interval '448 seconds'),
  (113, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000013', 'e0000000-0000-4000-8000-000000000017', NULL, NULL, now() - interval '90 days' + interval '7 hours' + interval '512 seconds', now() - interval '90 days' + interval '7 hours' + interval '512 seconds'),
  (114, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000015', 'e0000000-0000-4000-8000-000000000017', NULL, NULL, now() - interval '90 days' + interval '7 hours' + interval '576 seconds', now() - interval '90 days' + interval '7 hours' + interval '576 seconds'),
  (115, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000013', 'e0000000-0000-4000-8000-000000000017', NULL, NULL, now() - interval '90 days' + interval '7 hours' + interval '640 seconds', now() - interval '90 days' + interval '7 hours' + interval '640 seconds'),
  (116, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000015', 'e0000000-0000-4000-8000-000000000017', NULL, NULL, now() - interval '90 days' + interval '7 hours' + interval '704 seconds', now() - interval '90 days' + interval '7 hours' + interval '704 seconds'),
  (117, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000013', 'e0000000-0000-4000-8000-000000000017', NULL, NULL, now() - interval '90 days' + interval '7 hours' + interval '768 seconds', now() - interval '90 days' + interval '7 hours' + interval '768 seconds'),
  (118, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000013', 'e0000000-0000-4000-8000-000000000017', NULL, NULL, now() - interval '90 days' + interval '7 hours' + interval '832 seconds', now() - interval '90 days' + interval '7 hours' + interval '832 seconds'),
  (119, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000015', 'e0000000-0000-4000-8000-000000000017', NULL, NULL, now() - interval '90 days' + interval '7 hours' + interval '896 seconds', now() - interval '90 days' + interval '7 hours' + interval '896 seconds'),
  (120, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000013', 'e0000000-0000-4000-8000-000000000017', NULL, NULL, now() - interval '90 days' + interval '7 hours' + interval '960 seconds', now() - interval '90 days' + interval '7 hours' + interval '960 seconds'),
  (121, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000015', 'e0000000-0000-4000-8000-000000000017', NULL, NULL, now() - interval '90 days' + interval '7 hours' + interval '1024 seconds', now() - interval '90 days' + interval '7 hours' + interval '1024 seconds'),
  (122, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000013', 'e0000000-0000-4000-8000-000000000017', NULL, NULL, now() - interval '90 days' + interval '7 hours' + interval '1088 seconds', now() - interval '90 days' + interval '7 hours' + interval '1088 seconds'),
  (123, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000015', 'e0000000-0000-4000-8000-000000000017', NULL, NULL, now() - interval '90 days' + interval '7 hours' + interval '1152 seconds', now() - interval '90 days' + interval '7 hours' + interval '1152 seconds'),
  (124, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000013', 'e0000000-0000-4000-8000-000000000017', NULL, NULL, now() - interval '90 days' + interval '7 hours' + interval '1216 seconds', now() - interval '90 days' + interval '7 hours' + interval '1216 seconds'),
  (125, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000015', 'e0000000-0000-4000-8000-000000000017', NULL, NULL, now() - interval '90 days' + interval '7 hours' + interval '1280 seconds', now() - interval '90 days' + interval '7 hours' + interval '1280 seconds'),
  (126, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000013', 'e0000000-0000-4000-8000-000000000017', NULL, NULL, now() - interval '90 days' + interval '7 hours' + interval '1344 seconds', now() - interval '90 days' + interval '7 hours' + interval '1344 seconds'),
  (127, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000015', 'e0000000-0000-4000-8000-000000000017', NULL, NULL, now() - interval '90 days' + interval '7 hours' + interval '1408 seconds', now() - interval '90 days' + interval '7 hours' + interval '1408 seconds'),
  (128, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000013', 'e0000000-0000-4000-8000-000000000017', NULL, NULL, now() - interval '90 days' + interval '7 hours' + interval '1472 seconds', now() - interval '90 days' + interval '7 hours' + interval '1472 seconds'),
  (129, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000015', 'e0000000-0000-4000-8000-000000000017', NULL, NULL, now() - interval '90 days' + interval '7 hours' + interval '1536 seconds', now() - interval '90 days' + interval '7 hours' + interval '1536 seconds'),
  (130, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000013', 'e0000000-0000-4000-8000-000000000017', NULL, NULL, now() - interval '90 days' + interval '7 hours' + interval '1600 seconds', now() - interval '90 days' + interval '7 hours' + interval '1600 seconds'),
  (131, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000013', 'e0000000-0000-4000-8000-000000000017', NULL, NULL, now() - interval '90 days' + interval '7 hours' + interval '1664 seconds', now() - interval '90 days' + interval '7 hours' + interval '1664 seconds'),
  (132, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000013', 'e0000000-0000-4000-8000-000000000017', NULL, NULL, now() - interval '90 days' + interval '7 hours' + interval '1728 seconds', now() - interval '90 days' + interval '7 hours' + interval '1728 seconds')
ON CONFLICT DO NOTHING;

-- Infinite-scroll fixtures, kept in Spring Regional so the counts the integration
-- tests read from Fall Open don't move: 24 referees and an event of 24 fencers from
-- 24 different clubs, each past one page of 20, so the Referees, Clubs and Fencers
-- lists all have a second page to load. Their ids start at 0x101, clear of the
-- sequential ids above, which local databases may already hold rows at.
INSERT INTO users (id, email, password, first_name, last_name, created_at, updated_at) VALUES
  ('a0000000-0000-4000-8000-000000000101', 'avery.brooks@boutline.dev', '$2a$10$DOaE.gxzhdP6pfsKK4XnDOyjjlI/1eb1yhikghBaU1m6kCu3AdqCq', 'Avery', 'Brooks', now(), now()),
  ('a0000000-0000-4000-8000-000000000102', 'bianca.rossi@boutline.dev', '$2a$10$DOaE.gxzhdP6pfsKK4XnDOyjjlI/1eb1yhikghBaU1m6kCu3AdqCq', 'Bianca', 'Rossi', now(), now()),
  ('a0000000-0000-4000-8000-000000000103', 'caleb.okafor@boutline.dev', '$2a$10$DOaE.gxzhdP6pfsKK4XnDOyjjlI/1eb1yhikghBaU1m6kCu3AdqCq', 'Caleb', 'Okafor', now(), now()),
  ('a0000000-0000-4000-8000-000000000104', 'dana.fischer@boutline.dev', '$2a$10$DOaE.gxzhdP6pfsKK4XnDOyjjlI/1eb1yhikghBaU1m6kCu3AdqCq', 'Dana', 'Fischer', now(), now()),
  ('a0000000-0000-4000-8000-000000000105', 'elijah.mensah@boutline.dev', '$2a$10$DOaE.gxzhdP6pfsKK4XnDOyjjlI/1eb1yhikghBaU1m6kCu3AdqCq', 'Elijah', 'Mensah', now(), now()),
  ('a0000000-0000-4000-8000-000000000106', 'farah.haddad@boutline.dev', '$2a$10$DOaE.gxzhdP6pfsKK4XnDOyjjlI/1eb1yhikghBaU1m6kCu3AdqCq', 'Farah', 'Haddad', now(), now()),
  ('a0000000-0000-4000-8000-000000000107', 'gabriel.silva@boutline.dev', '$2a$10$DOaE.gxzhdP6pfsKK4XnDOyjjlI/1eb1yhikghBaU1m6kCu3AdqCq', 'Gabriel', 'Silva', now(), now()),
  ('a0000000-0000-4000-8000-000000000108', 'hannah.kowalski@boutline.dev', '$2a$10$DOaE.gxzhdP6pfsKK4XnDOyjjlI/1eb1yhikghBaU1m6kCu3AdqCq', 'Hannah', 'Kowalski', now(), now()),
  ('a0000000-0000-4000-8000-000000000109', 'isaac.abramov@boutline.dev', '$2a$10$DOaE.gxzhdP6pfsKK4XnDOyjjlI/1eb1yhikghBaU1m6kCu3AdqCq', 'Isaac', 'Abramov', now(), now()),
  ('a0000000-0000-4000-8000-00000000010a', 'julia.moreau@boutline.dev', '$2a$10$DOaE.gxzhdP6pfsKK4XnDOyjjlI/1eb1yhikghBaU1m6kCu3AdqCq', 'Julia', 'Moreau', now(), now()),
  ('a0000000-0000-4000-8000-00000000010b', 'kofi.asante@boutline.dev', '$2a$10$DOaE.gxzhdP6pfsKK4XnDOyjjlI/1eb1yhikghBaU1m6kCu3AdqCq', 'Kofi', 'Asante', now(), now()),
  ('a0000000-0000-4000-8000-00000000010c', 'lena.novak@boutline.dev', '$2a$10$DOaE.gxzhdP6pfsKK4XnDOyjjlI/1eb1yhikghBaU1m6kCu3AdqCq', 'Lena', 'Novak', now(), now()),
  ('a0000000-0000-4000-8000-00000000010d', 'marco.bianchi@boutline.dev', '$2a$10$DOaE.gxzhdP6pfsKK4XnDOyjjlI/1eb1yhikghBaU1m6kCu3AdqCq', 'Marco', 'Bianchi', now(), now()),
  ('a0000000-0000-4000-8000-00000000010e', 'nadia.petrova@boutline.dev', '$2a$10$DOaE.gxzhdP6pfsKK4XnDOyjjlI/1eb1yhikghBaU1m6kCu3AdqCq', 'Nadia', 'Petrova', now(), now()),
  ('a0000000-0000-4000-8000-00000000010f', 'omar.farouk@boutline.dev', '$2a$10$DOaE.gxzhdP6pfsKK4XnDOyjjlI/1eb1yhikghBaU1m6kCu3AdqCq', 'Omar', 'Farouk', now(), now()),
  ('a0000000-0000-4000-8000-000000000110', 'paige.sullivan@boutline.dev', '$2a$10$DOaE.gxzhdP6pfsKK4XnDOyjjlI/1eb1yhikghBaU1m6kCu3AdqCq', 'Paige', 'Sullivan', now(), now()),
  ('a0000000-0000-4000-8000-000000000111', 'quentin.laurent@boutline.dev', '$2a$10$DOaE.gxzhdP6pfsKK4XnDOyjjlI/1eb1yhikghBaU1m6kCu3AdqCq', 'Quentin', 'Laurent', now(), now()),
  ('a0000000-0000-4000-8000-000000000112', 'rosa.delgado@boutline.dev', '$2a$10$DOaE.gxzhdP6pfsKK4XnDOyjjlI/1eb1yhikghBaU1m6kCu3AdqCq', 'Rosa', 'Delgado', now(), now()),
  ('a0000000-0000-4000-8000-000000000113', 'simon.berg@boutline.dev', '$2a$10$DOaE.gxzhdP6pfsKK4XnDOyjjlI/1eb1yhikghBaU1m6kCu3AdqCq', 'Simon', 'Berg', now(), now()),
  ('a0000000-0000-4000-8000-000000000114', 'tara.quinn@boutline.dev', '$2a$10$DOaE.gxzhdP6pfsKK4XnDOyjjlI/1eb1yhikghBaU1m6kCu3AdqCq', 'Tara', 'Quinn', now(), now()),
  ('a0000000-0000-4000-8000-000000000115', 'umar.siddiqui@boutline.dev', '$2a$10$DOaE.gxzhdP6pfsKK4XnDOyjjlI/1eb1yhikghBaU1m6kCu3AdqCq', 'Umar', 'Siddiqui', now(), now()),
  ('a0000000-0000-4000-8000-000000000116', 'vera.lindqvist@boutline.dev', '$2a$10$DOaE.gxzhdP6pfsKK4XnDOyjjlI/1eb1yhikghBaU1m6kCu3AdqCq', 'Vera', 'Lindqvist', now(), now()),
  ('a0000000-0000-4000-8000-000000000117', 'wes.harper@boutline.dev', '$2a$10$DOaE.gxzhdP6pfsKK4XnDOyjjlI/1eb1yhikghBaU1m6kCu3AdqCq', 'Wes', 'Harper', now(), now()),
  ('a0000000-0000-4000-8000-000000000118', 'yara.costa@boutline.dev', '$2a$10$DOaE.gxzhdP6pfsKK4XnDOyjjlI/1eb1yhikghBaU1m6kCu3AdqCq', 'Yara', 'Costa', now(), now())
ON CONFLICT DO NOTHING;

INSERT INTO tournament_users (user_id, tournament_id, role, created_at, updated_at) VALUES
  ('a0000000-0000-4000-8000-000000000101', 'b0000000-0000-4000-8000-00000000001a', 'referee', now(), now()),
  ('a0000000-0000-4000-8000-000000000102', 'b0000000-0000-4000-8000-00000000001a', 'referee', now(), now()),
  ('a0000000-0000-4000-8000-000000000103', 'b0000000-0000-4000-8000-00000000001a', 'referee', now(), now()),
  ('a0000000-0000-4000-8000-000000000104', 'b0000000-0000-4000-8000-00000000001a', 'referee', now(), now()),
  ('a0000000-0000-4000-8000-000000000105', 'b0000000-0000-4000-8000-00000000001a', 'referee', now(), now()),
  ('a0000000-0000-4000-8000-000000000106', 'b0000000-0000-4000-8000-00000000001a', 'referee', now(), now()),
  ('a0000000-0000-4000-8000-000000000107', 'b0000000-0000-4000-8000-00000000001a', 'referee', now(), now()),
  ('a0000000-0000-4000-8000-000000000108', 'b0000000-0000-4000-8000-00000000001a', 'referee', now(), now()),
  ('a0000000-0000-4000-8000-000000000109', 'b0000000-0000-4000-8000-00000000001a', 'referee', now(), now()),
  ('a0000000-0000-4000-8000-00000000010a', 'b0000000-0000-4000-8000-00000000001a', 'referee', now(), now()),
  ('a0000000-0000-4000-8000-00000000010b', 'b0000000-0000-4000-8000-00000000001a', 'referee', now(), now()),
  ('a0000000-0000-4000-8000-00000000010c', 'b0000000-0000-4000-8000-00000000001a', 'referee', now(), now()),
  ('a0000000-0000-4000-8000-00000000010d', 'b0000000-0000-4000-8000-00000000001a', 'referee', now(), now()),
  ('a0000000-0000-4000-8000-00000000010e', 'b0000000-0000-4000-8000-00000000001a', 'referee', now(), now()),
  ('a0000000-0000-4000-8000-00000000010f', 'b0000000-0000-4000-8000-00000000001a', 'referee', now(), now()),
  ('a0000000-0000-4000-8000-000000000110', 'b0000000-0000-4000-8000-00000000001a', 'referee', now(), now()),
  ('a0000000-0000-4000-8000-000000000111', 'b0000000-0000-4000-8000-00000000001a', 'referee', now(), now()),
  ('a0000000-0000-4000-8000-000000000112', 'b0000000-0000-4000-8000-00000000001a', 'referee', now(), now()),
  ('a0000000-0000-4000-8000-000000000113', 'b0000000-0000-4000-8000-00000000001a', 'referee', now(), now()),
  ('a0000000-0000-4000-8000-000000000114', 'b0000000-0000-4000-8000-00000000001a', 'referee', now(), now()),
  ('a0000000-0000-4000-8000-000000000115', 'b0000000-0000-4000-8000-00000000001a', 'referee', now(), now()),
  ('a0000000-0000-4000-8000-000000000116', 'b0000000-0000-4000-8000-00000000001a', 'referee', now(), now()),
  ('a0000000-0000-4000-8000-000000000117', 'b0000000-0000-4000-8000-00000000001a', 'referee', now(), now()),
  ('a0000000-0000-4000-8000-000000000118', 'b0000000-0000-4000-8000-00000000001a', 'referee', now(), now())
ON CONFLICT DO NOTHING;

INSERT INTO events (id, tournament_id, name, status, start_time, started_at, completed_at, created_at, updated_at, weapon, age_category) VALUES
  ('c0000000-0000-4000-8000-000000000101', 'b0000000-0000-4000-8000-00000000001a', 'Open Sabre', 'upcoming', now() + interval '60 days', NULL, NULL, now() - interval '1 day', now(), 'sabre', 'open')
ON CONFLICT DO NOTHING;

INSERT INTO competitors (id, event_id, tournament_id, first_name, last_name, rating, team, gender, birthdate, division, created_at, updated_at, primary_club, secondary_club) VALUES
  ('d0000000-0000-4000-8000-000000000101', 'c0000000-0000-4000-8000-000000000101', 'b0000000-0000-4000-8000-00000000001a', 'Adrian', 'Vogel', 'A', 'Hudson Valley Fencers', 'M', '1990-01-10', 'Division I-A', now(), now(), 'Hudson Valley Fencers', NULL),
  ('d0000000-0000-4000-8000-000000000102', 'c0000000-0000-4000-8000-000000000101', 'b0000000-0000-4000-8000-00000000001a', 'Bella', 'Marchetti', 'B', 'Riverside Blades', 'F', '1991-02-11', 'Division I-A', now(), now(), 'Riverside Blades', NULL),
  ('d0000000-0000-4000-8000-000000000103', 'c0000000-0000-4000-8000-000000000101', 'b0000000-0000-4000-8000-00000000001a', 'Cyrus', 'Tehrani', 'C', 'Granite State Fencing', 'M', '1992-03-12', 'Division I (C & above)', now(), now(), 'Granite State Fencing', NULL),
  ('d0000000-0000-4000-8000-000000000104', 'c0000000-0000-4000-8000-000000000101', 'b0000000-0000-4000-8000-00000000001a', 'Delia', 'Ferreira', 'U', 'Ocean State Fencing', 'F', '1993-04-13', 'Unrated only', now(), now(), 'Ocean State Fencing', NULL),
  ('d0000000-0000-4000-8000-000000000105', 'c0000000-0000-4000-8000-000000000101', 'b0000000-0000-4000-8000-00000000001a', 'Emil', 'Strand', 'B', 'Green Mountain Fencing', 'M', '1994-05-14', 'Division I-A', now(), now(), 'Green Mountain Fencing', NULL),
  ('d0000000-0000-4000-8000-000000000106', 'c0000000-0000-4000-8000-000000000101', 'b0000000-0000-4000-8000-00000000001a', 'Fiona', 'Gallagher', 'A', 'Harbor City Fencing', 'F', '1995-06-15', 'Division I-A', now(), now(), 'Harbor City Fencing', NULL),
  ('d0000000-0000-4000-8000-000000000107', 'c0000000-0000-4000-8000-000000000101', 'b0000000-0000-4000-8000-00000000001a', 'Gideon', 'Weiss', 'D', 'Keystone Fencing Academy', 'M', '1996-07-16', 'Division III (D & under)', now(), now(), 'Keystone Fencing Academy', NULL),
  ('d0000000-0000-4000-8000-000000000108', 'c0000000-0000-4000-8000-000000000101', 'b0000000-0000-4000-8000-00000000001a', 'Ines', 'Carvalho', 'C', 'Liberty Fencing Club', 'F', '1997-08-17', 'Division I (C & above)', now(), now(), 'Liberty Fencing Club', NULL),
  ('d0000000-0000-4000-8000-000000000109', 'c0000000-0000-4000-8000-000000000101', 'b0000000-0000-4000-8000-00000000001a', 'Jonah', 'Pike', 'E', 'Pine Tree Fencing', 'M', '1998-09-18', 'E & under', now(), now(), 'Pine Tree Fencing', NULL),
  ('d0000000-0000-4000-8000-00000000010a', 'c0000000-0000-4000-8000-000000000101', 'b0000000-0000-4000-8000-00000000001a', 'Kira', 'Volkova', 'B', 'Empire Fencing Academy', 'F', '1999-10-19', 'Division I-A', now(), now(), 'Empire Fencing Academy', NULL),
  ('d0000000-0000-4000-8000-00000000010b', 'c0000000-0000-4000-8000-000000000101', 'b0000000-0000-4000-8000-00000000001a', 'Luca', 'Romano', 'A', 'Charles River Fencing', 'M', '2000-11-20', 'Division I-A', now(), now(), 'Charles River Fencing', NULL),
  ('d0000000-0000-4000-8000-00000000010c', 'c0000000-0000-4000-8000-000000000101', 'b0000000-0000-4000-8000-00000000001a', 'Mira', 'Shah', 'U', 'Narragansett Blades', 'F', '2001-12-21', 'Unrated only', now(), now(), 'Narragansett Blades', NULL),
  ('d0000000-0000-4000-8000-00000000010d', 'c0000000-0000-4000-8000-000000000101', 'b0000000-0000-4000-8000-00000000001a', 'Nico', 'Alvarez', 'C', 'Capital District Fencing', 'M', '2002-01-22', 'Division I (C & above)', now(), now(), 'Capital District Fencing', NULL),
  ('d0000000-0000-4000-8000-00000000010e', 'c0000000-0000-4000-8000-000000000101', 'b0000000-0000-4000-8000-00000000001a', 'Odette', 'Blanc', 'D', 'Brandywine Fencing', 'F', '2003-02-23', 'Division III (D & under)', now(), now(), 'Brandywine Fencing', NULL),
  ('d0000000-0000-4000-8000-00000000010f', 'c0000000-0000-4000-8000-000000000101', 'b0000000-0000-4000-8000-00000000001a', 'Pavel', 'Horak', 'B', 'Lehigh Valley Fencing', 'M', '2004-03-24', 'Division I-A', now(), now(), 'Lehigh Valley Fencing', NULL),
  ('d0000000-0000-4000-8000-000000000110', 'c0000000-0000-4000-8000-000000000101', 'b0000000-0000-4000-8000-00000000001a', 'Rhea', 'Kapoor', 'A', 'Long Island Fencing Center', 'F', '1990-04-25', 'Division I-A', now(), now(), 'Long Island Fencing Center', NULL),
  ('d0000000-0000-4000-8000-000000000111', 'c0000000-0000-4000-8000-000000000101', 'b0000000-0000-4000-8000-00000000001a', 'Stefan', 'Ilic', 'U', 'Mystic Fencing Club', 'M', '1991-05-26', 'Unrated only', now(), now(), 'Mystic Fencing Club', NULL),
  ('d0000000-0000-4000-8000-000000000112', 'c0000000-0000-4000-8000-000000000101', 'b0000000-0000-4000-8000-00000000001a', 'Talia', 'Ben-David', 'C', 'Cape Cod Fencing', 'F', '1992-06-27', 'Division I (C & above)', now(), now(), 'Cape Cod Fencing', NULL),
  ('d0000000-0000-4000-8000-000000000113', 'c0000000-0000-4000-8000-000000000101', 'b0000000-0000-4000-8000-00000000001a', 'Ulrich', 'Brandt', 'E', 'Merrimack Fencing', 'M', '1993-07-10', 'E & under', now(), now(), 'Merrimack Fencing', NULL),
  ('d0000000-0000-4000-8000-000000000114', 'c0000000-0000-4000-8000-000000000101', 'b0000000-0000-4000-8000-00000000001a', 'Valentina', 'Cruz', 'B', 'Chesapeake Fencing', 'F', '1994-08-11', 'Division I-A', now(), now(), 'Chesapeake Fencing', NULL),
  ('d0000000-0000-4000-8000-000000000115', 'c0000000-0000-4000-8000-000000000101', 'b0000000-0000-4000-8000-00000000001a', 'Wyatt', 'Holloway', 'D', 'Berkshire Fencing', 'M', '1995-09-12', 'Division III (D & under)', now(), now(), 'Berkshire Fencing', NULL),
  ('d0000000-0000-4000-8000-000000000116', 'c0000000-0000-4000-8000-000000000101', 'b0000000-0000-4000-8000-00000000001a', 'Ximena', 'Rojas', 'A', 'Garden State Fencing', 'F', '1996-10-13', 'Division I-A', now(), now(), 'Garden State Fencing', NULL),
  ('d0000000-0000-4000-8000-000000000117', 'c0000000-0000-4000-8000-000000000101', 'b0000000-0000-4000-8000-00000000001a', 'Yusuf', 'Demir', 'C', 'Adirondack Fencing', 'M', '1997-11-14', 'Division I (C & above)', now(), now(), 'Adirondack Fencing', NULL),
  ('d0000000-0000-4000-8000-000000000118', 'c0000000-0000-4000-8000-000000000101', 'b0000000-0000-4000-8000-00000000001a', 'Zoe', 'Lambert', 'U', 'Champlain Fencing', 'F', '1998-12-15', 'Unrated only', now(), now(), 'Champlain Fencing', NULL)
ON CONFLICT DO NOTHING;

-- Pooling infinite-scroll fixtures: Veteran Foil draws 70 fencers into 14 pools of five
-- ahead of the tournament, past one page of Pools (12) and one of Pool Results (50).
-- Generated, since each pool is a full round robin; n numbers the fencer from 0.
INSERT INTO events (id, tournament_id, name, status, start_time, started_at, completed_at, created_at, updated_at, weapon, age_category) VALUES
  ('c0000000-0000-4000-8000-000000000102', 'b0000000-0000-4000-8000-00000000001a', 'Veteran Foil', 'upcoming', now() + interval '60 days', NULL, NULL, now() - interval '1 day', now(), 'foil', 'veteran')
ON CONFLICT DO NOTHING;

INSERT INTO competitors (id, event_id, tournament_id, first_name, last_name, rating, team, gender, birthdate, division, created_at, updated_at, primary_club, secondary_club)
SELECT
  format('d0000000-0000-4000-8000-%s', lpad(to_hex(512 + n), 12, '0'))::uuid,
  'c0000000-0000-4000-8000-000000000102', 'b0000000-0000-4000-8000-00000000001a',
  (ARRAY['Aaron','Beatrix','Callum','Dora','Elias','Freya','Gustav','Hana','Ivo','Juno'])[n % 10 + 1],
  (ARRAY['Abbott','Brennan','Castillo','Dumont','Eriksen','Fontaine','Grieve'])[n % 7 + 1],
  (ARRAY['A','B','C','D','E','U'])[n % 6 + 1],
  (ARRAY['Bay State Fencing','Hartford Blades','Quinnipiac Fencing','Seacoast Fencing','Pioneer Valley Fencing'])[n % 5 + 1],
  CASE WHEN n % 2 = 0 THEN 'M' ELSE 'F' END,
  date '1970-01-01' + n * 97, 'Veteran', now(), now(),
  (ARRAY['Bay State Fencing','Hartford Blades','Quinnipiac Fencing','Seacoast Fencing','Pioneer Valley Fencing'])[n % 5 + 1], NULL
FROM generate_series(0, 69) AS n
ON CONFLICT DO NOTHING;

INSERT INTO pool_stages (id, event_id, max_competitor_per_pool, status, start_time, started_at, completed_at, created_at, updated_at) VALUES
  ('f0000000-0000-4000-8000-000000000101', 'c0000000-0000-4000-8000-000000000102', 5, 'upcoming', now() + interval '60 days', NULL, NULL, now() - interval '1 day', now())
ON CONFLICT DO NOTHING;

-- Referees are the Spring Regional fixtures above, one per pool.
INSERT INTO pools (id, pool_stage_id, number, strip, referee_id, start_time, started_at, completed_at, created_at, updated_at)
SELECT
  format('f1000000-0000-4000-8000-%s', lpad(to_hex(256 + p), 12, '0'))::uuid,
  'f0000000-0000-4000-8000-000000000101', p, 'Strip ' || p,
  format('a0000000-0000-4000-8000-%s', lpad(to_hex(256 + p), 12, '0'))::uuid,
  now() + interval '60 days', NULL, NULL, now() - interval '1 day', now()
FROM generate_series(1, 14) AS p
ON CONFLICT DO NOTHING;

-- Pool p holds fencers 5(p-1) to 5(p-1)+4; i and j are seats in it.
INSERT INTO bouts (id, tournament_id, location, start_time, started_at, completed_at, referee_id, time_limit_seconds, points_to_win, group_number, status, competitor_1_id, competitor_2_id, pool_id, direct_elimination_id, round_size, slot, created_at, updated_at)
SELECT
  format('e0000000-0000-4000-8000-%s', lpad(to_hex(4096 + (p - 1) * 10 + slot), 12, '0'))::uuid,
  'b0000000-0000-4000-8000-00000000001a', 'Strip ' || p, now() + interval '60 days' + (slot - 1) * interval '10 minutes', NULL, NULL,
  format('a0000000-0000-4000-8000-%s', lpad(to_hex(256 + p), 12, '0'))::uuid, 180, 5, p, 'upcoming',
  format('d0000000-0000-4000-8000-%s', lpad(to_hex(512 + (p - 1) * 5 + i), 12, '0'))::uuid,
  format('d0000000-0000-4000-8000-%s', lpad(to_hex(512 + (p - 1) * 5 + j), 12, '0'))::uuid,
  format('f1000000-0000-4000-8000-%s', lpad(to_hex(256 + p), 12, '0'))::uuid,
  NULL, NULL, slot, now() - interval '1 day', now()
FROM generate_series(1, 14) AS p,
  LATERAL (
    SELECT i, j, row_number() OVER (ORDER BY i, j)::int AS slot
    FROM generate_series(0, 4) AS i, generate_series(0, 4) AS j
    WHERE i < j
  ) AS pairs
ON CONFLICT DO NOTHING;

-- Harbor Cup is started with its pools drawn but nothing fenced, so Jordan can referee a
-- bout from the very first touch. Bouts have no referee yet, so any staff member can claim one.
INSERT INTO tournaments (id, name, visibility, code, status, created_by, start_time, started_at, completed_at, created_at, updated_at, city, country) VALUES
  ('b0000000-0000-4000-8000-00000000001b', 'Harbor Cup 2026', 'public', 'H8CPX4', 'active', 'a0000000-0000-4000-8000-000000000002', now() - interval '30 minutes', now() - interval '30 minutes', NULL, now() - interval '7 days', now(), 'Boston', 'US')
ON CONFLICT DO NOTHING;

INSERT INTO tournament_users (user_id, tournament_id, role, created_at, updated_at) VALUES
  ('a0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-00000000001b', 'admin', now(), now())
ON CONFLICT DO NOTHING;

INSERT INTO events (id, tournament_id, name, status, start_time, started_at, completed_at, created_at, updated_at, weapon, age_category) VALUES
  ('c0000000-0000-4000-8000-000000000201', 'b0000000-0000-4000-8000-00000000001b', 'Open Foil', 'active', now() - interval '30 minutes', now() - interval '30 minutes', NULL, now() - interval '7 days', now(), 'foil', 'open')
ON CONFLICT DO NOTHING;

INSERT INTO competitors (id, event_id, tournament_id, first_name, last_name, rating, team, gender, birthdate, division, created_at, updated_at, primary_club, secondary_club) VALUES
  ('d0000000-0000-4000-8000-000000000301', 'c0000000-0000-4000-8000-000000000201', 'b0000000-0000-4000-8000-00000000001b', 'Rafael', 'Ortega', 'A', 'Boston Fencing Club', 'M', '1996-05-02', 'Division I-A', now(), now(), 'Boston Fencing Club', NULL),
  ('d0000000-0000-4000-8000-000000000302', 'c0000000-0000-4000-8000-000000000201', 'b0000000-0000-4000-8000-00000000001b', 'Ingrid', 'Solberg', 'B', 'Cambridge FC', 'F', '1999-09-14', 'Division I-A', now(), now(), 'Cambridge FC', NULL),
  ('d0000000-0000-4000-8000-000000000303', 'c0000000-0000-4000-8000-000000000201', 'b0000000-0000-4000-8000-00000000001b', 'Kwame', 'Asante', 'C', 'Northeastern Fencing', 'M', '2001-02-20', 'Division I (C & above)', now(), now(), 'Northeastern Fencing', NULL),
  ('d0000000-0000-4000-8000-000000000304', 'c0000000-0000-4000-8000-000000000201', 'b0000000-0000-4000-8000-00000000001b', 'Lucia', 'Ferrari', 'U', '', 'F', '2004-07-11', 'Unrated only', now(), now(), NULL, NULL),
  ('d0000000-0000-4000-8000-000000000305', 'c0000000-0000-4000-8000-000000000201', 'b0000000-0000-4000-8000-00000000001b', 'Henrik', 'Dahl', 'A', 'Boston Fencing Club', 'M', '1994-12-08', 'Division I-A', now(), now(), 'Boston Fencing Club', NULL),
  ('d0000000-0000-4000-8000-000000000306', 'c0000000-0000-4000-8000-000000000201', 'b0000000-0000-4000-8000-00000000001b', 'Naomi', 'Brooks', 'B', 'Boston Fencing Club', 'F', '2000-03-27', 'Division I-A', now(), now(), 'Boston Fencing Club', NULL),
  ('d0000000-0000-4000-8000-000000000307', 'c0000000-0000-4000-8000-000000000201', 'b0000000-0000-4000-8000-00000000001b', 'Viktor', 'Ivanov', 'D', 'Cambridge FC', 'M', '2002-10-19', 'Division III (D & under)', now(), now(), 'Cambridge FC', NULL),
  ('d0000000-0000-4000-8000-000000000308', 'c0000000-0000-4000-8000-000000000201', 'b0000000-0000-4000-8000-00000000001b', 'Sana', 'Malik', 'E', 'Northeastern Fencing', 'F', '2003-06-05', 'E & under', now(), now(), 'Northeastern Fencing', NULL)
ON CONFLICT DO NOTHING;

INSERT INTO pool_stages (id, event_id, max_competitor_per_pool, status, start_time, started_at, completed_at, created_at, updated_at) VALUES
  ('f0000000-0000-4000-8000-000000000201', 'c0000000-0000-4000-8000-000000000201', 4, 'active', now() - interval '30 minutes', now() - interval '30 minutes', NULL, now() - interval '7 days', now())
ON CONFLICT DO NOTHING;

INSERT INTO pools (id, pool_stage_id, number, strip, referee_id, start_time, started_at, completed_at, created_at, updated_at) VALUES
  ('f1000000-0000-4000-8000-000000000201', 'f0000000-0000-4000-8000-000000000201', 1, 'Strip 1', NULL, now() - interval '30 minutes', now() - interval '30 minutes', NULL, now() - interval '1 hour', now()),
  ('f1000000-0000-4000-8000-000000000202', 'f0000000-0000-4000-8000-000000000201', 2, 'Strip 2', NULL, now() - interval '30 minutes', now() - interval '30 minutes', NULL, now() - interval '1 hour', now())
ON CONFLICT DO NOTHING;

-- Each pool's six round-robin bouts, in the same order as Fall Open's.
INSERT INTO bouts (id, tournament_id, location, start_time, started_at, completed_at, referee_id, time_limit_seconds, points_to_win, group_number, status, competitor_1_id, competitor_2_id, pool_id, direct_elimination_id, round_size, slot, created_at, updated_at) VALUES
  ('e0000000-0000-4000-8000-000000000201', 'b0000000-0000-4000-8000-00000000001b', 'Strip 1', now() + interval '5 minutes',  NULL, NULL, NULL, 180, 5, 1, 'upcoming', 'd0000000-0000-4000-8000-000000000301', 'd0000000-0000-4000-8000-000000000302', 'f1000000-0000-4000-8000-000000000201', NULL, NULL, 1, now() - interval '1 hour', now()),
  ('e0000000-0000-4000-8000-000000000202', 'b0000000-0000-4000-8000-00000000001b', 'Strip 1', now() + interval '20 minutes', NULL, NULL, NULL, 180, 5, 1, 'upcoming', 'd0000000-0000-4000-8000-000000000303', 'd0000000-0000-4000-8000-000000000304', 'f1000000-0000-4000-8000-000000000201', NULL, NULL, 2, now() - interval '1 hour', now()),
  ('e0000000-0000-4000-8000-000000000203', 'b0000000-0000-4000-8000-00000000001b', 'Strip 1', now() + interval '35 minutes', NULL, NULL, NULL, 180, 5, 1, 'upcoming', 'd0000000-0000-4000-8000-000000000301', 'd0000000-0000-4000-8000-000000000303', 'f1000000-0000-4000-8000-000000000201', NULL, NULL, 3, now() - interval '1 hour', now()),
  ('e0000000-0000-4000-8000-000000000204', 'b0000000-0000-4000-8000-00000000001b', 'Strip 1', now() + interval '50 minutes', NULL, NULL, NULL, 180, 5, 1, 'upcoming', 'd0000000-0000-4000-8000-000000000302', 'd0000000-0000-4000-8000-000000000304', 'f1000000-0000-4000-8000-000000000201', NULL, NULL, 4, now() - interval '1 hour', now()),
  ('e0000000-0000-4000-8000-000000000205', 'b0000000-0000-4000-8000-00000000001b', 'Strip 1', now() + interval '65 minutes', NULL, NULL, NULL, 180, 5, 1, 'upcoming', 'd0000000-0000-4000-8000-000000000301', 'd0000000-0000-4000-8000-000000000304', 'f1000000-0000-4000-8000-000000000201', NULL, NULL, 5, now() - interval '1 hour', now()),
  ('e0000000-0000-4000-8000-000000000206', 'b0000000-0000-4000-8000-00000000001b', 'Strip 1', now() + interval '80 minutes', NULL, NULL, NULL, 180, 5, 1, 'upcoming', 'd0000000-0000-4000-8000-000000000302', 'd0000000-0000-4000-8000-000000000303', 'f1000000-0000-4000-8000-000000000201', NULL, NULL, 6, now() - interval '1 hour', now()),
  ('e0000000-0000-4000-8000-000000000207', 'b0000000-0000-4000-8000-00000000001b', 'Strip 2', now() + interval '5 minutes',  NULL, NULL, NULL, 180, 5, 2, 'upcoming', 'd0000000-0000-4000-8000-000000000305', 'd0000000-0000-4000-8000-000000000306', 'f1000000-0000-4000-8000-000000000202', NULL, NULL, 1, now() - interval '1 hour', now()),
  ('e0000000-0000-4000-8000-000000000208', 'b0000000-0000-4000-8000-00000000001b', 'Strip 2', now() + interval '20 minutes', NULL, NULL, NULL, 180, 5, 2, 'upcoming', 'd0000000-0000-4000-8000-000000000307', 'd0000000-0000-4000-8000-000000000308', 'f1000000-0000-4000-8000-000000000202', NULL, NULL, 2, now() - interval '1 hour', now()),
  ('e0000000-0000-4000-8000-000000000209', 'b0000000-0000-4000-8000-00000000001b', 'Strip 2', now() + interval '35 minutes', NULL, NULL, NULL, 180, 5, 2, 'upcoming', 'd0000000-0000-4000-8000-000000000305', 'd0000000-0000-4000-8000-000000000307', 'f1000000-0000-4000-8000-000000000202', NULL, NULL, 3, now() - interval '1 hour', now()),
  ('e0000000-0000-4000-8000-000000000210', 'b0000000-0000-4000-8000-00000000001b', 'Strip 2', now() + interval '50 minutes', NULL, NULL, NULL, 180, 5, 2, 'upcoming', 'd0000000-0000-4000-8000-000000000306', 'd0000000-0000-4000-8000-000000000308', 'f1000000-0000-4000-8000-000000000202', NULL, NULL, 4, now() - interval '1 hour', now()),
  ('e0000000-0000-4000-8000-000000000211', 'b0000000-0000-4000-8000-00000000001b', 'Strip 2', now() + interval '65 minutes', NULL, NULL, NULL, 180, 5, 2, 'upcoming', 'd0000000-0000-4000-8000-000000000305', 'd0000000-0000-4000-8000-000000000308', 'f1000000-0000-4000-8000-000000000202', NULL, NULL, 5, now() - interval '1 hour', now()),
  ('e0000000-0000-4000-8000-000000000212', 'b0000000-0000-4000-8000-00000000001b', 'Strip 2', now() + interval '80 minutes', NULL, NULL, NULL, 180, 5, 2, 'upcoming', 'd0000000-0000-4000-8000-000000000306', 'd0000000-0000-4000-8000-000000000307', 'f1000000-0000-4000-8000-000000000202', NULL, NULL, 6, now() - interval '1 hour', now())
ON CONFLICT DO NOTHING;

-- Fixed ids bypass the sequence, so move it past them or the API's next insert collides.
-- This has to run after the inserts: before them there is nothing to move it past.
DO $$ BEGIN PERFORM setval('scorings_id_seq', (SELECT max(id) FROM scorings)); END $$;

COMMIT;
