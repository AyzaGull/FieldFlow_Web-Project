-- =====================================================================
-- FieldFlow — demo / development seed data              (version 1.0)
-- Run AFTER schema.sql on an empty database:
--     mysql -u root -p fieldflow < database/seed.sql
-- All dates are relative to CURDATE() so the demo always has "today" data.
-- Seed user ids are fixed (1..6) and job ids are fixed (1..14): the
-- developer prompts and API examples rely on them.
--
-- LOGIN ACCOUNTS (change before any real use):
--   admin@fieldflow.test            Admin@123     Administrator
--   planner@fieldflow.test          Planner@123   Planner
--   ayesha.khan@fieldflow.test      Staff@123     FieldStaff (id 3)
--   bilal.ahmed@fieldflow.test      Staff@123     FieldStaff (id 4)
--   sara.malik@fieldflow.test       Staff@123     FieldStaff (id 5)
--   old.staff@fieldflow.test        Staff@123     FieldStaff, INACTIVE (id 6)
-- =====================================================================
USE fieldflow;

INSERT INTO users (id, full_name, email, password_hash, role, phone, is_active) VALUES
 (1, 'Adeel Admin',   'admin@fieldflow.test',        '$2b$10$aX8qjyuy7uoI0ytY2oxw5OypdprPNu3c8ENPNQpSPlSJDLvZwdcG6', 'Administrator', '+92 300 0000001', 1),
 (2, 'Pari Planner',  'planner@fieldflow.test',      '$2b$10$leou9VM0m0ZvuP97XCRUeex/FP/uzSeErUkNc0QB9JX4.WcomjB62', 'Planner',       '+92 300 0000002', 1),
 (3, 'Ayesha Khan',   'ayesha.khan@fieldflow.test',  '$2b$10$8Wd/ELtHqTnjKgnmHYSAL.IYfkgO0OS35Mkz0g6AxRpB7UdJHk..u', 'FieldStaff',    '+92 300 0000003', 1),
 (4, 'Bilal Ahmed',   'bilal.ahmed@fieldflow.test',  '$2b$10$8Wd/ELtHqTnjKgnmHYSAL.IYfkgO0OS35Mkz0g6AxRpB7UdJHk..u', 'FieldStaff',    '+92 300 0000004', 1),
 (5, 'Sara Malik',    'sara.malik@fieldflow.test',   '$2b$10$8Wd/ELtHqTnjKgnmHYSAL.IYfkgO0OS35Mkz0g6AxRpB7UdJHk..u', 'FieldStaff',    '+92 300 0000005', 1),
 (6, 'Old Staffmember','old.staff@fieldflow.test',   '$2b$10$8Wd/ELtHqTnjKgnmHYSAL.IYfkgO0OS35Mkz0g6AxRpB7UdJHk..u', 'FieldStaff',    NULL,             0);

INSERT INTO customers (id, name, contact_name, email, phone, notes) VALUES
 (1, 'Indus Textiles Ltd',      'Imran Siddiqui', 'imran@indus-textiles.example', '+92 21 3500 1001', 'Preferred contact hours 09:00-17:00.'),
 (2, 'Clifton Medical Centre',  'Dr. Nadia Rauf', 'facilities@cliftonmed.example','+92 21 3500 2002', 'Hospital: infection-control rules apply on all floors.'),
 (3, 'Green Valley Farms',      'Tariq Chaudhry', 'tariq@greenvalley.example',    '+92 300 5550303',  NULL);

INSERT INTO sites (id, customer_id, name, address_line, city, postal_code, latitude, longitude, contact_name, contact_phone, access_notes) VALUES
 (1, 1, 'Main Factory',     'Plot 12, Sector 23, Korangi Industrial Area', 'Karachi', '74900', 24.833000, 67.117000, 'Zahid (Plant Manager)', '+92 300 1110001', 'Report to security gate B. Safety boots required.'),
 (2, 1, 'Head Office',      'II Chundrigar Road',                          'Karachi', '74000', 24.850800, 67.010800, 'Reception',              '+92 21 3500 1000', 'Visitor parking in basement level 2.'),
 (3, 2, 'Main Building',    'Block 5, Clifton',                            'Karachi', '75600', 24.813800, 67.029900, 'Facilities Desk',        '+92 21 3500 2000', 'Use the service entrance. Sign in at security.'),
 (4, 3, 'North Field',      'Gadap Road, near Bolan Mor',                  'Karachi', NULL,    25.012000, 67.105000, 'Farm Supervisor',        '+92 300 5550304',  '4x4 recommended after rain.'),
 (5, 3, 'Packing House',    'Super Highway, Km 18',                        'Karachi', NULL,    24.970000, 67.150000, NULL,                     NULL,               NULL);

