BEGIN;

-- Organizations
INSERT INTO organizations (id, name) VALUES (13, 'Org 13') ON CONFLICT (id) DO NOTHING;
INSERT INTO organizations (id, name) VALUES (68, 'Org 68') ON CONFLICT (id) DO NOTHING;
INSERT INTO organizations (id, name) VALUES (72, 'Org 72') ON CONFLICT (id) DO NOTHING;
INSERT INTO organizations (id, name) VALUES (82, 'Org 82') ON CONFLICT (id) DO NOTHING;

-- Roles (minimal)
INSERT INTO roles (id, organization_id, name, permissions) VALUES (8, 13, 'Seeded Role 8', '{}') ON CONFLICT (id) DO NOTHING;
INSERT INTO roles (id, organization_id, name, permissions) VALUES (1, 68, 'Seeded Role 1', '{}') ON CONFLICT (id) DO NOTHING;
INSERT INTO roles (id, organization_id, name, permissions) VALUES (5, 82, 'Seeded Role 5', '{}') ON CONFLICT (id) DO NOTHING;
INSERT INTO roles (id, organization_id, name, permissions) VALUES (11, 72, 'Seeded Role 11', '{}') ON CONFLICT (id) DO NOTHING;
INSERT INTO roles (id, organization_id, name, permissions) VALUES (17, 13, 'Seeded Role 17', '{}') ON CONFLICT (id) DO NOTHING;
INSERT INTO roles (id, organization_id, name, permissions) VALUES (7, 13, 'Seeded Role 7', '{}') ON CONFLICT (id) DO NOTHING;

-- Permissions upsert
WITH data(id, organization_id, role_id, menu_key, can_view, can_modify) AS (VALUES
(1,13,8,'dashboard',true,true),
(2,13,8,'employee_dashboard',true,true),
(3,13,8,'mark_attendance',true,true),
(4,13,8,'optional_holidays',true,true),
(5,13,8,'modifications_approvals',true,true),
(6,13,8,'roster_management',true,true),
(7,13,8,'overtime_summary',true,true),
(8,13,8,'attendance_for_payrun',true,true),
(9,13,8,'provisional_attendance_data',true,true),
(10,13,8,'attendance_biometric_records',true,true),
(11,13,8,'attendance_configuration',true,true),
(12,13,8,'attendance_framework',true,true),
(13,13,8,'attendance_cut_off',true,true),
(14,13,8,'geo_fence_configuration',true,true),
(15,13,8,'roles',true,true),
(16,13,8,'workflow',true,true),
(17,13,8,'history_migration',true,true),
(18,13,8,'biometric_device_integration',true,true),
(19,13,8,'reports',true,true),
(20,13,8,'employees',true,true),
(21,13,8,'attendance_my_logs',true,true),
(22,13,8,'attendance_regularization_requests',true,true),
(23,13,8,'attendance_working_method_requests',true,true),
(31,68,1,'roles',true,true),
(32,68,1,'dashboard',true,true),
(34,82,5,'attendance_biometric_records',true,true),
(35,82,5,'attendance_configuration',true,true),
(36,82,5,'attendance_cut_off',true,true),
(37,82,5,'attendance_for_payrun',true,true),
(38,82,5,'attendance_framework',true,true),
(39,82,5,'attendance_my_logs',true,true),
(40,82,5,'attendance_regularization_requests',true,true),
(41,82,5,'attendance_working_method_requests',true,true),
(42,82,5,'biometric_device_integration',true,true),
(43,82,5,'dashboard',true,true),
(44,82,5,'employee_dashboard',true,true),
(45,82,5,'employees',true,true),
(46,82,5,'geo_fence_configuration',true,true),
(47,82,5,'history_migration',true,true),
(48,82,5,'mark_attendance',true,true),
(49,82,5,'modifications_approvals',true,true),
(50,82,5,'optional_holidays',true,true),
(51,82,5,'overtime_summary',true,true),
(52,82,5,'provisional_attendance_data',true,true),
(53,82,5,'reports',true,true),
(54,82,5,'roles',true,true),
(55,82,5,'roster_management',true,true),
(56,82,5,'workflow',true,true),
(57,72,11,'attendance_biometric_records',true,true),
(58,72,11,'attendance_configuration',true,true),
(59,72,11,'attendance_cut_off',true,true),
(60,72,11,'attendance_for_payrun',true,true),
(61,72,11,'attendance_framework',true,true),
(62,72,11,'attendance_my_logs',true,true),
(63,72,11,'attendance_regularization_requests',true,true),
(64,72,11,'attendance_working_method_requests',true,true),
(65,72,11,'biometric_device_integration',true,true),
(66,72,11,'dashboard',true,true),
(67,72,11,'employee_dashboard',true,true),
(68,72,11,'employees',true,true),
(69,72,11,'geo_fence_configuration',true,true),
(70,72,11,'history_migration',true,true),
(71,72,11,'mark_attendance',true,true),
(72,72,11,'modifications_approvals',true,true),
(73,72,11,'optional_holidays',true,true),
(74,72,11,'overtime_summary',true,true),
(75,72,11,'provisional_attendance_data',true,true),
(76,72,11,'reports',true,true),
(77,72,11,'roles',true,true),
(78,72,11,'roster_management',true,true),
(79,72,11,'workflow',true,true),
(80,13,17,'roles',true,true),
(81,13,17,'reports',true,true),
(82,13,17,'workflow',true,true),
(83,13,17,'dashboard',true,true),
(84,13,17,'mark_attendance',true,true),
(85,13,17,'overtime_summary',true,true),
(86,13,17,'history_migration',true,true),
(87,13,17,'optional_holidays',true,true),
(88,13,17,'roster_management',true,true),
(89,13,17,'attendance_cut_off',true,true),
(90,13,17,'employee_dashboard',true,true),
(91,13,17,'attendance_framework',true,true),
(92,13,17,'attendance_for_payrun',true,true),
(93,13,17,'geo_fence_configuration',true,true),
(94,13,17,'modifications_approvals',true,true),
(95,13,17,'attendance_configuration',true,true),
(96,13,17,'provisional_attendance_data',true,true),
(97,13,17,'attendance_biometric_records',true,true),
(98,13,17,'biometric_device_integration',true,true),
(99,13,7,'mark_attendance',true,true),
(100,13,7,'optional_holidays',true,true),
(101,13,7,'employee_dashboard',true,true)
)
INSERT INTO role_menu_permissions (organization_id, role_id, menu_key, can_view, can_modify)
SELECT organization_id, role_id, menu_key, can_view, can_modify FROM data
ON CONFLICT (organization_id, role_id, menu_key) DO UPDATE
SET can_view = EXCLUDED.can_view, can_modify = EXCLUDED.can_modify, updated_at = NOW();

COMMIT;
