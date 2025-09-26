import type { MenuKey } from '../types/shared';

export interface PermissionItem {
  key: MenuKey;
  label: string;
}

/**
 * Admin View screens for the roles setup form
 * Includes: Admin Dashboard, Process submenus, Setup submenus, Reports menu
 * Excludes: Process/Setup headers, Reports submenus
 */
export const adminViewItems: PermissionItem[] = [
  // Admin Dashboard
  { key: 'dashboard', label: 'Admin Dashboard' },
  
  // Process submenus (individual screens)
  { key: 'modifications_approvals', label: 'Modifications & Approvals' },
  { key: 'roster_management', label: 'Roster Management' },
  { key: 'overtime_summary', label: 'Overtime Summary' },
  { key: 'attendance_for_payrun', label: 'Attendance for Payrun' },
  { key: 'provisional_attendance_data', label: 'Provisional Attendance Data' },
  { key: 'attendance_biometric_records', label: 'Attendance Biometric Records' },
  
  // Setup submenus (individual screens)
  { key: 'attendance_configuration', label: 'Attendance Configuration' },
  { key: 'attendance_framework', label: 'Attendance Framework' },
  { key: 'attendance_cut_off', label: 'Attendance Cut-Off' },
  { key: 'geo_fence_configuration', label: 'Geo Fence Configuration' },
  { key: 'roles', label: 'Roles' },
  { key: 'workflow', label: 'Workflow' },
  { key: 'history_migration', label: 'History Migration' },
  { key: 'biometric_device_integration', label: 'Biometric Device Integration' },
  
  // Reports menu (single item, not submenus)
  { key: 'reports', label: 'Reports' }
];

/**
 * Employee View screens for the roles setup form
 * Includes: Employee Dashboard, Mark Attendance, Optional Holidays
 */
export const employeeViewItems: PermissionItem[] = [
  { key: 'employee_dashboard', label: 'Employee Dashboard' },
  { key: 'mark_attendance', label: 'Mark Attendance' },
  { key: 'optional_holidays', label: 'Optional Holidays' }
];

/**
 * Get all unique permission keys from both views
 */
export const getAllPermissionKeys = (): MenuKey[] => {
  const adminKeys = adminViewItems.map(item => item.key);
  const employeeKeys = employeeViewItems.map(item => item.key);
  return Array.from(new Set([...adminKeys, ...employeeKeys]));
};