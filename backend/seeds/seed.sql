-- Sample data for local development and previews: a season of tournaments that
-- covers every point in a tournament's life, from draft to results. Every row
-- has a fixed id and every insert skips conflicts, so rerunning this restores
-- missing rows and changes nothing else; a database seeded before a change here
-- needs `make dev-reset` to pick it up.
-- Times are relative to now(), which is fixed for the transaction, so Fall Open
-- is always mid-day and the pending tournaments are always ahead.
--
-- Every seeded account's password is "password123".

BEGIN;

-- Alex and Taylor organize; Jordan and Sam referee, and Jordan also organizes
-- Spring Regional, so their admin home shows both roles. Casey holds no role
-- anywhere. The rest are the referee pool the regional tournaments draw on.
INSERT INTO users (id, email, password, first_name, last_name, created_at, updated_at) VALUES
  ('a0000000-0000-4000-8000-000000000001', 'alex.morgan@boutline.dev', '$2a$10$DOaE.gxzhdP6pfsKK4XnDOyjjlI/1eb1yhikghBaU1m6kCu3AdqCq', 'Alex', 'Morgan', now(), now()),
  ('a0000000-0000-4000-8000-000000000002', 'jordan.lee@boutline.dev', '$2a$10$DOaE.gxzhdP6pfsKK4XnDOyjjlI/1eb1yhikghBaU1m6kCu3AdqCq', 'Jordan', 'Lee', now(), now()),
  ('a0000000-0000-4000-8000-000000000003', 'sam.rivera@boutline.dev', '$2a$10$DOaE.gxzhdP6pfsKK4XnDOyjjlI/1eb1yhikghBaU1m6kCu3AdqCq', 'Sam', 'Rivera', now(), now()),
  ('a0000000-0000-4000-8000-000000000004', 'taylor.kim@boutline.dev', '$2a$10$DOaE.gxzhdP6pfsKK4XnDOyjjlI/1eb1yhikghBaU1m6kCu3AdqCq', 'Taylor', 'Kim', now(), now()),
  ('a0000000-0000-4000-8000-000000000005', 'casey.nguyen@boutline.dev', '$2a$10$DOaE.gxzhdP6pfsKK4XnDOyjjlI/1eb1yhikghBaU1m6kCu3AdqCq', 'Casey', 'Nguyen', now(), now()),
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