-- ---------------------------------------------------------------------
-- Jobs. id: title | site | day | window | priority | assignee | status
-- ---------------------------------------------------------------------
INSERT INTO jobs
 (id, title, description, site_id, job_date, window_start, window_end, priority, status, assigned_user_id, failure_reason, started_at, finished_at, row_version, created_by_user_id, created_at, updated_at) VALUES
 (1,  'Quarterly electrical inspection', 'Inspect main distribution board, record insulation readings, photograph any damage.', 1, CURDATE(),                         '09:00:00','11:00:00','High',  'Completed', 3, NULL, UTC_TIMESTAMP(3) - INTERVAL 5 HOUR, UTC_TIMESTAMP(3) - INTERVAL 3 HOUR, 4, 2, UTC_TIMESTAMP(3) - INTERVAL 2 DAY, UTC_TIMESTAMP(3) - INTERVAL 3 HOUR),
 (2,  'Replace HVAC filters',            'Replace all 12 filters on level 2. Old filters to be bagged and removed.',             3, CURDATE(),                         '11:30:00','13:00:00','Normal','Started',   3, NULL, UTC_TIMESTAMP(3) - INTERVAL 1 HOUR, NULL, 3, 2, UTC_TIMESTAMP(3) - INTERVAL 2 DAY, UTC_TIMESTAMP(3) - INTERVAL 1 HOUR),
 (3,  'Fire extinguisher check',         'Check pressure and tags on all extinguishers in the main building.',                    3, CURDATE(),                         '14:00:00','16:00:00','Normal','Assigned',  3, NULL, NULL, NULL, 2, 2, UTC_TIMESTAMP(3) - INTERVAL 2 DAY, UTC_TIMESTAMP(3) - INTERVAL 1 DAY),
 (4,  'Soil moisture survey',            'Take 20 soil samples along the marked grid, log GPS of each.',                          4, CURDATE(),                         '08:00:00','12:00:00','Normal','Started',   4, NULL, UTC_TIMESTAMP(3) - INTERVAL 2 HOUR, NULL, 3, 2, UTC_TIMESTAMP(3) - INTERVAL 3 DAY, UTC_TIMESTAMP(3) - INTERVAL 2 HOUR),
 (5,  'Irrigation pump service',         'Service pump P-2, check seals and pressure.',                                           5, CURDATE(),                         '13:00:00','15:00:00','High',  'Assigned',  4, NULL, NULL, NULL, 2, 2, UTC_TIMESTAMP(3) - INTERVAL 2 DAY, UTC_TIMESTAMP(3) - INTERVAL 1 DAY),
 (6,  'Server room cooling check',       'Verify CRAC units and temperature logs.',                                               2, CURDATE(),                         '10:00:00','12:00:00','Urgent','Failed',    5, 'Customer premises closed; no one available to give access.', UTC_TIMESTAMP(3) - INTERVAL 4 HOUR, UTC_TIMESTAMP(3) - INTERVAL 4 HOUR, 4, 2, UTC_TIMESTAMP(3) - INTERVAL 2 DAY, UTC_TIMESTAMP(3) - INTERVAL 4 HOUR),
 (7,  'Network cable audit',             'Audit and label cabling in comms room 1.',                                              2, CURDATE(),                         '15:00:00','17:00:00','Low',   'Created',   NULL, NULL, NULL, NULL, 1, 2, UTC_TIMESTAMP(3) - INTERVAL 1 DAY, UTC_TIMESTAMP(3) - INTERVAL 1 DAY),
 (8,  'Boiler safety certification',     'Annual boiler safety test and certificate.',                                            1, CURDATE(),                         '07:00:00','08:00:00','High',  'Assigned',  5, NULL, NULL, NULL, 2, 2, UTC_TIMESTAMP(3) - INTERVAL 2 DAY, UTC_TIMESTAMP(3) - INTERVAL 1 DAY),
 (9,  'Generator load test',             'Run the standby generator at 75% load for 30 minutes.',                                 1, CURDATE() - INTERVAL 1 DAY,        '09:00:00','11:00:00','Normal','Assigned',  3, NULL, NULL, NULL, 2, 2, UTC_TIMESTAMP(3) - INTERVAL 4 DAY, UTC_TIMESTAMP(3) - INTERVAL 3 DAY),
 (10, 'Pest control survey',             'Survey for pests along the north boundary.',                                            4, CURDATE() + INTERVAL 1 DAY,        '09:00:00','12:00:00','Normal','Assigned',  4, NULL, NULL, NULL, 2, 2, UTC_TIMESTAMP(3) - INTERVAL 1 DAY, UTC_TIMESTAMP(3) - INTERVAL 1 DAY),
 (11, 'Medical gas line inspection',     'Pressure-test medical gas lines on floors 1-3.',                                        3, CURDATE() + INTERVAL 1 DAY,        '13:00:00','15:00:00','High',  'Created',   NULL, NULL, NULL, NULL, 1, 2, UTC_TIMESTAMP(3) - INTERVAL 1 DAY, UTC_TIMESTAMP(3) - INTERVAL 1 DAY),
 (12, 'Cold storage temperature audit',  'Check and calibrate sensors in cold rooms 1 and 2.',                                    5, CURDATE() + INTERVAL 2 DAY,        '10:00:00','12:00:00','Normal','Assigned',  5, NULL, NULL, NULL, 2, 2, UTC_TIMESTAMP(3) - INTERVAL 1 DAY, UTC_TIMESTAMP(3) - INTERVAL 1 DAY),
 (13, 'Solar panel cleaning',            'Clean roof array B and inspect mountings.',                                             1, CURDATE() + INTERVAL 3 DAY,        '09:00:00','13:00:00','Low',   'Created',   NULL, NULL, NULL, NULL, 1, 2, UTC_TIMESTAMP(3), UTC_TIMESTAMP(3)),
 (14, 'Annual compliance walkthrough',   'Walk the premises with the compliance checklist.',                                      2, CURDATE() + INTERVAL 5 DAY,        '09:00:00','10:30:00','Normal','Created',   NULL, NULL, NULL, NULL, 1, 2, UTC_TIMESTAMP(3), UTC_TIMESTAMP(3));

-- Status trail (append-only). Every job has a creation row; the rest follow the job's status.
INSERT INTO job_status_history (job_id, old_status, new_status, changed_by_user_id, assigned_user_id, note, changed_at) VALUES
 (1,  NULL,       'Created',   2, NULL, NULL, UTC_TIMESTAMP(3) - INTERVAL 2 DAY),
 (1,  'Created',  'Assigned',  2, 3,    NULL, UTC_TIMESTAMP(3) - INTERVAL 2 DAY + INTERVAL 5 MINUTE),
 (1,  'Assigned', 'Started',   3, 3,    NULL, UTC_TIMESTAMP(3) - INTERVAL 5 HOUR),
 (1,  'Started',  'Completed', 3, 3,    NULL, UTC_TIMESTAMP(3) - INTERVAL 3 HOUR),
 (2,  NULL,       'Created',   2, NULL, NULL, UTC_TIMESTAMP(3) - INTERVAL 2 DAY),
 (2,  'Created',  'Assigned',  2, 3,    NULL, UTC_TIMESTAMP(3) - INTERVAL 2 DAY + INTERVAL 5 MINUTE),
 (2,  'Assigned', 'Started',   3, 3,    NULL, UTC_TIMESTAMP(3) - INTERVAL 1 HOUR),
 (3,  NULL,       'Created',   2, NULL, NULL, UTC_TIMESTAMP(3) - INTERVAL 2 DAY),
 (3,  'Created',  'Assigned',  2, 4,    NULL, UTC_TIMESTAMP(3) - INTERVAL 2 DAY + INTERVAL 5 MINUTE),
 (3,  'Assigned', 'Assigned',  2, 3,    'Reassigned from Bilal Ahmed to Ayesha Khan', UTC_TIMESTAMP(3) - INTERVAL 1 DAY),
 (4,  NULL,       'Created',   2, NULL, NULL, UTC_TIMESTAMP(3) - INTERVAL 3 DAY),
 (4,  'Created',  'Assigned',  2, 4,    NULL, UTC_TIMESTAMP(3) - INTERVAL 3 DAY + INTERVAL 5 MINUTE),
 (4,  'Assigned', 'Started',   4, 4,    NULL, UTC_TIMESTAMP(3) - INTERVAL 2 HOUR),
 (5,  NULL,       'Created',   2, NULL, NULL, UTC_TIMESTAMP(3) - INTERVAL 2 DAY),
 (5,  'Created',  'Assigned',  2, 4,    NULL, UTC_TIMESTAMP(3) - INTERVAL 1 DAY),
 (6,  NULL,       'Created',   2, NULL, NULL, UTC_TIMESTAMP(3) - INTERVAL 2 DAY),
 (6,  'Created',  'Assigned',  2, 5,    NULL, UTC_TIMESTAMP(3) - INTERVAL 2 DAY + INTERVAL 5 MINUTE),
 (6,  'Assigned', 'Started',   5, 5,    NULL, UTC_TIMESTAMP(3) - INTERVAL 4 HOUR),
 (6,  'Started',  'Failed',    5, 5,    'Customer premises closed; no one available to give access.', UTC_TIMESTAMP(3) - INTERVAL 4 HOUR),
 (7,  NULL,       'Created',   2, NULL, NULL, UTC_TIMESTAMP(3) - INTERVAL 1 DAY),
 (8,  NULL,       'Created',   2, NULL, NULL, UTC_TIMESTAMP(3) - INTERVAL 2 DAY),
 (8,  'Created',  'Assigned',  2, 5,    NULL, UTC_TIMESTAMP(3) - INTERVAL 1 DAY),
 (9,  NULL,       'Created',   2, NULL, NULL, UTC_TIMESTAMP(3) - INTERVAL 4 DAY),
 (9,  'Created',  'Assigned',  2, 3,    NULL, UTC_TIMESTAMP(3) - INTERVAL 3 DAY),
 (10, NULL,       'Created',   2, NULL, NULL, UTC_TIMESTAMP(3) - INTERVAL 1 DAY),
 (10, 'Created',  'Assigned',  2, 4,    NULL, UTC_TIMESTAMP(3) - INTERVAL 1 DAY + INTERVAL 5 MINUTE),
 (11, NULL,       'Created',   2, NULL, NULL, UTC_TIMESTAMP(3) - INTERVAL 1 DAY),
 (12, NULL,       'Created',   2, NULL, NULL, UTC_TIMESTAMP(3) - INTERVAL 1 DAY),
 (12, 'Created',  'Assigned',  2, 5,    NULL, UTC_TIMESTAMP(3) - INTERVAL 1 DAY + INTERVAL 5 MINUTE),
 (13, NULL,       'Created',   2, NULL, NULL, UTC_TIMESTAMP(3)),
 (14, NULL,       'Created',   2, NULL, NULL, UTC_TIMESTAMP(3));