-- Codes use the service's alphabet, which leaves out 0, 1, I, L and O. Toronto and
-- Paris carry no coordinates, to exercise the city-only display path: a
-- tournament with no point is never "nearby". Around Boston, Cambridge (2.8 mi),
-- Worcester (38.6) and Providence (41.2) fall inside a 50-mile radius with Fall
-- Open; Hartford (93) and Portland (101) are the nearest outside it. The season's
-- 31 tournaments are past one page of 20 in the tournament list; created_at is an
-- hour apart for the season rows so created_at DESC pages deterministically.
INSERT INTO tournaments (id, name, visibility, code, status, created_by, start_time, started_at, completed_at, created_at, updated_at, city, latitude, longitude, state_code, country, venue, sanctioning_authority) VALUES
  ('b0000000-0000-4000-8000-000000000001', 'Fall Open 2026', 'public', 'F7KQ2M', 'active', 'a0000000-0000-4000-8000-000000000001', now() - interval '3 hours', now() - interval '3 hours', NULL, now() - interval '45 days', now(), 'Boston', 42.3601, -71.0589, 'MA', 'US', 'Reggie Lewis Athletic Center', 'usfa'),
  ('b0000000-0000-4000-8000-000000000002', 'Winter Classic 2026', 'private', 'W9TXH3', 'pending', 'a0000000-0000-4000-8000-000000000004', now() + interval '30 days', NULL, NULL, now() - interval '20 days', now(), 'Toronto', NULL, NULL, NULL, 'CA', 'Toronto Pan Am Sports Centre', NULL),
  ('b0000000-0000-4000-8000-000000000003', 'Summer Invitational 2026', 'public', 'S4NPR8', 'ended', 'a0000000-0000-4000-8000-000000000001', now() - interval '90 days', now() - interval '90 days', now() - interval '90 days' + interval '9 hours', now() - interval '150 days', now(), 'Paris', NULL, NULL, NULL, 'FR', 'Halle Georges-Carpentier', NULL),
  ('b0000000-0000-4000-8000-00000000001a', 'Spring Regional 2027', 'public', 'J5RGN7', 'pending', 'a0000000-0000-4000-8000-000000000002', now() + interval '60 days', NULL, NULL, now() - interval '10 days', now(), 'Providence', 41.824, -71.4128, 'RI', 'US', 'Rhode Island Convention Center', 'usfa'),
  ('b0000000-0000-4000-8000-000000000020', 'Cambridge Cup 2027', 'public', 'CMB7K2', 'pending', 'a0000000-0000-4000-8000-000000000001', now() + interval '20 days', NULL, NULL, now() - interval '20 days', now(), 'Cambridge', 42.3736, -71.1097, 'MA', 'US', 'MIT Johnson Athletics Center', 'usfa'),
  ('b0000000-0000-4000-8000-000000000021', 'Worcester Open 2027', 'public', 'WRC7D3', 'pending', 'a0000000-0000-4000-8000-000000000001', now() + interval '21 days', NULL, NULL, now() - interval '21 days', now(), 'Worcester', 42.2626, -71.8023, 'MA', 'US', 'DCU Center', 'usfa'),
  ('b0000000-0000-4000-8000-000000000022', 'New York Invitational', 'public', 'NYC7H4', 'pending', 'a0000000-0000-4000-8000-000000000001', now() + interval '22 days', NULL, NULL, now() - interval '22 days', now(), 'New York', 40.7128, -74.006, 'NY', 'US', 'Javits Center', 'usfa'),
  ('b0000000-0000-4000-8000-000000000023', 'Chicago Challenge', 'public', 'CHG7T5', 'pending', 'a0000000-0000-4000-8000-000000000001', now() + interval '23 days', NULL, NULL, now() - interval '23 days', now(), 'Chicago', 41.8781, -87.6298, 'IL', 'US', 'McCormick Place', 'usfa'),
  ('b0000000-0000-4000-8000-000000000024', 'Los Angeles Open', 'public', 'ANG7P6', 'pending', 'a0000000-0000-4000-8000-000000000001', now() + interval '24 days', NULL, NULL, now() - interval '24 days', now(), 'Los Angeles', 34.0522, -118.2437, 'CA', 'US', 'Los Angeles Convention Center', 'usfa'),
  ('b0000000-0000-4000-8000-000000000004', 'Hartford Holiday Open', 'public', 'HTF3K7', 'pending', 'a0000000-0000-4000-8000-000000000001', now() + interval '14 days', NULL, NULL, now() - interval '200 days' + interval '1 hours', now(), 'Hartford', 41.7658, -72.6734, 'CT', 'US', 'Connecticut Convention Center', 'usfa'),
  ('b0000000-0000-4000-8000-000000000005', 'Portland Winter Cup', 'public', 'PWM4R8', 'pending', 'a0000000-0000-4000-8000-000000000001', now() + interval '28 days', NULL, NULL, now() - interval '200 days' + interval '2 hours', now(), 'Portland', 43.6591, -70.2568, 'ME', 'US', 'Portland Exposition Building', 'usfa'),
  ('b0000000-0000-4000-8000-000000000006', 'New Haven Collegiate Open', 'public', 'NHV5T9', 'pending', 'a0000000-0000-4000-8000-000000000004', now() + interval '35 days', NULL, NULL, now() - interval '200 days' + interval '3 hours', now(), 'New Haven', 41.3083, -72.9279, 'CT', 'US', 'Payne Whitney Gymnasium', 'ncaa'),
  ('b0000000-0000-4000-8000-000000000007', 'Capital District Classic', 'public', 'ABY6W2', 'pending', 'a0000000-0000-4000-8000-000000000004', now() + interval '42 days', NULL, NULL, now() - interval '200 days' + interval '4 hours', now(), 'Albany', 42.6526, -73.7562, 'NY', 'US', 'Albany Capital Center', 'usfa'),
  ('b0000000-0000-4000-8000-000000000008', 'Lake Champlain Open', 'public', 'BTV7X3', 'pending', 'a0000000-0000-4000-8000-000000000001', now() + interval '49 days', NULL, NULL, now() - interval '200 days' + interval '5 hours', now(), 'Burlington', 44.4759, -73.2121, 'VT', 'US', 'Champlain Valley Expo', 'usfa'),
  ('b0000000-0000-4000-8000-000000000009', 'Liberty Bell Open', 'public', 'PHA8Y4', 'pending', 'a0000000-0000-4000-8000-000000000001', now() + interval '56 days', NULL, NULL, now() - interval '200 days' + interval '6 hours', now(), 'Philadelphia', 39.9526, -75.1652, 'PA', 'US', 'Pennsylvania Convention Center', 'usfa'),
  ('b0000000-0000-4000-8000-00000000000a', 'Chesapeake Bay Classic', 'public', 'BWM9Z5', 'pending', 'a0000000-0000-4000-8000-000000000004', now() + interval '63 days', NULL, NULL, now() - interval '200 days' + interval '7 hours', now(), 'Baltimore', 39.2904, -76.6122, 'MD', 'US', 'Baltimore Convention Center', 'usfa'),
  ('b0000000-0000-4000-8000-00000000000b', 'Capitol Open', 'public', 'DCA2B6', 'pending', 'a0000000-0000-4000-8000-000000000001', now() + interval '70 days', NULL, NULL, now() - interval '200 days' + interval '8 hours', now(), 'Washington', 38.9072, -77.0369, 'DC', 'US', 'Walter E. Washington Convention Center', 'usfa'),
  ('b0000000-0000-4000-8000-00000000000c', 'Steel City Open', 'public', 'PGH3C7', 'pending', 'a0000000-0000-4000-8000-000000000004', now() + interval '77 days', NULL, NULL, now() - interval '200 days' + interval '9 hours', now(), 'Pittsburgh', 40.4406, -79.9959, 'PA', 'US', 'David L. Lawrence Convention Center', 'usfa'),
  ('b0000000-0000-4000-8000-00000000000d', 'Lakefront Open', 'public', 'CXE4D8', 'pending', 'a0000000-0000-4000-8000-000000000001', now() + interval '84 days', NULL, NULL, now() - interval '200 days' + interval '10 hours', now(), 'Cleveland', 41.4993, -81.6944, 'OH', 'US', 'Huntington Convention Center', 'usfa'),
  ('b0000000-0000-4000-8000-00000000000e', 'Peach State Classic', 'public', 'ATG5E9', 'pending', 'a0000000-0000-4000-8000-000000000004', now() + interval '91 days', NULL, NULL, now() - interval '200 days' + interval '11 hours', now(), 'Atlanta', 33.749, -84.388, 'GA', 'US', 'Georgia World Congress Center', 'usfa'),
  ('b0000000-0000-4000-8000-00000000000f', 'Queen City Open', 'public', 'CTN6G2', 'pending', 'a0000000-0000-4000-8000-000000000001', now() + interval '98 days', NULL, NULL, now() - interval '200 days' + interval '12 hours', now(), 'Charlotte', 35.2271, -80.8431, 'NC', 'US', 'Charlotte Convention Center', 'usfa'),
  ('b0000000-0000-4000-8000-000000000010', 'Sunshine State Open', 'public', 'MBX7H3', 'pending', 'a0000000-0000-4000-8000-000000000004', now() + interval '105 days', NULL, NULL, now() - interval '200 days' + interval '13 hours', now(), 'Miami Beach', 25.7907, -80.13, 'FL', 'US', 'Miami Beach Convention Center', 'usfa'),
  ('b0000000-0000-4000-8000-000000000011', 'Space City Open', 'public', 'HXU8J4', 'pending', 'a0000000-0000-4000-8000-000000000001', now() + interval '112 days', NULL, NULL, now() - interval '200 days' + interval '14 hours', now(), 'Houston', 29.7604, -95.3698, 'TX', 'US', 'George R. Brown Convention Center', 'usfa'),
  ('b0000000-0000-4000-8000-000000000012', 'Hill Country Open', 'public', 'AUS9K5', 'pending', 'a0000000-0000-4000-8000-000000000004', now() + interval '119 days', NULL, NULL, now() - interval '200 days' + interval '15 hours', now(), 'Austin', 30.2672, -97.7431, 'TX', 'US', 'Austin Convention Center', 'usfa'),
  ('b0000000-0000-4000-8000-000000000013', 'Mile High Open', 'public', 'DEN2M6', 'pending', 'a0000000-0000-4000-8000-000000000001', now() + interval '126 days', NULL, NULL, now() - interval '200 days' + interval '16 hours', now(), 'Denver', 39.7392, -104.9903, 'CO', 'US', 'Colorado Convention Center', 'usfa'),
  ('b0000000-0000-4000-8000-000000000014', 'Desert Classic', 'public', 'PHX3N7', 'pending', 'a0000000-0000-4000-8000-000000000004', now() + interval '133 days', NULL, NULL, now() - interval '200 days' + interval '17 hours', now(), 'Phoenix', 33.4484, -112.074, 'AZ', 'US', 'Phoenix Convention Center', 'usfa'),
  ('b0000000-0000-4000-8000-000000000015', 'Pacific Coast Open', 'public', 'SAN4P8', 'pending', 'a0000000-0000-4000-8000-000000000001', now() + interval '140 days', NULL, NULL, now() - interval '200 days' + interval '18 hours', now(), 'San Diego', 32.7157, -117.1611, 'CA', 'US', 'San Diego Convention Center', 'usfa'),
  ('b0000000-0000-4000-8000-000000000016', 'Golden Gate Open', 'public', 'SFX5Q9', 'pending', 'a0000000-0000-4000-8000-000000000004', now() + interval '147 days', NULL, NULL, now() - interval '200 days' + interval '19 hours', now(), 'San Francisco', 37.7749, -122.4194, 'CA', 'US', 'Moscone Center', 'usfa'),
  ('b0000000-0000-4000-8000-000000000017', 'Emerald City Open', 'public', 'SEA6R2', 'pending', 'a0000000-0000-4000-8000-000000000001', now() + interval '154 days', NULL, NULL, now() - interval '200 days' + interval '20 hours', now(), 'Seattle', 47.6062, -122.3321, 'WA', 'US', 'Seattle Convention Center', 'usfa'),
  ('b0000000-0000-4000-8000-000000000018', 'Spring Youth Circuit 2027', 'public', 'YTH7S3', 'pending', 'a0000000-0000-4000-8000-000000000001', NULL, NULL, NULL, now() - interval '200 days' + interval '21 hours', now(), NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('b0000000-0000-4000-8000-000000000019', 'Summer Youth Circuit 2027', 'public', 'YTH8T4', 'pending', 'a0000000-0000-4000-8000-000000000004', NULL, NULL, NULL, now() - interval '200 days' + interval '22 hours', now(), NULL, NULL, NULL, NULL, NULL, NULL, NULL)
ON CONFLICT DO NOTHING;

-- Each tournament's creator is its admin, as creating one through the API makes
-- them. Fall Open's eight referees run its pools and tableau below.
INSERT INTO tournament_users (user_id, tournament_id, role, created_at, updated_at) VALUES
  ('a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'admin', now(), now()),
  ('a0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000001', 'admin', now(), now()),
  ('a0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000001', 'referee', now(), now()),
  ('a0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000001', 'referee', now(), now()),
  ('a0000000-0000-4000-8000-000000000101', 'b0000000-0000-4000-8000-000000000001', 'referee', now(), now()),
  ('a0000000-0000-4000-8000-000000000102', 'b0000000-0000-4000-8000-000000000001', 'referee', now(), now()),
  ('a0000000-0000-4000-8000-000000000103', 'b0000000-0000-4000-8000-000000000001', 'referee', now(), now()),
  ('a0000000-0000-4000-8000-000000000104', 'b0000000-0000-4000-8000-000000000001', 'referee', now(), now()),
  ('a0000000-0000-4000-8000-000000000105', 'b0000000-0000-4000-8000-000000000001', 'referee', now(), now()),
  ('a0000000-0000-4000-8000-000000000106', 'b0000000-0000-4000-8000-000000000001', 'referee', now(), now()),
  ('a0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000002', 'admin', now(), now()),
  ('a0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000002', 'referee', now(), now()),
  ('a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000003', 'admin', now(), now()),
  ('a0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000003', 'referee', now(), now()),
  ('a0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-00000000001a', 'admin', now(), now()),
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
  ('a0000000-0000-4000-8000-000000000118', 'b0000000-0000-4000-8000-00000000001a', 'referee', now(), now()),
  ('a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000004', 'admin', now(), now()),
  ('a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000005', 'admin', now(), now()),
  ('a0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000006', 'admin', now(), now()),
  ('a0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000007', 'admin', now(), now()),
  ('a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000008', 'admin', now(), now()),
  ('a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000009', 'admin', now(), now()),
  ('a0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-00000000000a', 'admin', now(), now()),
  ('a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-00000000000b', 'admin', now(), now()),
  ('a0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-00000000000c', 'admin', now(), now()),
  ('a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-00000000000d', 'admin', now(), now()),
  ('a0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-00000000000e', 'admin', now(), now()),
  ('a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-00000000000f', 'admin', now(), now()),
  ('a0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000010', 'admin', now(), now()),
  ('a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000011', 'admin', now(), now()),
  ('a0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000012', 'admin', now(), now()),
  ('a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000013', 'admin', now(), now()),
  ('a0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000014', 'admin', now(), now()),
  ('a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000015', 'admin', now(), now()),
  ('a0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000016', 'admin', now(), now()),
  ('a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000017', 'admin', now(), now()),
  ('a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000018', 'admin', now(), now()),
  ('a0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000019', 'admin', now(), now()),
  ('a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000020', 'admin', now(), now()),
  ('a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000021', 'admin', now(), now()),
  ('a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000022', 'admin', now(), now()),
  ('a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000023', 'admin', now(), now()),
  ('a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000024', 'admin', now(), now())
ON CONFLICT DO NOTHING;

-- Fall Open runs three events: Veteran Men's Sabre is in its tableau, Senior
-- Mixed Épée is mid-pools and Junior Women's Foil starts this afternoon.
INSERT INTO events (id, tournament_id, name, status, start_time, started_at, completed_at, created_at, updated_at, type, weapon, gender, age_category, rating_limit) VALUES
  ('c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'Senior Mixed Épée', 'active', now() - interval '60 minutes', now() - interval '60 minutes', NULL, now() - interval '45 days', now(), 'individual', 'epee', 'other', 'senior', 'open'),
  ('c0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000001', 'Junior Women''s Foil', 'upcoming', now() + interval '240 minutes', NULL, NULL, now() - interval '45 days', now(), 'individual', 'foil', 'female', 'junior', 'open'),
  ('c0000000-0000-4000-8000-000000000005', 'b0000000-0000-4000-8000-000000000001', 'Veteran Men''s Sabre', 'active', now() - interval '105 minutes', now() - interval '100 minutes', NULL, now() - interval '45 days', now(), 'individual', 'sabre', 'male', 'veteran', 'open'),
  ('c0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000002', 'Open Mixed Sabre', 'upcoming', now() + interval '30 days', NULL, NULL, now() - interval '20 days', now(), 'individual', 'sabre', 'other', 'open', 'open'),
  ('c0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000003', 'Open Mixed Épée', 'ended', now() - interval '90 days' + interval '60 minutes', now() - interval '90 days' + interval '60 minutes', now() - interval '90 days' + interval '450 minutes', now() - interval '150 days', now(), 'individual', 'epee', 'other', 'open', 'open'),
  ('c0000000-0000-4000-8000-000000000101', 'b0000000-0000-4000-8000-00000000001a', 'Open Mixed Sabre', 'upcoming', now() + interval '60 days', NULL, NULL, now() - interval '10 days', now(), 'individual', 'sabre', 'other', 'open', 'open'),
  ('c0000000-0000-4000-8000-000000000102', 'b0000000-0000-4000-8000-00000000001a', 'Veteran Mixed Foil', 'upcoming', now() + interval '60 days', NULL, NULL, now() - interval '10 days', now(), 'individual', 'foil', 'other', 'veteran', 'open')
ON CONFLICT DO NOTHING;

-- Maya, Kenji, Hana and Sofia fenced Summer Invitational and are entered again
-- this season; the shared athlete row ties their per-event competitor records.
INSERT INTO athletes (id, member_number, created_at, updated_at) VALUES
  ('aa000000-0000-4000-8000-000000000001', '100000001', now(), now()),
  ('aa000000-0000-4000-8000-000000000002', '100000002', now(), now()),
  ('aa000000-0000-4000-8000-000000000003', '100000003', now(), now()),
  ('aa000000-0000-4000-8000-000000000004', '100000004', now(), now())
ON CONFLICT DO NOTHING;

-- A competitor is one fencer's entry in one event, tagged with that event's
-- tournament. Fencers in a started event have checked in. Grace lists Allez
-- Fencing as both clubs, so /clubs must still count her once. Spring Regional's
-- Open Mixed Sabre draws 24 fencers from 24 clubs, past one page of 20 on the
-- Clubs and Fencers tabs.
INSERT INTO competitors (id, event_id, tournament_id, first_name, last_name, rating, rating_year, team, gender, birthdate, division, primary_club, secondary_club, member_number, athlete_id, checked_in_at, created_at, updated_at) VALUES
  ('d0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'Maya', 'Chen', 'A', 26, 'Boston Fencing Club', 'F', '1998-04-12', 'Division I-A', 'Boston Fencing Club', NULL, '100000001', 'aa000000-0000-4000-8000-000000000001', now() - interval '75 minutes', now(), now()),
  ('d0000000-0000-4000-8000-000000000002', 'c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'Liam', 'O''Brien', 'B', 26, 'Northeastern Fencing', 'M', '2001-09-03', 'Division I-A', 'Northeastern Fencing', NULL, NULL, NULL, now() - interval '75 minutes', now(), now()),
  ('d0000000-0000-4000-8000-000000000003', 'c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'Priya', 'Patel', 'C', 25, 'Cambridge FC', 'F', '1995-01-27', 'Division I (C & above)', 'Cambridge FC', NULL, NULL, NULL, now() - interval '75 minutes', now(), now()),
  ('d0000000-0000-4000-8000-000000000004', 'c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'Diego', 'Martinez', 'U', NULL, '', 'M', '2003-06-18', 'Unrated only', NULL, NULL, NULL, NULL, now() - interval '75 minutes', now(), now()),
  ('d0000000-0000-4000-8000-000000000005', 'c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'Hana', 'Sato', 'A', 26, 'Northeastern Fencing', 'F', '1999-11-30', 'Division I-A', 'Northeastern Fencing', NULL, '100000003', 'aa000000-0000-4000-8000-000000000003', now() - interval '75 minutes', now(), now()),
  ('d0000000-0000-4000-8000-000000000006', 'c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'Noah', 'Williams', 'D', 25, 'Boston Fencing Club', 'O', '2000-02-14', 'Division III (D & under)', 'Boston Fencing Club', NULL, NULL, NULL, now() - interval '75 minutes', now(), now()),
  ('d0000000-0000-4000-8000-000000000007', 'c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'Amara', 'Okafor', 'B', 26, 'Cambridge FC', 'F', '1997-07-08', 'Division I-A', 'Cambridge FC', NULL, NULL, NULL, now() - interval '75 minutes', now(), now()),
  ('d0000000-0000-4000-8000-000000000008', 'c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'Ethan', 'Kowalski', 'E', 25, '', 'M', '2004-12-21', 'E & under', NULL, NULL, NULL, NULL, now() - interval '75 minutes', now(), now()),
  ('d0000000-0000-4000-8000-000000000017', 'c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'Isabel', 'Moreau', 'B', 26, 'Cambridge FC', 'F', '1997-02-11', 'Division I-A', 'Cambridge FC', NULL, NULL, NULL, now() - interval '75 minutes', now(), now()),
  ('d0000000-0000-4000-8000-000000000018', 'c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'Tomas', 'Novak', 'C', 25, 'Boston Fencing Club', 'M', '1995-08-23', 'Division I (C & above)', 'Boston Fencing Club', NULL, NULL, NULL, now() - interval '75 minutes', now(), now()),
  ('d0000000-0000-4000-8000-000000000019', 'c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'Grace', 'Lindqvist', 'A', 26, 'Allez Fencing', 'F', '2000-05-19', 'Division I-A', 'Allez Fencing', 'Allez Fencing', NULL, NULL, now() - interval '75 minutes', now(), now()),
  ('d0000000-0000-4000-8000-000000000020', 'c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'Omar', 'Haddad', 'D', 25, 'Northeastern Fencing', 'M', '1998-12-02', 'Division III (D & under)', 'Northeastern Fencing', NULL, NULL, NULL, now() - interval '75 minutes', now(), now()),
  ('d0000000-0000-4000-8000-000000000021', 'c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'Yuki', 'Mori', 'U', NULL, 'Northeastern Fencing', 'O', '2002-03-30', 'Unrated only', 'Northeastern Fencing', NULL, NULL, NULL, now() - interval '75 minutes', now(), now()),
  ('d0000000-0000-4000-8000-000000000022', 'c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'Elena', 'Petrova', 'B', 26, 'Cambridge FC', 'F', '1996-09-14', 'Division I-A', 'Cambridge FC', NULL, NULL, NULL, now() - interval '75 minutes', now(), now()),
  ('d0000000-0000-4000-8000-000000000023', 'c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'Samuel', 'Adeyemi', 'C', 25, 'Allez Fencing', 'M', '1999-01-07', 'Division I (C & above)', 'Allez Fencing', NULL, NULL, NULL, now() - interval '75 minutes', now(), now()),
  ('d0000000-0000-4000-8000-000000000024', 'c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'Clara', 'Bauer', 'E', 25, 'Boston Fencing Club', 'F', '2001-06-26', 'E & under', 'Boston Fencing Club', NULL, NULL, NULL, now() - interval '75 minutes', now(), now()),
  ('d0000000-0000-4000-8000-000000000025', 'c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'Nina', 'Kovacs', 'A', 26, 'Northeastern Fencing', 'F', '1994-11-18', 'Division I-A', 'Northeastern Fencing', NULL, NULL, NULL, now() - interval '75 minutes', now(), now()),
  ('d0000000-0000-4000-8000-000000000026', 'c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'Felix', 'Dubois', 'D', 25, 'Cambridge FC', 'M', '2003-04-09', 'Division III (D & under)', 'Cambridge FC', NULL, NULL, NULL, now() - interval '75 minutes', now(), now()),
  ('d0000000-0000-4000-8000-000000000027', 'c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'Aisha', 'Rahman', 'B', 26, '', 'F', '1998-07-21', 'Division I-A', NULL, NULL, NULL, NULL, now() - interval '75 minutes', now(), now()),
  ('d0000000-0000-4000-8000-000000000028', 'c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'Jonas', 'Berg', 'C', 25, 'Allez Fencing', 'M', '1993-10-05', 'Division I (C & above)', 'Allez Fencing', NULL, NULL, NULL, now() - interval '75 minutes', now(), now()),
  ('d0000000-0000-4000-8000-000000000029', 'c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'Mei', 'Lin', 'U', NULL, 'Boston Fencing Club', 'F', '2000-08-13', 'Unrated only', 'Boston Fencing Club', NULL, NULL, NULL, now() - interval '75 minutes', now(), now()),
  ('d0000000-0000-4000-8000-000000000030', 'c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'Pablo', 'Ruiz', 'E', 25, 'Northeastern Fencing', 'M', '1997-12-29', 'E & under', 'Northeastern Fencing', NULL, NULL, NULL, now() - interval '75 minutes', now(), now()),
  ('d0000000-0000-4000-8000-000000000031', 'c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'Freya', 'Olsen', 'A', 26, 'Allez Fencing', 'F', '1995-03-16', 'Division I-A', 'Allez Fencing', NULL, NULL, NULL, now() - interval '75 minutes', now(), now()),
  ('d0000000-0000-4000-8000-000000000032', 'c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'Andre', 'Silva', 'D', 25, 'Cambridge FC', 'M', '2002-09-01', 'Division III (D & under)', 'Cambridge FC', NULL, NULL, NULL, now() - interval '75 minutes', now(), now()),
  ('d0000000-0000-4000-8000-000000000033', 'c0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000001', 'Sofia', 'Russo', 'A', 26, 'Cambridge FC', 'F', '2008-03-14', 'Division I-A', 'Cambridge FC', NULL, NULL, NULL, NULL, now(), now()),
  ('d0000000-0000-4000-8000-000000000034', 'c0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000001', 'Lena', 'Fischer', 'B', 26, 'Northeastern Fencing', 'F', '2009-08-02', 'Division I-A', 'Northeastern Fencing', NULL, NULL, NULL, NULL, now(), now()),
  ('d0000000-0000-4000-8000-000000000035', 'c0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000001', 'Mei', 'Tanaka', 'C', 25, 'Cambridge FC', 'F', '2008-11-23', 'Division I (C & above)', 'Cambridge FC', NULL, NULL, NULL, NULL, now(), now()),
  ('d0000000-0000-4000-8000-000000000036', 'c0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000001', 'Zara', 'Ahmed', 'B', 26, 'Allez Fencing', 'F', '2010-05-30', 'Division I-A', 'Allez Fencing', NULL, NULL, NULL, NULL, now(), now()),
  ('d0000000-0000-4000-8000-000000000037', 'c0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000001', 'Chloe', 'Martin', 'D', 25, 'Allez Fencing', 'F', '2011-01-09', 'Division III (D & under)', 'Allez Fencing', NULL, NULL, NULL, NULL, now(), now()),
  ('d0000000-0000-4000-8000-000000000038', 'c0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000001', 'Ines', 'Costa', 'A', 26, 'Northeastern Fencing', 'F', '2007-07-18', 'Division I-A', 'Northeastern Fencing', NULL, NULL, NULL, NULL, now(), now()),
  ('d0000000-0000-4000-8000-000000000039', 'c0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000001', 'Freya', 'Hansen', 'E', 25, '', 'F', '2011-10-05', 'E & under', NULL, NULL, NULL, NULL, NULL, now(), now()),
  ('d0000000-0000-4000-8000-000000000040', 'c0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000001', 'Leah', 'Goldberg', 'C', 25, 'Allez Fencing', 'F', '2009-02-27', 'Division I (C & above)', 'Allez Fencing', NULL, NULL, NULL, NULL, now(), now()),
  ('d0000000-0000-4000-8000-000000000041', 'c0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000001', 'Ava', 'Nguyen', 'U', NULL, 'Cambridge FC', 'F', '2010-06-11', 'Unrated only', 'Cambridge FC', NULL, NULL, NULL, NULL, now(), now()),
  ('d0000000-0000-4000-8000-000000000042', 'c0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000001', 'Maria', 'Lopez', 'B', 26, 'Northeastern Fencing', 'F', '2008-12-03', 'Division I-A', 'Northeastern Fencing', NULL, NULL, NULL, NULL, now(), now()),
  ('d0000000-0000-4000-8000-000000000043', 'c0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000001', 'Ruth', 'Okoro', 'D', 25, 'Allez Fencing', 'F', '2010-04-21', 'Division III (D & under)', 'Allez Fencing', NULL, NULL, NULL, NULL, now(), now()),
  ('d0000000-0000-4000-8000-000000000044', 'c0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000001', 'Julia', 'Novak', 'C', 25, 'Northeastern Fencing', 'F', '2009-09-16', 'Division I (C & above)', 'Northeastern Fencing', NULL, NULL, NULL, NULL, now(), now()),
  ('d0000000-0000-4000-8000-000000000045', 'c0000000-0000-4000-8000-000000000005', 'b0000000-0000-4000-8000-000000000001', 'Richard', 'Hale', 'A', 26, 'Minuteman Fencing', 'M', '1971-05-04', 'Division I-A', 'Minuteman Fencing', NULL, NULL, NULL, now() - interval '115 minutes', now(), now()),
  ('d0000000-0000-4000-8000-000000000046', 'c0000000-0000-4000-8000-000000000005', 'b0000000-0000-4000-8000-000000000001', 'Viktor', 'Sokolov', 'A', 26, 'Minuteman Fencing', 'M', '1968-09-21', 'Division I-A', 'Minuteman Fencing', NULL, NULL, NULL, now() - interval '115 minutes', now(), now()),
  ('d0000000-0000-4000-8000-000000000047', 'c0000000-0000-4000-8000-000000000005', 'b0000000-0000-4000-8000-000000000001', 'Daniel', 'Okonkwo', 'B', 26, 'North Shore Fencing', 'M', '1979-02-13', 'Division I-A', 'North Shore Fencing', NULL, NULL, NULL, now() - interval '115 minutes', now(), now()),
  ('d0000000-0000-4000-8000-000000000048', 'c0000000-0000-4000-8000-000000000005', 'b0000000-0000-4000-8000-000000000001', 'Paul', 'Lefebvre', 'B', 26, 'North Shore Fencing', 'M', '1974-11-30', 'Division I-A', 'North Shore Fencing', NULL, NULL, NULL, now() - interval '115 minutes', now(), now()),
  ('d0000000-0000-4000-8000-000000000049', 'c0000000-0000-4000-8000-000000000005', 'b0000000-0000-4000-8000-000000000001', 'James', 'Thornton', 'C', 25, 'Lexington Fencing Academy', 'M', '1965-07-08', 'Division I (C & above)', 'Lexington Fencing Academy', NULL, NULL, NULL, now() - interval '115 minutes', now(), now()),
  ('d0000000-0000-4000-8000-000000000050', 'c0000000-0000-4000-8000-000000000005', 'b0000000-0000-4000-8000-000000000001', 'Marek', 'Novotny', 'C', 25, 'Lexington Fencing Academy', 'M', '1983-03-19', 'Division I (C & above)', 'Lexington Fencing Academy', NULL, NULL, NULL, now() - interval '115 minutes', now(), now()),
  ('d0000000-0000-4000-8000-000000000051', 'c0000000-0000-4000-8000-000000000005', 'b0000000-0000-4000-8000-000000000001', 'Hiroshi', 'Kato', 'D', 25, 'Charles River Fencing', 'M', '1970-12-02', 'Division III (D & under)', 'Charles River Fencing', NULL, NULL, NULL, now() - interval '115 minutes', now(), now()),
  ('d0000000-0000-4000-8000-000000000052', 'c0000000-0000-4000-8000-000000000005', 'b0000000-0000-4000-8000-000000000001', 'Ahmed', 'Rahimi', 'E', 25, 'Charles River Fencing', 'M', '1985-06-27', 'E & under', 'Charles River Fencing', NULL, NULL, NULL, now() - interval '115 minutes', now(), now()),
  ('d0000000-0000-4000-8000-000000000009', 'c0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000002', 'Sofia', 'Rossi', 'C', 25, 'Boston Fencing Club', 'F', '1996-03-05', 'Division I (C & above)', 'Boston Fencing Club', NULL, '100000004', 'aa000000-0000-4000-8000-000000000004', NULL, now(), now()),
  ('d0000000-0000-4000-8000-000000000010', 'c0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000002', 'Kenji', 'Tanaka', 'U', NULL, 'Northeastern Fencing', 'M', '2002-08-16', 'Unrated only', 'Northeastern Fencing', NULL, '100000002', 'aa000000-0000-4000-8000-000000000002', NULL, now(), now()),
  ('d0000000-0000-4000-8000-000000000011', 'c0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000002', 'Leila', 'Haddad', 'D', 25, 'Cambridge FC', 'F', '1994-10-09', 'Division III (D & under)', 'Cambridge FC', NULL, NULL, NULL, NULL, now(), now()),
  ('d0000000-0000-4000-8000-000000000012', 'c0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000002', 'Marcus', 'Johnson', 'B', 26, '', 'M', '1993-05-25', 'Division I-A', NULL, NULL, NULL, NULL, NULL, now(), now()),
  ('d0000000-0000-4000-8000-000000000013', 'c0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000003', 'Maya', 'Chen', 'A', 26, 'Boston Fencing Club', 'F', '1998-04-12', 'Division I-A', 'Boston Fencing Club', NULL, '100000001', 'aa000000-0000-4000-8000-000000000001', now() - interval '90 days' + interval '30 minutes', now(), now()),
  ('d0000000-0000-4000-8000-000000000014', 'c0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000003', 'Kenji', 'Tanaka', 'U', NULL, 'Northeastern Fencing', 'M', '2002-08-16', 'Unrated only', 'Northeastern Fencing', 'Tokyo Fencing Club', '100000002', 'aa000000-0000-4000-8000-000000000002', now() - interval '90 days' + interval '30 minutes', now(), now()),
  ('d0000000-0000-4000-8000-000000000015', 'c0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000003', 'Hana', 'Sato', 'A', 26, 'Northeastern Fencing', 'F', '1999-11-30', 'Division I-A', 'Northeastern Fencing', NULL, '100000003', 'aa000000-0000-4000-8000-000000000003', now() - interval '90 days' + interval '30 minutes', now(), now()),
  ('d0000000-0000-4000-8000-000000000016', 'c0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000003', 'Sofia', 'Rossi', 'C', 25, 'Boston Fencing Club', 'F', '1996-03-05', 'Division I (C & above)', 'Boston Fencing Club', NULL, '100000004', 'aa000000-0000-4000-8000-000000000004', now() - interval '90 days' + interval '30 minutes', now(), now()),
  ('d0000000-0000-4000-8000-000000000101', 'c0000000-0000-4000-8000-000000000101', 'b0000000-0000-4000-8000-00000000001a', 'Adrian', 'Vogel', 'A', 26, 'Hudson Valley Fencers', 'M', '1990-01-10', 'Division I-A', 'Hudson Valley Fencers', NULL, NULL, NULL, NULL, now(), now()),
  ('d0000000-0000-4000-8000-000000000102', 'c0000000-0000-4000-8000-000000000101', 'b0000000-0000-4000-8000-00000000001a', 'Bella', 'Marchetti', 'B', 26, 'Riverside Blades', 'F', '1991-02-11', 'Division I-A', 'Riverside Blades', NULL, NULL, NULL, NULL, now(), now()),
  ('d0000000-0000-4000-8000-000000000103', 'c0000000-0000-4000-8000-000000000101', 'b0000000-0000-4000-8000-00000000001a', 'Cyrus', 'Tehrani', 'C', 25, 'Granite State Fencing', 'M', '1992-03-12', 'Division I (C & above)', 'Granite State Fencing', NULL, NULL, NULL, NULL, now(), now()),
  ('d0000000-0000-4000-8000-000000000104', 'c0000000-0000-4000-8000-000000000101', 'b0000000-0000-4000-8000-00000000001a', 'Delia', 'Ferreira', 'U', NULL, 'Ocean State Fencing', 'F', '1993-04-13', 'Unrated only', 'Ocean State Fencing', NULL, NULL, NULL, NULL, now(), now()),
  ('d0000000-0000-4000-8000-000000000105', 'c0000000-0000-4000-8000-000000000101', 'b0000000-0000-4000-8000-00000000001a', 'Emil', 'Strand', 'B', 26, 'Green Mountain Fencing', 'M', '1994-05-14', 'Division I-A', 'Green Mountain Fencing', NULL, NULL, NULL, NULL, now(), now()),
  ('d0000000-0000-4000-8000-000000000106', 'c0000000-0000-4000-8000-000000000101', 'b0000000-0000-4000-8000-00000000001a', 'Fiona', 'Gallagher', 'A', 26, 'Harbor City Fencing', 'F', '1995-06-15', 'Division I-A', 'Harbor City Fencing', NULL, NULL, NULL, NULL, now(), now()),
  ('d0000000-0000-4000-8000-000000000107', 'c0000000-0000-4000-8000-000000000101', 'b0000000-0000-4000-8000-00000000001a', 'Gideon', 'Weiss', 'D', 25, 'Keystone Fencing Academy', 'M', '1996-07-16', 'Division III (D & under)', 'Keystone Fencing Academy', NULL, NULL, NULL, NULL, now(), now()),
  ('d0000000-0000-4000-8000-000000000108', 'c0000000-0000-4000-8000-000000000101', 'b0000000-0000-4000-8000-00000000001a', 'Ines', 'Carvalho', 'C', 25, 'Liberty Fencing Club', 'F', '1997-08-17', 'Division I (C & above)', 'Liberty Fencing Club', NULL, NULL, NULL, NULL, now(), now()),
  ('d0000000-0000-4000-8000-000000000109', 'c0000000-0000-4000-8000-000000000101', 'b0000000-0000-4000-8000-00000000001a', 'Jonah', 'Pike', 'E', 25, 'Pine Tree Fencing', 'M', '1998-09-18', 'E & under', 'Pine Tree Fencing', NULL, NULL, NULL, NULL, now(), now()),
  ('d0000000-0000-4000-8000-00000000010a', 'c0000000-0000-4000-8000-000000000101', 'b0000000-0000-4000-8000-00000000001a', 'Kira', 'Volkova', 'B', 26, 'Empire Fencing Academy', 'F', '1999-10-19', 'Division I-A', 'Empire Fencing Academy', NULL, NULL, NULL, NULL, now(), now()),
  ('d0000000-0000-4000-8000-00000000010b', 'c0000000-0000-4000-8000-000000000101', 'b0000000-0000-4000-8000-00000000001a', 'Luca', 'Romano', 'A', 26, 'Charles River Fencing', 'M', '2000-11-20', 'Division I-A', 'Charles River Fencing', NULL, NULL, NULL, NULL, now(), now()),
  ('d0000000-0000-4000-8000-00000000010c', 'c0000000-0000-4000-8000-000000000101', 'b0000000-0000-4000-8000-00000000001a', 'Mira', 'Shah', 'U', NULL, 'Narragansett Blades', 'F', '2001-12-21', 'Unrated only', 'Narragansett Blades', NULL, NULL, NULL, NULL, now(), now()),
  ('d0000000-0000-4000-8000-00000000010d', 'c0000000-0000-4000-8000-000000000101', 'b0000000-0000-4000-8000-00000000001a', 'Nico', 'Alvarez', 'C', 25, 'Capital District Fencing', 'M', '2002-01-22', 'Division I (C & above)', 'Capital District Fencing', NULL, NULL, NULL, NULL, now(), now()),
  ('d0000000-0000-4000-8000-00000000010e', 'c0000000-0000-4000-8000-000000000101', 'b0000000-0000-4000-8000-00000000001a', 'Odette', 'Blanc', 'D', 25, 'Brandywine Fencing', 'F', '2003-02-23', 'Division III (D & under)', 'Brandywine Fencing', NULL, NULL, NULL, NULL, now(), now()),
  ('d0000000-0000-4000-8000-00000000010f', 'c0000000-0000-4000-8000-000000000101', 'b0000000-0000-4000-8000-00000000001a', 'Pavel', 'Horak', 'B', 26, 'Lehigh Valley Fencing', 'M', '2004-03-24', 'Division I-A', 'Lehigh Valley Fencing', NULL, NULL, NULL, NULL, now(), now()),
  ('d0000000-0000-4000-8000-000000000110', 'c0000000-0000-4000-8000-000000000101', 'b0000000-0000-4000-8000-00000000001a', 'Rhea', 'Kapoor', 'A', 26, 'Long Island Fencing Center', 'F', '1990-04-25', 'Division I-A', 'Long Island Fencing Center', NULL, NULL, NULL, NULL, now(), now()),
  ('d0000000-0000-4000-8000-000000000111', 'c0000000-0000-4000-8000-000000000101', 'b0000000-0000-4000-8000-00000000001a', 'Stefan', 'Ilic', 'U', NULL, 'Mystic Fencing Club', 'M', '1991-05-26', 'Unrated only', 'Mystic Fencing Club', NULL, NULL, NULL, NULL, now(), now()),
  ('d0000000-0000-4000-8000-000000000112', 'c0000000-0000-4000-8000-000000000101', 'b0000000-0000-4000-8000-00000000001a', 'Talia', 'Ben-David', 'C', 25, 'Cape Cod Fencing', 'F', '1992-06-27', 'Division I (C & above)', 'Cape Cod Fencing', NULL, NULL, NULL, NULL, now(), now()),
  ('d0000000-0000-4000-8000-000000000113', 'c0000000-0000-4000-8000-000000000101', 'b0000000-0000-4000-8000-00000000001a', 'Ulrich', 'Brandt', 'E', 25, 'Merrimack Fencing', 'M', '1993-07-10', 'E & under', 'Merrimack Fencing', NULL, NULL, NULL, NULL, now(), now()),
  ('d0000000-0000-4000-8000-000000000114', 'c0000000-0000-4000-8000-000000000101', 'b0000000-0000-4000-8000-00000000001a', 'Valentina', 'Cruz', 'B', 26, 'Chesapeake Fencing', 'F', '1994-08-11', 'Division I-A', 'Chesapeake Fencing', NULL, NULL, NULL, NULL, now(), now()),
  ('d0000000-0000-4000-8000-000000000115', 'c0000000-0000-4000-8000-000000000101', 'b0000000-0000-4000-8000-00000000001a', 'Wyatt', 'Holloway', 'D', 25, 'Berkshire Fencing', 'M', '1995-09-12', 'Division III (D & under)', 'Berkshire Fencing', NULL, NULL, NULL, NULL, now(), now()),
  ('d0000000-0000-4000-8000-000000000116', 'c0000000-0000-4000-8000-000000000101', 'b0000000-0000-4000-8000-00000000001a', 'Ximena', 'Rojas', 'A', 26, 'Garden State Fencing', 'F', '1996-10-13', 'Division I-A', 'Garden State Fencing', NULL, NULL, NULL, NULL, now(), now()),
  ('d0000000-0000-4000-8000-000000000117', 'c0000000-0000-4000-8000-000000000101', 'b0000000-0000-4000-8000-00000000001a', 'Yusuf', 'Demir', 'C', 25, 'Adirondack Fencing', 'M', '1997-11-14', 'Division I (C & above)', 'Adirondack Fencing', NULL, NULL, NULL, NULL, now(), now()),
  ('d0000000-0000-4000-8000-000000000118', 'c0000000-0000-4000-8000-000000000101', 'b0000000-0000-4000-8000-00000000001a', 'Zoe', 'Lambert', 'U', NULL, 'Champlain Fencing', 'F', '1998-12-15', 'Unrated only', 'Champlain Fencing', NULL, NULL, NULL, NULL, now(), now())
ON CONFLICT DO NOTHING;

-- Spring Regional's Veteran Mixed Foil: 70 fencers, past one page of Pool Results
-- (50). Generated, as are its pools and bouts below; n numbers the fencer from 0.
INSERT INTO competitors (id, event_id, tournament_id, first_name, last_name, rating, rating_year, team, gender, birthdate, division, primary_club, secondary_club, created_at, updated_at)
SELECT
  format('d0000000-0000-4000-8000-%s', lpad(to_hex(512 + n), 12, '0'))::uuid,
  'c0000000-0000-4000-8000-000000000102', 'b0000000-0000-4000-8000-00000000001a',
  (ARRAY['Aaron','Beatrix','Callum','Dora','Elias','Freya','Gustav','Hana','Ivo','Juno'])[n % 10 + 1],
  (ARRAY['Abbott','Brennan','Castillo','Dumont','Eriksen','Fontaine','Grieve'])[n % 7 + 1],
  rating, CASE WHEN rating = 'U' THEN NULL WHEN rating IN ('A', 'B') THEN 26 ELSE 25 END,
  club, CASE WHEN n % 2 = 0 THEN 'M' ELSE 'F' END,
  date '1952-01-01' + n * 131,
  CASE rating WHEN 'A' THEN 'Division I-A' WHEN 'B' THEN 'Division I-A' WHEN 'C' THEN 'Division I (C & above)'
    WHEN 'D' THEN 'Division III (D & under)' WHEN 'E' THEN 'E & under' ELSE 'Unrated only' END,
  club, NULL, now(), now()
FROM generate_series(0, 69) AS n,
  LATERAL (SELECT
    (ARRAY['A','B','C','D','E','U'])[n % 6 + 1] AS rating,
    (ARRAY['Bay State Fencing','Hartford Blades','Quinnipiac Fencing','Seacoast Fencing','Pioneer Valley Fencing'])[n % 5 + 1] AS club
  ) AS fencer
ON CONFLICT DO NOTHING;

-- Veteran Men's Sabre's stage has ended and Senior Mixed Épée's is under way;
-- Junior Women's Foil's waits to be split into pools.
INSERT INTO pool_stages (id, event_id, max_competitor_per_pool, status, start_time, started_at, completed_at, created_at, updated_at) VALUES
  ('f0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000001', 4, 'active', now() - interval '60 minutes', now() - interval '60 minutes', NULL, now() - interval '45 days', now()),
  ('f0000000-0000-4000-8000-000000000002', 'c0000000-0000-4000-8000-000000000002', 6, 'upcoming', now() + interval '240 minutes', NULL, NULL, now() - interval '45 days', now()),
  ('f0000000-0000-4000-8000-000000000005', 'c0000000-0000-4000-8000-000000000005', 4, 'ended', now() - interval '100 minutes', now() - interval '100 minutes', now() - interval '50 minutes', now() - interval '45 days', now()),
  ('f0000000-0000-4000-8000-000000000004', 'c0000000-0000-4000-8000-000000000004', 4, 'ended', now() - interval '90 days' + interval '60 minutes', now() - interval '90 days' + interval '60 minutes', now() - interval '90 days' + interval '130 minutes', now() - interval '150 days', now()),
  ('f0000000-0000-4000-8000-000000000101', 'c0000000-0000-4000-8000-000000000102', 5, 'upcoming', now() + interval '60 days', NULL, NULL, now() - interval '1 day', now())
ON CONFLICT DO NOTHING;

-- Pools of four, clubmates apart wherever the field allows, each with its own
-- strip and referee. Senior Mixed Épée's six started together: 3 and 4 are done.
INSERT INTO pools (id, pool_stage_id, number, strip, referee_id, start_time, started_at, completed_at, created_at, updated_at) VALUES
  ('f1000000-0000-4000-8000-000000000001', 'f0000000-0000-4000-8000-000000000001', 1, 'Strip 1', 'a0000000-0000-4000-8000-000000000002', now() - interval '60 minutes', now() - interval '60 minutes', NULL, now() - interval '90 minutes', now()),
  ('f1000000-0000-4000-8000-000000000002', 'f0000000-0000-4000-8000-000000000001', 2, 'Strip 2', 'a0000000-0000-4000-8000-000000000003', now() - interval '60 minutes', now() - interval '60 minutes', NULL, now() - interval '90 minutes', now()),
  ('f1000000-0000-4000-8000-000000000003', 'f0000000-0000-4000-8000-000000000001', 3, 'Strip 3', 'a0000000-0000-4000-8000-000000000101', now() - interval '60 minutes', now() - interval '60 minutes', now() - interval '2 minutes', now() - interval '90 minutes', now()),
  ('f1000000-0000-4000-8000-000000000004', 'f0000000-0000-4000-8000-000000000001', 4, 'Strip 4', 'a0000000-0000-4000-8000-000000000102', now() - interval '60 minutes', now() - interval '60 minutes', now() - interval '2 minutes', now() - interval '90 minutes', now()),
  ('f1000000-0000-4000-8000-000000000005', 'f0000000-0000-4000-8000-000000000001', 5, 'Strip 5', 'a0000000-0000-4000-8000-000000000103', now() - interval '60 minutes', now() - interval '60 minutes', NULL, now() - interval '90 minutes', now()),
  ('f1000000-0000-4000-8000-000000000006', 'f0000000-0000-4000-8000-000000000001', 6, 'Strip 6', 'a0000000-0000-4000-8000-000000000104', now() - interval '60 minutes', now() - interval '60 minutes', NULL, now() - interval '90 minutes', now()),
  ('f1000000-0000-4000-8000-000000000007', 'f0000000-0000-4000-8000-000000000004', 1, 'Strip 1', 'a0000000-0000-4000-8000-000000000003', now() - interval '90 days' + interval '60 minutes', now() - interval '90 days' + interval '60 minutes', now() - interval '90 days' + interval '124 minutes', now() - interval '90 days' + interval '30 minutes', now()),
  ('f1000000-0000-4000-8000-000000000008', 'f0000000-0000-4000-8000-000000000005', 1, 'Strip 7', 'a0000000-0000-4000-8000-000000000105', now() - interval '100 minutes', now() - interval '100 minutes', now() - interval '53 minutes', now() - interval '120 minutes', now()),
  ('f1000000-0000-4000-8000-000000000009', 'f0000000-0000-4000-8000-000000000005', 2, 'Strip 8', 'a0000000-0000-4000-8000-000000000106', now() - interval '100 minutes', now() - interval '100 minutes', now() - interval '53 minutes', now() - interval '120 minutes', now())
ON CONFLICT DO NOTHING;

-- Spring Regional's Veteran Mixed Foil is drawn ahead of the day into 14 pools of
-- five, past one page of Pools (12), each refereed by one of its referees.
INSERT INTO pools (id, pool_stage_id, number, strip, referee_id, start_time, started_at, completed_at, created_at, updated_at)
SELECT
  format('f1000000-0000-4000-8000-%s', lpad(to_hex(256 + p), 12, '0'))::uuid,
  'f0000000-0000-4000-8000-000000000101', p, 'Strip ' || p,
  format('a0000000-0000-4000-8000-%s', lpad(to_hex(256 + p), 12, '0'))::uuid,
  now() + interval '60 days', NULL, NULL, now() - interval '1 day', now()
FROM generate_series(1, 14) AS p
ON CONFLICT DO NOTHING;

-- Every event that has started has a direct elimination. Open Mixed Épée's table
-- of four is finished; Veteran Men's Sabre's table of eight is under way. The
-- other two wait on their pools, so nothing is drawn.
INSERT INTO direct_eliminations (id, status, event_id, started_at, completed_at, created_at, updated_at) VALUES
  ('f0000000-0000-4000-8000-000000000001', 'ended', 'c0000000-0000-4000-8000-000000000004', now() - interval '90 days' + interval '300 minutes', now() - interval '90 days' + interval '450 minutes', now() - interval '150 days', now()),
  ('f0000000-0000-4000-8000-000000000002', 'upcoming', 'c0000000-0000-4000-8000-000000000001', NULL, NULL, now() - interval '45 days', now()),
  ('f0000000-0000-4000-8000-000000000003', 'upcoming', 'c0000000-0000-4000-8000-000000000002', NULL, NULL, now() - interval '45 days', now()),
  ('f0000000-0000-4000-8000-000000000005', 'active', 'c0000000-0000-4000-8000-000000000005', now() - interval '40 minutes', NULL, now() - interval '45 days', now())
ON CONFLICT DO NOTHING;

-- Each tableau's seeds are its pool ranking, written by the draw.
INSERT INTO direct_elimination_entries (direct_elimination_id, competitor_id, seed) VALUES
  ('f0000000-0000-4000-8000-000000000001', 'd0000000-0000-4000-8000-000000000013', 1),
  ('f0000000-0000-4000-8000-000000000001', 'd0000000-0000-4000-8000-000000000015', 2),
  ('f0000000-0000-4000-8000-000000000001', 'd0000000-0000-4000-8000-000000000016', 3),
  ('f0000000-0000-4000-8000-000000000001', 'd0000000-0000-4000-8000-000000000014', 4),
  ('f0000000-0000-4000-8000-000000000005', 'd0000000-0000-4000-8000-000000000045', 1),
  ('f0000000-0000-4000-8000-000000000005', 'd0000000-0000-4000-8000-000000000046', 2),
  ('f0000000-0000-4000-8000-000000000005', 'd0000000-0000-4000-8000-000000000048', 3),
  ('f0000000-0000-4000-8000-000000000005', 'd0000000-0000-4000-8000-000000000047', 4),
  ('f0000000-0000-4000-8000-000000000005', 'd0000000-0000-4000-8000-000000000050', 5),
  ('f0000000-0000-4000-8000-000000000005', 'd0000000-0000-4000-8000-000000000049', 6),
  ('f0000000-0000-4000-8000-000000000005', 'd0000000-0000-4000-8000-000000000051', 7),
  ('f0000000-0000-4000-8000-000000000005', 'd0000000-0000-4000-8000-000000000052', 8)
ON CONFLICT DO NOTHING;

-- A pool bout copies its pool's strip, referee and number; a tableau bout is
-- created once both its fencers are known, so the sabre table has one semifinal.
INSERT INTO bouts (id, tournament_id, location, start_time, started_at, completed_at, referee_id, time_limit_seconds, points_to_win, group_number, status, competitor_1_id, competitor_2_id, pool_id, direct_elimination_id, round_size, slot, created_at, updated_at) VALUES
  ('e0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'Strip 1', now() - interval '60 minutes', now() - interval '60 minutes', now() - interval '50 minutes', 'a0000000-0000-4000-8000-000000000002', 180, 5, 1, 'ended', 'd0000000-0000-4000-8000-000000000001', 'd0000000-0000-4000-8000-000000000002', 'f1000000-0000-4000-8000-000000000001', NULL, NULL, 1, now() - interval '90 minutes', now()),
  ('e0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000001', 'Strip 1', now() - interval '45 minutes', now() - interval '45 minutes', now() - interval '35 minutes', 'a0000000-0000-4000-8000-000000000002', 180, 5, 1, 'ended', 'd0000000-0000-4000-8000-000000000003', 'd0000000-0000-4000-8000-000000000004', 'f1000000-0000-4000-8000-000000000001', NULL, NULL, 2, now() - interval '90 minutes', now()),
  ('e0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000001', 'Strip 1', now() - interval '30 minutes', now() - interval '30 minutes', now() - interval '20 minutes', 'a0000000-0000-4000-8000-000000000002', 180, 5, 1, 'ended', 'd0000000-0000-4000-8000-000000000001', 'd0000000-0000-4000-8000-000000000003', 'f1000000-0000-4000-8000-000000000001', NULL, NULL, 3, now() - interval '90 minutes', now()),
  ('e0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000001', 'Strip 1', now() - interval '15 minutes', now() - interval '15 minutes', now() - interval '5 minutes', 'a0000000-0000-4000-8000-000000000002', 180, 5, 1, 'ended', 'd0000000-0000-4000-8000-000000000002', 'd0000000-0000-4000-8000-000000000004', 'f1000000-0000-4000-8000-000000000001', NULL, NULL, 4, now() - interval '90 minutes', now()),
  ('e0000000-0000-4000-8000-000000000005', 'b0000000-0000-4000-8000-000000000001', 'Strip 1', now() - interval '5 minutes', now() - interval '5 minutes', NULL, 'a0000000-0000-4000-8000-000000000002', 180, 5, 1, 'active', 'd0000000-0000-4000-8000-000000000001', 'd0000000-0000-4000-8000-000000000004', 'f1000000-0000-4000-8000-000000000001', NULL, NULL, 5, now() - interval '90 minutes', now()),
  ('e0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000001', 'Strip 1', now() + interval '10 minutes', NULL, NULL, 'a0000000-0000-4000-8000-000000000002', 180, 5, 1, 'upcoming', 'd0000000-0000-4000-8000-000000000002', 'd0000000-0000-4000-8000-000000000003', 'f1000000-0000-4000-8000-000000000001', NULL, NULL, 6, now() - interval '90 minutes', now()),
  ('e0000000-0000-4000-8000-000000000007', 'b0000000-0000-4000-8000-000000000001', 'Strip 2', now() - interval '60 minutes', now() - interval '60 minutes', now() - interval '50 minutes', 'a0000000-0000-4000-8000-000000000003', 180, 5, 2, 'ended', 'd0000000-0000-4000-8000-000000000005', 'd0000000-0000-4000-8000-000000000006', 'f1000000-0000-4000-8000-000000000002', NULL, NULL, 1, now() - interval '90 minutes', now()),
  ('e0000000-0000-4000-8000-000000000008', 'b0000000-0000-4000-8000-000000000001', 'Strip 2', now() - interval '45 minutes', now() - interval '45 minutes', now() - interval '35 minutes', 'a0000000-0000-4000-8000-000000000003', 180, 5, 2, 'ended', 'd0000000-0000-4000-8000-000000000007', 'd0000000-0000-4000-8000-000000000008', 'f1000000-0000-4000-8000-000000000002', NULL, NULL, 2, now() - interval '90 minutes', now()),
  ('e0000000-0000-4000-8000-000000000009', 'b0000000-0000-4000-8000-000000000001', 'Strip 2', now() + interval '5 minutes', NULL, NULL, 'a0000000-0000-4000-8000-000000000003', 180, 5, 2, 'upcoming', 'd0000000-0000-4000-8000-000000000005', 'd0000000-0000-4000-8000-000000000007', 'f1000000-0000-4000-8000-000000000002', NULL, NULL, 3, now() - interval '90 minutes', now()),
  ('e0000000-0000-4000-8000-000000000010', 'b0000000-0000-4000-8000-000000000001', 'Strip 2', now() + interval '20 minutes', NULL, NULL, 'a0000000-0000-4000-8000-000000000003', 180, 5, 2, 'upcoming', 'd0000000-0000-4000-8000-000000000006', 'd0000000-0000-4000-8000-000000000008', 'f1000000-0000-4000-8000-000000000002', NULL, NULL, 4, now() - interval '90 minutes', now()),
  ('e0000000-0000-4000-8000-000000000011', 'b0000000-0000-4000-8000-000000000001', 'Strip 2', now() + interval '35 minutes', NULL, NULL, 'a0000000-0000-4000-8000-000000000003', 180, 5, 2, 'upcoming', 'd0000000-0000-4000-8000-000000000005', 'd0000000-0000-4000-8000-000000000008', 'f1000000-0000-4000-8000-000000000002', NULL, NULL, 5, now() - interval '90 minutes', now()),
  ('e0000000-0000-4000-8000-000000000012', 'b0000000-0000-4000-8000-000000000001', 'Strip 2', now() + interval '50 minutes', NULL, NULL, 'a0000000-0000-4000-8000-000000000003', 180, 5, 2, 'upcoming', 'd0000000-0000-4000-8000-000000000006', 'd0000000-0000-4000-8000-000000000007', 'f1000000-0000-4000-8000-000000000002', NULL, NULL, 6, now() - interval '90 minutes', now()),
  ('e0000000-0000-4000-8000-000000000022', 'b0000000-0000-4000-8000-000000000001', 'Strip 3', now() - interval '60 minutes', now() - interval '60 minutes', now() - interval '52 minutes', 'a0000000-0000-4000-8000-000000000101', 180, 5, 3, 'ended', 'd0000000-0000-4000-8000-000000000018', 'd0000000-0000-4000-8000-000000000019', 'f1000000-0000-4000-8000-000000000003', NULL, NULL, 1, now() - interval '90 minutes', now()),
  ('e0000000-0000-4000-8000-000000000023', 'b0000000-0000-4000-8000-000000000001', 'Strip 3', now() - interval '50 minutes', now() - interval '50 minutes', now() - interval '42 minutes', 'a0000000-0000-4000-8000-000000000101', 180, 5, 3, 'ended', 'd0000000-0000-4000-8000-000000000021', 'd0000000-0000-4000-8000-000000000026', 'f1000000-0000-4000-8000-000000000003', NULL, NULL, 2, now() - interval '90 minutes', now()),
  ('e0000000-0000-4000-8000-000000000024', 'b0000000-0000-4000-8000-000000000001', 'Strip 3', now() - interval '40 minutes', now() - interval '40 minutes', now() - interval '32 minutes', 'a0000000-0000-4000-8000-000000000101', 180, 5, 3, 'ended', 'd0000000-0000-4000-8000-000000000018', 'd0000000-0000-4000-8000-000000000021', 'f1000000-0000-4000-8000-000000000003', NULL, NULL, 3, now() - interval '90 minutes', now()),
  ('e0000000-0000-4000-8000-000000000025', 'b0000000-0000-4000-8000-000000000001', 'Strip 3', now() - interval '30 minutes', now() - interval '30 minutes', now() - interval '22 minutes', 'a0000000-0000-4000-8000-000000000101', 180, 5, 3, 'ended', 'd0000000-0000-4000-8000-000000000019', 'd0000000-0000-4000-8000-000000000026', 'f1000000-0000-4000-8000-000000000003', NULL, NULL, 4, now() - interval '90 minutes', now()),
  ('e0000000-0000-4000-8000-000000000026', 'b0000000-0000-4000-8000-000000000001', 'Strip 3', now() - interval '20 minutes', now() - interval '20 minutes', now() - interval '12 minutes', 'a0000000-0000-4000-8000-000000000101', 180, 5, 3, 'ended', 'd0000000-0000-4000-8000-000000000018', 'd0000000-0000-4000-8000-000000000026', 'f1000000-0000-4000-8000-000000000003', NULL, NULL, 5, now() - interval '90 minutes', now()),
  ('e0000000-0000-4000-8000-000000000027', 'b0000000-0000-4000-8000-000000000001', 'Strip 3', now() - interval '10 minutes', now() - interval '10 minutes', now() - interval '2 minutes', 'a0000000-0000-4000-8000-000000000101', 180, 5, 3, 'ended', 'd0000000-0000-4000-8000-000000000019', 'd0000000-0000-4000-8000-000000000021', 'f1000000-0000-4000-8000-000000000003', NULL, NULL, 6, now() - interval '90 minutes', now()),
  ('e0000000-0000-4000-8000-000000000028', 'b0000000-0000-4000-8000-000000000001', 'Strip 4', now() - interval '60 minutes', now() - interval '60 minutes', now() - interval '52 minutes', 'a0000000-0000-4000-8000-000000000102', 180, 5, 4, 'ended', 'd0000000-0000-4000-8000-000000000017', 'd0000000-0000-4000-8000-000000000020', 'f1000000-0000-4000-8000-000000000004', NULL, NULL, 1, now() - interval '90 minutes', now()),
  ('e0000000-0000-4000-8000-000000000029', 'b0000000-0000-4000-8000-000000000001', 'Strip 4', now() - interval '50 minutes', now() - interval '50 minutes', now() - interval '42 minutes', 'a0000000-0000-4000-8000-000000000102', 180, 5, 4, 'ended', 'd0000000-0000-4000-8000-000000000024', 'd0000000-0000-4000-8000-000000000031', 'f1000000-0000-4000-8000-000000000004', NULL, NULL, 2, now() - interval '90 minutes', now()),
  ('e0000000-0000-4000-8000-000000000030', 'b0000000-0000-4000-8000-000000000001', 'Strip 4', now() - interval '40 minutes', now() - interval '40 minutes', now() - interval '32 minutes', 'a0000000-0000-4000-8000-000000000102', 180, 5, 4, 'ended', 'd0000000-0000-4000-8000-000000000017', 'd0000000-0000-4000-8000-000000000024', 'f1000000-0000-4000-8000-000000000004', NULL, NULL, 3, now() - interval '90 minutes', now()),
  ('e0000000-0000-4000-8000-000000000031', 'b0000000-0000-4000-8000-000000000001', 'Strip 4', now() - interval '30 minutes', now() - interval '30 minutes', now() - interval '22 minutes', 'a0000000-0000-4000-8000-000000000102', 180, 5, 4, 'ended', 'd0000000-0000-4000-8000-000000000020', 'd0000000-0000-4000-8000-000000000031', 'f1000000-0000-4000-8000-000000000004', NULL, NULL, 4, now() - interval '90 minutes', now()),
  ('e0000000-0000-4000-8000-000000000032', 'b0000000-0000-4000-8000-000000000001', 'Strip 4', now() - interval '20 minutes', now() - interval '20 minutes', now() - interval '12 minutes', 'a0000000-0000-4000-8000-000000000102', 180, 5, 4, 'ended', 'd0000000-0000-4000-8000-000000000017', 'd0000000-0000-4000-8000-000000000031', 'f1000000-0000-4000-8000-000000000004', NULL, NULL, 5, now() - interval '90 minutes', now()),
  ('e0000000-0000-4000-8000-000000000033', 'b0000000-0000-4000-8000-000000000001', 'Strip 4', now() - interval '10 minutes', now() - interval '10 minutes', now() - interval '2 minutes', 'a0000000-0000-4000-8000-000000000102', 180, 5, 4, 'ended', 'd0000000-0000-4000-8000-000000000020', 'd0000000-0000-4000-8000-000000000024', 'f1000000-0000-4000-8000-000000000004', NULL, NULL, 6, now() - interval '90 minutes', now()),
  ('e0000000-0000-4000-8000-000000000034', 'b0000000-0000-4000-8000-000000000001', 'Strip 5', now() - interval '60 minutes', now() - interval '60 minutes', now() - interval '52 minutes', 'a0000000-0000-4000-8000-000000000103', 180, 5, 5, 'ended', 'd0000000-0000-4000-8000-000000000022', 'd0000000-0000-4000-8000-000000000023', 'f1000000-0000-4000-8000-000000000005', NULL, NULL, 1, now() - interval '90 minutes', now()),
  ('e0000000-0000-4000-8000-000000000035', 'b0000000-0000-4000-8000-000000000001', 'Strip 5', now() - interval '44 minutes', now() - interval '44 minutes', now() - interval '36 minutes', 'a0000000-0000-4000-8000-000000000103', 180, 5, 5, 'ended', 'd0000000-0000-4000-8000-000000000025', 'd0000000-0000-4000-8000-000000000029', 'f1000000-0000-4000-8000-000000000005', NULL, NULL, 2, now() - interval '90 minutes', now()),
  ('e0000000-0000-4000-8000-000000000036', 'b0000000-0000-4000-8000-000000000001', 'Strip 5', now() - interval '28 minutes', now() - interval '28 minutes', now() - interval '20 minutes', 'a0000000-0000-4000-8000-000000000103', 180, 5, 5, 'ended', 'd0000000-0000-4000-8000-000000000022', 'd0000000-0000-4000-8000-000000000025', 'f1000000-0000-4000-8000-000000000005', NULL, NULL, 3, now() - interval '90 minutes', now()),
  ('e0000000-0000-4000-8000-000000000037', 'b0000000-0000-4000-8000-000000000001', 'Strip 5', now() - interval '12 minutes', now() - interval '12 minutes', NULL, 'a0000000-0000-4000-8000-000000000103', 180, 5, 5, 'active', 'd0000000-0000-4000-8000-000000000023', 'd0000000-0000-4000-8000-000000000029', 'f1000000-0000-4000-8000-000000000005', NULL, NULL, 4, now() - interval '90 minutes', now()),
  ('e0000000-0000-4000-8000-000000000038', 'b0000000-0000-4000-8000-000000000001', 'Strip 5', now() + interval '4 minutes', NULL, NULL, 'a0000000-0000-4000-8000-000000000103', 180, 5, 5, 'upcoming', 'd0000000-0000-4000-8000-000000000022', 'd0000000-0000-4000-8000-000000000029', 'f1000000-0000-4000-8000-000000000005', NULL, NULL, 5, now() - interval '90 minutes', now()),
  ('e0000000-0000-4000-8000-000000000039', 'b0000000-0000-4000-8000-000000000001', 'Strip 5', now() + interval '14 minutes', NULL, NULL, 'a0000000-0000-4000-8000-000000000103', 180, 5, 5, 'upcoming', 'd0000000-0000-4000-8000-000000000023', 'd0000000-0000-4000-8000-000000000025', 'f1000000-0000-4000-8000-000000000005', NULL, NULL, 6, now() - interval '90 minutes', now()),
  ('e0000000-0000-4000-8000-000000000040', 'b0000000-0000-4000-8000-000000000001', 'Strip 6', now() - interval '60 minutes', now() - interval '60 minutes', now() - interval '52 minutes', 'a0000000-0000-4000-8000-000000000104', 180, 5, 6, 'ended', 'd0000000-0000-4000-8000-000000000027', 'd0000000-0000-4000-8000-000000000028', 'f1000000-0000-4000-8000-000000000006', NULL, NULL, 1, now() - interval '90 minutes', now()),
  ('e0000000-0000-4000-8000-000000000041', 'b0000000-0000-4000-8000-000000000001', 'Strip 6', now() - interval '50 minutes', now() - interval '50 minutes', now() - interval '42 minutes', 'a0000000-0000-4000-8000-000000000104', 180, 5, 6, 'ended', 'd0000000-0000-4000-8000-000000000030', 'd0000000-0000-4000-8000-000000000032', 'f1000000-0000-4000-8000-000000000006', NULL, NULL, 2, now() - interval '90 minutes', now()),
  ('e0000000-0000-4000-8000-000000000042', 'b0000000-0000-4000-8000-000000000001', 'Strip 6', now() - interval '40 minutes', now() - interval '40 minutes', now() - interval '32 minutes', 'a0000000-0000-4000-8000-000000000104', 180, 5, 6, 'ended', 'd0000000-0000-4000-8000-000000000027', 'd0000000-0000-4000-8000-000000000030', 'f1000000-0000-4000-8000-000000000006', NULL, NULL, 3, now() - interval '90 minutes', now()),
  ('e0000000-0000-4000-8000-000000000043', 'b0000000-0000-4000-8000-000000000001', 'Strip 6', now() - interval '30 minutes', now() - interval '30 minutes', now() - interval '22 minutes', 'a0000000-0000-4000-8000-000000000104', 180, 5, 6, 'ended', 'd0000000-0000-4000-8000-000000000028', 'd0000000-0000-4000-8000-000000000032', 'f1000000-0000-4000-8000-000000000006', NULL, NULL, 4, now() - interval '90 minutes', now()),
  ('e0000000-0000-4000-8000-000000000044', 'b0000000-0000-4000-8000-000000000001', 'Strip 6', now() - interval '20 minutes', now() - interval '20 minutes', now() - interval '12 minutes', 'a0000000-0000-4000-8000-000000000104', 180, 5, 6, 'ended', 'd0000000-0000-4000-8000-000000000027', 'd0000000-0000-4000-8000-000000000032', 'f1000000-0000-4000-8000-000000000006', NULL, NULL, 5, now() - interval '90 minutes', now()),
  ('e0000000-0000-4000-8000-000000000045', 'b0000000-0000-4000-8000-000000000001', 'Strip 6', now() - interval '9 minutes', now() - interval '9 minutes', NULL, 'a0000000-0000-4000-8000-000000000104', 180, 5, 6, 'active', 'd0000000-0000-4000-8000-000000000028', 'd0000000-0000-4000-8000-000000000030', 'f1000000-0000-4000-8000-000000000006', NULL, NULL, 6, now() - interval '90 minutes', now()),
  ('e0000000-0000-4000-8000-000000000046', 'b0000000-0000-4000-8000-000000000003', 'Strip 1', now() - interval '90 days' + interval '60 minutes', now() - interval '90 days' + interval '60 minutes', now() - interval '90 days' + interval '69 minutes', 'a0000000-0000-4000-8000-000000000003', 180, 5, 1, 'ended', 'd0000000-0000-4000-8000-000000000013', 'd0000000-0000-4000-8000-000000000014', 'f1000000-0000-4000-8000-000000000007', NULL, NULL, 1, now() - interval '90 days' + interval '30 minutes', now()),
  ('e0000000-0000-4000-8000-000000000047', 'b0000000-0000-4000-8000-000000000003', 'Strip 1', now() - interval '90 days' + interval '71 minutes', now() - interval '90 days' + interval '71 minutes', now() - interval '90 days' + interval '80 minutes', 'a0000000-0000-4000-8000-000000000003', 180, 5, 1, 'ended', 'd0000000-0000-4000-8000-000000000015', 'd0000000-0000-4000-8000-000000000016', 'f1000000-0000-4000-8000-000000000007', NULL, NULL, 2, now() - interval '90 days' + interval '30 minutes', now()),
  ('e0000000-0000-4000-8000-000000000048', 'b0000000-0000-4000-8000-000000000003', 'Strip 1', now() - interval '90 days' + interval '82 minutes', now() - interval '90 days' + interval '82 minutes', now() - interval '90 days' + interval '91 minutes', 'a0000000-0000-4000-8000-000000000003', 180, 5, 1, 'ended', 'd0000000-0000-4000-8000-000000000013', 'd0000000-0000-4000-8000-000000000015', 'f1000000-0000-4000-8000-000000000007', NULL, NULL, 3, now() - interval '90 days' + interval '30 minutes', now()),
  ('e0000000-0000-4000-8000-000000000049', 'b0000000-0000-4000-8000-000000000003', 'Strip 1', now() - interval '90 days' + interval '93 minutes', now() - interval '90 days' + interval '93 minutes', now() - interval '90 days' + interval '102 minutes', 'a0000000-0000-4000-8000-000000000003', 180, 5, 1, 'ended', 'd0000000-0000-4000-8000-000000000014', 'd0000000-0000-4000-8000-000000000016', 'f1000000-0000-4000-8000-000000000007', NULL, NULL, 4, now() - interval '90 days' + interval '30 minutes', now()),
  ('e0000000-0000-4000-8000-000000000050', 'b0000000-0000-4000-8000-000000000003', 'Strip 1', now() - interval '90 days' + interval '104 minutes', now() - interval '90 days' + interval '104 minutes', now() - interval '90 days' + interval '113 minutes', 'a0000000-0000-4000-8000-000000000003', 180, 5, 1, 'ended', 'd0000000-0000-4000-8000-000000000013', 'd0000000-0000-4000-8000-000000000016', 'f1000000-0000-4000-8000-000000000007', NULL, NULL, 5, now() - interval '90 days' + interval '30 minutes', now()),
  ('e0000000-0000-4000-8000-000000000051', 'b0000000-0000-4000-8000-000000000003', 'Strip 1', now() - interval '90 days' + interval '115 minutes', now() - interval '90 days' + interval '115 minutes', now() - interval '90 days' + interval '124 minutes', 'a0000000-0000-4000-8000-000000000003', 180, 5, 1, 'ended', 'd0000000-0000-4000-8000-000000000014', 'd0000000-0000-4000-8000-000000000015', 'f1000000-0000-4000-8000-000000000007', NULL, NULL, 6, now() - interval '90 days' + interval '30 minutes', now()),
  ('e0000000-0000-4000-8000-000000000052', 'b0000000-0000-4000-8000-000000000001', 'Strip 7', now() - interval '100 minutes', now() - interval '100 minutes', now() - interval '93 minutes', 'a0000000-0000-4000-8000-000000000105', 180, 5, 1, 'ended', 'd0000000-0000-4000-8000-000000000045', 'd0000000-0000-4000-8000-000000000047', 'f1000000-0000-4000-8000-000000000008', NULL, NULL, 1, now() - interval '120 minutes', now()),
  ('e0000000-0000-4000-8000-000000000053', 'b0000000-0000-4000-8000-000000000001', 'Strip 7', now() - interval '92 minutes', now() - interval '92 minutes', now() - interval '85 minutes', 'a0000000-0000-4000-8000-000000000105', 180, 5, 1, 'ended', 'd0000000-0000-4000-8000-000000000049', 'd0000000-0000-4000-8000-000000000051', 'f1000000-0000-4000-8000-000000000008', NULL, NULL, 2, now() - interval '120 minutes', now()),
  ('e0000000-0000-4000-8000-000000000054', 'b0000000-0000-4000-8000-000000000001', 'Strip 7', now() - interval '84 minutes', now() - interval '84 minutes', now() - interval '77 minutes', 'a0000000-0000-4000-8000-000000000105', 180, 5, 1, 'ended', 'd0000000-0000-4000-8000-000000000045', 'd0000000-0000-4000-8000-000000000049', 'f1000000-0000-4000-8000-000000000008', NULL, NULL, 3, now() - interval '120 minutes', now()),
  ('e0000000-0000-4000-8000-000000000055', 'b0000000-0000-4000-8000-000000000001', 'Strip 7', now() - interval '76 minutes', now() - interval '76 minutes', now() - interval '69 minutes', 'a0000000-0000-4000-8000-000000000105', 180, 5, 1, 'ended', 'd0000000-0000-4000-8000-000000000047', 'd0000000-0000-4000-8000-000000000051', 'f1000000-0000-4000-8000-000000000008', NULL, NULL, 4, now() - interval '120 minutes', now()),
  ('e0000000-0000-4000-8000-000000000056', 'b0000000-0000-4000-8000-000000000001', 'Strip 7', now() - interval '68 minutes', now() - interval '68 minutes', now() - interval '61 minutes', 'a0000000-0000-4000-8000-000000000105', 180, 5, 1, 'ended', 'd0000000-0000-4000-8000-000000000045', 'd0000000-0000-4000-8000-000000000051', 'f1000000-0000-4000-8000-000000000008', NULL, NULL, 5, now() - interval '120 minutes', now()),
  ('e0000000-0000-4000-8000-000000000057', 'b0000000-0000-4000-8000-000000000001', 'Strip 7', now() - interval '60 minutes', now() - interval '60 minutes', now() - interval '53 minutes', 'a0000000-0000-4000-8000-000000000105', 180, 5, 1, 'ended', 'd0000000-0000-4000-8000-000000000047', 'd0000000-0000-4000-8000-000000000049', 'f1000000-0000-4000-8000-000000000008', NULL, NULL, 6, now() - interval '120 minutes', now()),
  ('e0000000-0000-4000-8000-000000000058', 'b0000000-0000-4000-8000-000000000001', 'Strip 8', now() - interval '100 minutes', now() - interval '100 minutes', now() - interval '93 minutes', 'a0000000-0000-4000-8000-000000000106', 180, 5, 2, 'ended', 'd0000000-0000-4000-8000-000000000046', 'd0000000-0000-4000-8000-000000000048', 'f1000000-0000-4000-8000-000000000009', NULL, NULL, 1, now() - interval '120 minutes', now()),
  ('e0000000-0000-4000-8000-000000000059', 'b0000000-0000-4000-8000-000000000001', 'Strip 8', now() - interval '92 minutes', now() - interval '92 minutes', now() - interval '85 minutes', 'a0000000-0000-4000-8000-000000000106', 180, 5, 2, 'ended', 'd0000000-0000-4000-8000-000000000050', 'd0000000-0000-4000-8000-000000000052', 'f1000000-0000-4000-8000-000000000009', NULL, NULL, 2, now() - interval '120 minutes', now()),
  ('e0000000-0000-4000-8000-000000000060', 'b0000000-0000-4000-8000-000000000001', 'Strip 8', now() - interval '84 minutes', now() - interval '84 minutes', now() - interval '77 minutes', 'a0000000-0000-4000-8000-000000000106', 180, 5, 2, 'ended', 'd0000000-0000-4000-8000-000000000046', 'd0000000-0000-4000-8000-000000000050', 'f1000000-0000-4000-8000-000000000009', NULL, NULL, 3, now() - interval '120 minutes', now()),
  ('e0000000-0000-4000-8000-000000000061', 'b0000000-0000-4000-8000-000000000001', 'Strip 8', now() - interval '76 minutes', now() - interval '76 minutes', now() - interval '69 minutes', 'a0000000-0000-4000-8000-000000000106', 180, 5, 2, 'ended', 'd0000000-0000-4000-8000-000000000048', 'd0000000-0000-4000-8000-000000000052', 'f1000000-0000-4000-8000-000000000009', NULL, NULL, 4, now() - interval '120 minutes', now()),
  ('e0000000-0000-4000-8000-000000000062', 'b0000000-0000-4000-8000-000000000001', 'Strip 8', now() - interval '68 minutes', now() - interval '68 minutes', now() - interval '61 minutes', 'a0000000-0000-4000-8000-000000000106', 180, 5, 2, 'ended', 'd0000000-0000-4000-8000-000000000046', 'd0000000-0000-4000-8000-000000000052', 'f1000000-0000-4000-8000-000000000009', NULL, NULL, 5, now() - interval '120 minutes', now()),
  ('e0000000-0000-4000-8000-000000000063', 'b0000000-0000-4000-8000-000000000001', 'Strip 8', now() - interval '60 minutes', now() - interval '60 minutes', now() - interval '53 minutes', 'a0000000-0000-4000-8000-000000000106', 180, 5, 2, 'ended', 'd0000000-0000-4000-8000-000000000048', 'd0000000-0000-4000-8000-000000000050', 'f1000000-0000-4000-8000-000000000009', NULL, NULL, 6, now() - interval '120 minutes', now()),
  ('e0000000-0000-4000-8000-000000000015', 'b0000000-0000-4000-8000-000000000003', 'Strip 1', now() - interval '90 days' + interval '300 minutes', now() - interval '90 days' + interval '300 minutes', now() - interval '90 days' + interval '320 minutes', 'a0000000-0000-4000-8000-000000000003', 540, 15, 0, 'ended', 'd0000000-0000-4000-8000-000000000013', 'd0000000-0000-4000-8000-000000000014', NULL, 'f0000000-0000-4000-8000-000000000001', 4, 1, now() - interval '90 days' + interval '270 minutes', now()),
  ('e0000000-0000-4000-8000-000000000016', 'b0000000-0000-4000-8000-000000000003', 'Strip 2', now() - interval '90 days' + interval '300 minutes', now() - interval '90 days' + interval '300 minutes', now() - interval '90 days' + interval '325 minutes', 'a0000000-0000-4000-8000-000000000003', 540, 15, 0, 'ended', 'd0000000-0000-4000-8000-000000000015', 'd0000000-0000-4000-8000-000000000016', NULL, 'f0000000-0000-4000-8000-000000000001', 4, 2, now() - interval '90 days' + interval '270 minutes', now()),
  ('e0000000-0000-4000-8000-000000000017', 'b0000000-0000-4000-8000-000000000003', 'Strip 1', now() - interval '90 days' + interval '420 minutes', now() - interval '90 days' + interval '420 minutes', now() - interval '90 days' + interval '450 minutes', 'a0000000-0000-4000-8000-000000000003', 540, 15, 0, 'ended', 'd0000000-0000-4000-8000-000000000013', 'd0000000-0000-4000-8000-000000000015', NULL, 'f0000000-0000-4000-8000-000000000001', 2, 1, now() - interval '90 days' + interval '390 minutes', now()),
  ('e0000000-0000-4000-8000-000000000064', 'b0000000-0000-4000-8000-000000000001', 'Strip 7', now() - interval '40 minutes', now() - interval '40 minutes', now() - interval '30 minutes', 'a0000000-0000-4000-8000-000000000105', 540, 15, 0, 'ended', 'd0000000-0000-4000-8000-000000000045', 'd0000000-0000-4000-8000-000000000052', NULL, 'f0000000-0000-4000-8000-000000000005', 8, 1, now() - interval '70 minutes', now()),
  ('e0000000-0000-4000-8000-000000000065', 'b0000000-0000-4000-8000-000000000001', 'Strip 8', now() - interval '40 minutes', now() - interval '40 minutes', now() - interval '28 minutes', 'a0000000-0000-4000-8000-000000000106', 540, 15, 0, 'ended', 'd0000000-0000-4000-8000-000000000047', 'd0000000-0000-4000-8000-000000000050', NULL, 'f0000000-0000-4000-8000-000000000005', 8, 2, now() - interval '70 minutes', now()),
  ('e0000000-0000-4000-8000-000000000066', 'b0000000-0000-4000-8000-000000000001', 'Strip 7', now() - interval '26 minutes', now() - interval '26 minutes', now() - interval '14 minutes', 'a0000000-0000-4000-8000-000000000105', 540, 15, 0, 'ended', 'd0000000-0000-4000-8000-000000000046', 'd0000000-0000-4000-8000-000000000051', NULL, 'f0000000-0000-4000-8000-000000000005', 8, 3, now() - interval '56 minutes', now()),
  ('e0000000-0000-4000-8000-000000000067', 'b0000000-0000-4000-8000-000000000001', 'Strip 8', now() - interval '24 minutes', now() - interval '24 minutes', NULL, 'a0000000-0000-4000-8000-000000000106', 540, 15, 0, 'active', 'd0000000-0000-4000-8000-000000000048', 'd0000000-0000-4000-8000-000000000049', NULL, 'f0000000-0000-4000-8000-000000000005', 8, 4, now() - interval '54 minutes', now()),
  ('e0000000-0000-4000-8000-000000000068', 'b0000000-0000-4000-8000-000000000001', 'Strip 7', now() - interval '10 minutes', now() - interval '10 minutes', NULL, 'a0000000-0000-4000-8000-000000000105', 540, 15, 0, 'active', 'd0000000-0000-4000-8000-000000000045', 'd0000000-0000-4000-8000-000000000050', NULL, 'f0000000-0000-4000-8000-000000000005', 4, 1, now() - interval '40 minutes', now())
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

-- Senior Mixed Épée's pools 1 and 2 and Open Mixed Épée's tableau, touch by touch.
-- Maya's live bout against Diego has a revoked touch, so replay has something to show.
-- Each winner reaches the target on the last touch.
INSERT INTO scorings (id, created_by, points, competitor_id, bout_id, revoked_at, revoked_by, created_at, updated_at) VALUES
  (1,  'a0000000-0000-4000-8000-000000000002', 1, 'd0000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-000000000001', NULL,                          NULL,                                   now() - interval '59 minutes', now() - interval '59 minutes'),
  (2,  'a0000000-0000-4000-8000-000000000002', 1, 'd0000000-0000-4000-8000-000000000002', 'e0000000-0000-4000-8000-000000000001', NULL,                          NULL,                                   now() - interval '58 minutes', now() - interval '58 minutes'),
  (3,  'a0000000-0000-4000-8000-000000000002', 1, 'd0000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-000000000001', NULL,                          NULL,                                   now() - interval '57 minutes', now() - interval '57 minutes'),
  (4,  'a0000000-0000-4000-8000-000000000002', 1, 'd0000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-000000000001', NULL,                          NULL,                                   now() - interval '55 minutes', now() - interval '55 minutes'),
  (5,  'a0000000-0000-4000-8000-000000000002', 1, 'd0000000-0000-4000-8000-000000000002', 'e0000000-0000-4000-8000-000000000001', NULL,                          NULL,                                   now() - interval '54 minutes', now() - interval '54 minutes'),
  (6,  'a0000000-0000-4000-8000-000000000002', 1, 'd0000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-000000000001', NULL,                          NULL,                                   now() - interval '52 minutes', now() - interval '52 minutes'),
  (7,  'a0000000-0000-4000-8000-000000000002', 1, 'd0000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-000000000001', NULL,                          NULL,                                   now() - interval '51 minutes', now() - interval '51 minutes'),
  (8,  'a0000000-0000-4000-8000-000000000002', 1, 'd0000000-0000-4000-8000-000000000004', 'e0000000-0000-4000-8000-000000000005', NULL,                          NULL,                                   now() - interval '4 minutes',   now() - interval '4 minutes'),
  (9,  'a0000000-0000-4000-8000-000000000002', 1, 'd0000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-000000000005', NULL,                          NULL,                                   now() - interval '3 minutes',   now() - interval '3 minutes'),
  (10, 'a0000000-0000-4000-8000-000000000002', 1, 'd0000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-000000000005', now() - interval '2 minutes', 'a0000000-0000-4000-8000-000000000002', now() - interval '150 seconds', now() - interval '2 minutes'),
  (11, 'a0000000-0000-4000-8000-000000000002', 1, 'd0000000-0000-4000-8000-000000000004', 'e0000000-0000-4000-8000-000000000005', NULL,                          NULL,                                   now() - interval '1 minute',    now() - interval '1 minute'),
  (12, 'a0000000-0000-4000-8000-000000000002', 1, 'd0000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-000000000005', NULL,                          NULL,                                   now() - interval '30 seconds',  now() - interval '30 seconds'),
  (13, 'a0000000-0000-4000-8000-000000000002', 1, 'd0000000-0000-4000-8000-000000000004', 'e0000000-0000-4000-8000-000000000002', NULL, NULL, now() - interval '45 minutes' + interval '66 seconds', now() - interval '45 minutes' + interval '66 seconds'),
  (14, 'a0000000-0000-4000-8000-000000000002', 1, 'd0000000-0000-4000-8000-000000000003', 'e0000000-0000-4000-8000-000000000002', NULL, NULL, now() - interval '45 minutes' + interval '132 seconds', now() - interval '45 minutes' + interval '132 seconds'),
  (15, 'a0000000-0000-4000-8000-000000000002', 1, 'd0000000-0000-4000-8000-000000000004', 'e0000000-0000-4000-8000-000000000002', NULL, NULL, now() - interval '45 minutes' + interval '198 seconds', now() - interval '45 minutes' + interval '198 seconds'),
  (16, 'a0000000-0000-4000-8000-000000000002', 1, 'd0000000-0000-4000-8000-000000000003', 'e0000000-0000-4000-8000-000000000002', NULL, NULL, now() - interval '45 minutes' + interval '264 seconds', now() - interval '45 minutes' + interval '264 seconds'),
  (17, 'a0000000-0000-4000-8000-000000000002', 1, 'd0000000-0000-4000-8000-000000000004', 'e0000000-0000-4000-8000-000000000002', NULL, NULL, now() - interval '45 minutes' + interval '330 seconds', now() - interval '45 minutes' + interval '330 seconds'),
  (18, 'a0000000-0000-4000-8000-000000000002', 1, 'd0000000-0000-4000-8000-000000000003', 'e0000000-0000-4000-8000-000000000002', NULL, NULL, now() - interval '45 minutes' + interval '396 seconds', now() - interval '45 minutes' + interval '396 seconds'),
  (19, 'a0000000-0000-4000-8000-000000000002', 1, 'd0000000-0000-4000-8000-000000000003', 'e0000000-0000-4000-8000-000000000002', NULL, NULL, now() - interval '45 minutes' + interval '462 seconds', now() - interval '45 minutes' + interval '462 seconds'),
  (20, 'a0000000-0000-4000-8000-000000000002', 1, 'd0000000-0000-4000-8000-000000000003', 'e0000000-0000-4000-8000-000000000002', NULL, NULL, now() - interval '45 minutes' + interval '528 seconds', now() - interval '45 minutes' + interval '528 seconds'),
  (21, 'a0000000-0000-4000-8000-000000000002', 1, 'd0000000-0000-4000-8000-000000000003', 'e0000000-0000-4000-8000-000000000003', NULL, NULL, now() - interval '30 minutes' + interval '60 seconds', now() - interval '30 minutes' + interval '60 seconds'),
  (22, 'a0000000-0000-4000-8000-000000000002', 1, 'd0000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-000000000003', NULL, NULL, now() - interval '30 minutes' + interval '120 seconds', now() - interval '30 minutes' + interval '120 seconds'),
  (23, 'a0000000-0000-4000-8000-000000000002', 1, 'd0000000-0000-4000-8000-000000000003', 'e0000000-0000-4000-8000-000000000003', NULL, NULL, now() - interval '30 minutes' + interval '180 seconds', now() - interval '30 minutes' + interval '180 seconds'),
  (24, 'a0000000-0000-4000-8000-000000000002', 1, 'd0000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-000000000003', NULL, NULL, now() - interval '30 minutes' + interval '240 seconds', now() - interval '30 minutes' + interval '240 seconds'),
  (25, 'a0000000-0000-4000-8000-000000000002', 1, 'd0000000-0000-4000-8000-000000000003', 'e0000000-0000-4000-8000-000000000003', NULL, NULL, now() - interval '30 minutes' + interval '300 seconds', now() - interval '30 minutes' + interval '300 seconds'),
  (26, 'a0000000-0000-4000-8000-000000000002', 1, 'd0000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-000000000003', NULL, NULL, now() - interval '30 minutes' + interval '360 seconds', now() - interval '30 minutes' + interval '360 seconds'),
  (27, 'a0000000-0000-4000-8000-000000000002', 1, 'd0000000-0000-4000-8000-000000000003', 'e0000000-0000-4000-8000-000000000003', NULL, NULL, now() - interval '30 minutes' + interval '420 seconds', now() - interval '30 minutes' + interval '420 seconds'),
  (28, 'a0000000-0000-4000-8000-000000000002', 1, 'd0000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-000000000003', NULL, NULL, now() - interval '30 minutes' + interval '480 seconds', now() - interval '30 minutes' + interval '480 seconds'),
  (29, 'a0000000-0000-4000-8000-000000000002', 1, 'd0000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-000000000003', NULL, NULL, now() - interval '30 minutes' + interval '540 seconds', now() - interval '30 minutes' + interval '540 seconds'),
  (30, 'a0000000-0000-4000-8000-000000000002', 1, 'd0000000-0000-4000-8000-000000000002', 'e0000000-0000-4000-8000-000000000004', NULL, NULL, now() - interval '15 minutes' + interval '75 seconds', now() - interval '15 minutes' + interval '75 seconds'),
  (31, 'a0000000-0000-4000-8000-000000000002', 1, 'd0000000-0000-4000-8000-000000000004', 'e0000000-0000-4000-8000-000000000004', NULL, NULL, now() - interval '15 minutes' + interval '150 seconds', now() - interval '15 minutes' + interval '150 seconds'),
  (32, 'a0000000-0000-4000-8000-000000000002', 1, 'd0000000-0000-4000-8000-000000000004', 'e0000000-0000-4000-8000-000000000004', NULL, NULL, now() - interval '15 minutes' + interval '225 seconds', now() - interval '15 minutes' + interval '225 seconds'),
  (33, 'a0000000-0000-4000-8000-000000000002', 1, 'd0000000-0000-4000-8000-000000000002', 'e0000000-0000-4000-8000-000000000004', NULL, NULL, now() - interval '15 minutes' + interval '300 seconds', now() - interval '15 minutes' + interval '300 seconds'),
  (34, 'a0000000-0000-4000-8000-000000000002', 1, 'd0000000-0000-4000-8000-000000000004', 'e0000000-0000-4000-8000-000000000004', NULL, NULL, now() - interval '15 minutes' + interval '375 seconds', now() - interval '15 minutes' + interval '375 seconds'),
  (35, 'a0000000-0000-4000-8000-000000000002', 1, 'd0000000-0000-4000-8000-000000000004', 'e0000000-0000-4000-8000-000000000004', NULL, NULL, now() - interval '15 minutes' + interval '450 seconds', now() - interval '15 minutes' + interval '450 seconds'),
  (36, 'a0000000-0000-4000-8000-000000000002', 1, 'd0000000-0000-4000-8000-000000000004', 'e0000000-0000-4000-8000-000000000004', NULL, NULL, now() - interval '15 minutes' + interval '525 seconds', now() - interval '15 minutes' + interval '525 seconds'),
  (37, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000006', 'e0000000-0000-4000-8000-000000000007', NULL, NULL, now() - interval '1 hour' + interval '85 seconds', now() - interval '1 hour' + interval '85 seconds'),
  (38, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000005', 'e0000000-0000-4000-8000-000000000007', NULL, NULL, now() - interval '1 hour' + interval '170 seconds', now() - interval '1 hour' + interval '170 seconds'),
  (39, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000005', 'e0000000-0000-4000-8000-000000000007', NULL, NULL, now() - interval '1 hour' + interval '255 seconds', now() - interval '1 hour' + interval '255 seconds'),
  (40, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000005', 'e0000000-0000-4000-8000-000000000007', NULL, NULL, now() - interval '1 hour' + interval '340 seconds', now() - interval '1 hour' + interval '340 seconds'),
  (41, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000005', 'e0000000-0000-4000-8000-000000000007', NULL, NULL, now() - interval '1 hour' + interval '425 seconds', now() - interval '1 hour' + interval '425 seconds'),
  (42, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000005', 'e0000000-0000-4000-8000-000000000007', NULL, NULL, now() - interval '1 hour' + interval '510 seconds', now() - interval '1 hour' + interval '510 seconds'),
  (43, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000007', 'e0000000-0000-4000-8000-000000000008', NULL, NULL, now() - interval '45 minutes' + interval '60 seconds', now() - interval '45 minutes' + interval '60 seconds'),
  (44, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000008', 'e0000000-0000-4000-8000-000000000008', NULL, NULL, now() - interval '45 minutes' + interval '120 seconds', now() - interval '45 minutes' + interval '120 seconds'),
  (45, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000007', 'e0000000-0000-4000-8000-000000000008', NULL, NULL, now() - interval '45 minutes' + interval '180 seconds', now() - interval '45 minutes' + interval '180 seconds'),
  (46, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000008', 'e0000000-0000-4000-8000-000000000008', NULL, NULL, now() - interval '45 minutes' + interval '240 seconds', now() - interval '45 minutes' + interval '240 seconds'),
  (47, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000007', 'e0000000-0000-4000-8000-000000000008', NULL, NULL, now() - interval '45 minutes' + interval '300 seconds', now() - interval '45 minutes' + interval '300 seconds'),
  (48, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000008', 'e0000000-0000-4000-8000-000000000008', NULL, NULL, now() - interval '45 minutes' + interval '360 seconds', now() - interval '45 minutes' + interval '360 seconds'),
  (49, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000007', 'e0000000-0000-4000-8000-000000000008', NULL, NULL, now() - interval '45 minutes' + interval '420 seconds', now() - interval '45 minutes' + interval '420 seconds'),
  (50, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000008', 'e0000000-0000-4000-8000-000000000008', NULL, NULL, now() - interval '45 minutes' + interval '480 seconds', now() - interval '45 minutes' + interval '480 seconds'),
  (51, 'a0000000-0000-4000-8000-000000000003', 1, 'd0000000-0000-4000-8000-000000000008', 'e0000000-0000-4000-8000-000000000008', NULL, NULL, now() - interval '45 minutes' + interval '540 seconds', now() - interval '45 minutes' + interval '540 seconds'),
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

-- Touches for every other bout, built from its score: the trailing fencer and the
-- leader alternate, then the leader scores the rest, so a winner ends the bout on
-- the last touch. They are spread evenly over the bout, and their ids start at
-- 10001, clear of the ones above and of rows the API has added to a dev database.
INSERT INTO scorings (id, created_by, points, competitor_id, bout_id, created_at, updated_at)
SELECT
  10000 + row_number() OVER (ORDER BY s.bout_id, t.k),
  b.referee_id, 1,
  CASE WHEN (t.k <= 2 * least(s.score_1, s.score_2) AND t.k % 2 = 1) = (s.score_1 >= s.score_2)
    THEN b.competitor_2_id ELSE b.competitor_1_id END,
  b.id, touched_at, touched_at
FROM (VALUES
  ('e0000000-0000-4000-8000-000000000022'::uuid, 2, 5),
  ('e0000000-0000-4000-8000-000000000023', 5, 3),
  ('e0000000-0000-4000-8000-000000000024', 5, 4),
  ('e0000000-0000-4000-8000-000000000025', 5, 1),
  ('e0000000-0000-4000-8000-000000000026', 5, 2),
  ('e0000000-0000-4000-8000-000000000027', 5, 3),
  ('e0000000-0000-4000-8000-000000000028', 5, 2),
  ('e0000000-0000-4000-8000-000000000029', 1, 5),
  ('e0000000-0000-4000-8000-000000000030', 5, 0),
  ('e0000000-0000-4000-8000-000000000031', 3, 5),
  ('e0000000-0000-4000-8000-000000000032', 4, 5),
  ('e0000000-0000-4000-8000-000000000033', 5, 4),
  ('e0000000-0000-4000-8000-000000000034', 5, 3),
  ('e0000000-0000-4000-8000-000000000035', 5, 0),
  ('e0000000-0000-4000-8000-000000000036', 3, 5),
  ('e0000000-0000-4000-8000-000000000037', 2, 1),
  ('e0000000-0000-4000-8000-000000000040', 5, 4),
  ('e0000000-0000-4000-8000-000000000041', 3, 5),
  ('e0000000-0000-4000-8000-000000000042', 5, 2),
  ('e0000000-0000-4000-8000-000000000043', 5, 2),
  ('e0000000-0000-4000-8000-000000000044', 5, 1),
  ('e0000000-0000-4000-8000-000000000045', 3, 3),
  ('e0000000-0000-4000-8000-000000000046', 5, 1),
  ('e0000000-0000-4000-8000-000000000047', 5, 2),
  ('e0000000-0000-4000-8000-000000000048', 5, 4),
  ('e0000000-0000-4000-8000-000000000049', 3, 5),
  ('e0000000-0000-4000-8000-000000000050', 5, 3),
  ('e0000000-0000-4000-8000-000000000051', 2, 5),
  ('e0000000-0000-4000-8000-000000000052', 5, 3),
  ('e0000000-0000-4000-8000-000000000053', 5, 2),
  ('e0000000-0000-4000-8000-000000000054', 5, 1),
  ('e0000000-0000-4000-8000-000000000055', 5, 4),
  ('e0000000-0000-4000-8000-000000000056', 5, 2),
  ('e0000000-0000-4000-8000-000000000057', 5, 3),
  ('e0000000-0000-4000-8000-000000000058', 5, 4),
  ('e0000000-0000-4000-8000-000000000059', 5, 3),
  ('e0000000-0000-4000-8000-000000000060', 5, 3),
  ('e0000000-0000-4000-8000-000000000061', 5, 1),
  ('e0000000-0000-4000-8000-000000000062', 5, 3),
  ('e0000000-0000-4000-8000-000000000063', 5, 2),
  ('e0000000-0000-4000-8000-000000000064', 15, 6),
  ('e0000000-0000-4000-8000-000000000065', 13, 15),
  ('e0000000-0000-4000-8000-000000000066', 15, 9),
  ('e0000000-0000-4000-8000-000000000067', 10, 8),
  ('e0000000-0000-4000-8000-000000000068', 6, 4)
) AS s(bout_id, score_1, score_2)
JOIN bouts b ON b.id = s.bout_id
CROSS JOIN LATERAL generate_series(1, s.score_1 + s.score_2) AS t(k)
CROSS JOIN LATERAL (SELECT b.started_at + (coalesce(b.completed_at, now()) - b.started_at) * t.k / (s.score_1 + s.score_2 + 1) AS touched_at) AS touch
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

-- A demo tournament in its "Not started" scenario, built like the demo service
-- builds one: private, Alex as admin, Jordan as its referee. Its own rows, since
-- a demo reset clears its event.
INSERT INTO tournaments (id, name, visibility, code, status, created_by, start_time, created_at, updated_at) VALUES
  ('b0000000-0000-4000-8000-0000000000d1', 'Demo · Not started · DMQ7K2', 'private', 'DMQ7K2', 'pending', 'a0000000-0000-4000-8000-000000000001', now() + interval '1 day', now(), now())
ON CONFLICT DO NOTHING;

INSERT INTO tournament_users (user_id, tournament_id, role, created_at, updated_at) VALUES
  ('a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-0000000000d1', 'admin', now(), now()),
  ('a0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-0000000000d1', 'referee', now(), now())
ON CONFLICT DO NOTHING;

INSERT INTO events (id, tournament_id, name, status, start_time, created_at, updated_at, type, weapon, gender, age_category, rating_limit) VALUES
  ('c0000000-0000-4000-8000-0000000000d1', 'b0000000-0000-4000-8000-0000000000d1', 'Men''s Épée', 'upcoming', now() + interval '1 day', now(), now(), 'individual', 'epee', 'male', 'senior', 'open')
ON CONFLICT DO NOTHING;

INSERT INTO demo_tournaments (tournament_id, event_id, referee_id, scenario, created_at, updated_at) VALUES
  ('b0000000-0000-4000-8000-0000000000d1', 'c0000000-0000-4000-8000-0000000000d1', 'a0000000-0000-4000-8000-000000000002', 'created', now(), now())
ON CONFLICT DO NOTHING;

-- Fixed ids bypass the sequence, so move it past them or the API's next insert collides.
-- This has to run after the inserts: before them there is nothing to move it past.
DO $$ BEGIN PERFORM setval('scorings_id_seq', (SELECT max(id) FROM scorings)); END $$;

COMMIT;