-- One finished report, with a demo photo and signature shipped in
-- backend/FieldFlow.API/storage/seed/ (stored_path is relative to Storage:RootPath).
INSERT INTO job_reports (id, job_id, notes, submitted_by_user_id, client_submission_id, submitted_at) VALUES
 (1, 1, 'Readings within tolerance. Minor corrosion on breaker 7 photographed; recommend replacement next quarter.', 3, '11111111-1111-4111-8111-111111111111', UTC_TIMESTAMP(3) - INTERVAL 3 HOUR);
INSERT INTO report_files (report_id, kind, stored_path, original_name, content_type, size_bytes) VALUES
 (1, 'Photo',     'seed/job1-photo.jpg',     'job1-photo.jpg',     'image/jpeg', 19916),
 (1, 'Signature', 'seed/job1-signature.png', 'job1-signature.png', 'image/png',   2682);

-- Two staff members are on duty so the live map has data. (Pings age: after
-- a few minutes the map will show them as "stale" — that is expected.)
INSERT INTO duty_sessions (id, user_id, started_at) VALUES
 (1, 3, UTC_TIMESTAMP(3) - INTERVAL 6 HOUR),
 (2, 4, UTC_TIMESTAMP(3) - INTERVAL 3 HOUR);
INSERT INTO duty_sessions (id, user_id, started_at, ended_at, end_reason) VALUES
 (3, 5, UTC_TIMESTAMP(3) - INTERVAL 7 HOUR, UTC_TIMESTAMP(3) - INTERVAL 3 HOUR, 'Manual');

INSERT INTO location_pings (duty_session_id, user_id, latitude, longitude, accuracy_m, recorded_at) VALUES
 (1, 3, 24.836000, 67.120000, 12.5, UTC_TIMESTAMP(3) - INTERVAL 5 HOUR),
 (1, 3, 24.813500, 67.029500,  9.0, UTC_TIMESTAMP(3) - INTERVAL 1 HOUR),
 (1, 3, 24.813800, 67.029900,  8.0, UTC_TIMESTAMP(3) - INTERVAL 20 SECOND),
 (2, 4, 25.000000, 67.100000, 20.0, UTC_TIMESTAMP(3) - INTERVAL 1 HOUR),
 (2, 4, 25.011800, 67.104800, 15.0, UTC_TIMESTAMP(3) - INTERVAL 40 SECOND),
 (3, 5, 24.850000, 67.011000, 18.0, UTC_TIMESTAMP(3) - INTERVAL 4 HOUR);
