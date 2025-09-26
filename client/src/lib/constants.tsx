export const ROLES = {
  ADMIN: "admin",
  HR: "hr",
  MANAGER: "manager",
  EMPLOYEE: "employee",
} as const;

export const ATTENDANCE_STATUS = {
  PRESENT: "present",
  ABSENT: "absent",
  LATE: "late",
  PARTIAL: "partial",
  ON_LEAVE: "on_leave",
} as const;


export const CONFIG_TYPES = {
  PERIOD_SHIFT: "period_shift",
  WORK_PATTERN: "work_pattern",
  BUSINESS_HOURS: "business_hours",
  BREAK_MANAGEMENT: "break_management",
  NOTIFICATIONS: "notifications",
  WORKING_METHOD: "working_method",
  RECORDING_MODE: "recording_mode",
  PROCESS_SCHEDULER: "process_scheduler",
  COMMUNICATION: "communication",
  BIOMETRIC: "biometric",
  GEOFENCING: "geofencing",
  ROLE_ACCESS: "role_access",
} as const;

export const NAVIGATION_ITEMS = [
  {
    href: "/",
    label: "Dashboard",
    roles: [ROLES.ADMIN, ROLES.HR, ROLES.MANAGER, ROLES.EMPLOYEE],
  },
  {
    href: "/employees",
    label: "Employees",
    roles: [ROLES.ADMIN, ROLES.HR, ROLES.MANAGER],
  },
  {
    href: "/attendance",
    label: "Attendance",
    roles: [ROLES.ADMIN, ROLES.HR, ROLES.MANAGER, ROLES.EMPLOYEE],
  },
  {
    href: "/shifts",
    label: "Shifts",
    roles: [ROLES.ADMIN, ROLES.HR, ROLES.MANAGER],
  },
  {
    href: "/reports",
    label: "Reports",
    roles: [ROLES.ADMIN, ROLES.HR, ROLES.MANAGER],
  },
] as const;

export const SETUP_ITEMS = [
  {
    href: "/configuration",
    label: "Attendance Configuration",
    roles: [ROLES.ADMIN, ROLES.HR],
  },
  {
    href: "/framework",
    label: "Attendance Framework",
    roles: [ROLES.ADMIN, ROLES.HR],
  },
  {
    href: "/cutoff",
    label: "Attendance Cut-off",
    roles: [ROLES.ADMIN, ROLES.HR],
  },
  {
    href: "/break-management",
    label: "Break Management",
    roles: [ROLES.ADMIN, ROLES.HR],
  },
  {
    href: "/geofence",
    label: "Geo-fence Configuration",
    roles: [ROLES.ADMIN, ROLES.HR],
  },
  {
    href: "/biometric",
    label: "Biometric Setup",
    roles: [ROLES.ADMIN, ROLES.HR],
  },
] as const;

export const ROLE_PERMISSIONS = {
  [ROLES.ADMIN]: {
    canManageUsers: true,
    canManageShifts: true,
    canViewAllReports: true,
    canConfigureSystem: true,

    canViewAllAttendance: true,
  },
  [ROLES.HR]: {
    canManageUsers: true,
    canManageShifts: true,
    canViewAllReports: true,
    canConfigureSystem: true,

    canViewAllAttendance: true,
  },
  [ROLES.MANAGER]: {
    canManageUsers: false,
    canManageShifts: true,
    canViewAllReports: true,
    canConfigureSystem: false,

    canViewAllAttendance: true,
  },
  [ROLES.EMPLOYEE]: {
    canManageUsers: false,
    canManageShifts: false,
    canViewAllReports: false,
    canConfigureSystem: false,
    canViewAllAttendance: false,
  },
} as const;

export const TIME_FORMATS = {
  TIME_12H: "h:mm a",
  TIME_24H: "HH:mm",
  DATE_FORMAT: "DD-MMM-YYYY", // Standard format: 01-Jan-2025
  DATE_WITH_DAY: "ddd, DD-MMM-YYYY", // With day: Mon, 01-Jan-2025
  DATETIME_SHORT: "DD-MMM-YYYY h:mm a",
  DATETIME_LONG: "DD-MMM-YYYY h:mm a",
} as const;

export const CHART_COLORS = {
  PRIMARY: "hsl(var(--primary))",
  SECONDARY: "hsl(var(--secondary))",
  SUCCESS: "#10B981",
  WARNING: "#F59E0B",
  ERROR: "#EF4444",
  INFO: "#3B82F6",
  MUTED: "hsl(var(--muted-foreground))",
} as const;

export const API_ENDPOINTS = {
  AUTH: {
    LOGIN: "/api/login",
    LOGOUT: "/api/logout",
    USER: "/api/auth/user",
  },
  USERS: {
    LIST: "/api/users",
    UPDATE_ROLE: (userId: string) => `/api/users/${userId}/role`,
  },
  ATTENDANCE: {
    CLOCK_IN: "/api/attendance/clock-in",
    CLOCK_OUT: "/api/attendance/clock-out",
    TODAY: "/api/attendance/today",
    RECORDS: "/api/attendance/records",
    STATS: "/api/attendance/stats",
  },
  SHIFTS: {
    LIST: "/api/shifts",
    CREATE: "/api/shifts",
    UPDATE: (id: number) => `/api/shifts/${id}`,
    DELETE: (id: number) => `/api/shifts/${id}`,
  },
  CONFIG: {
    SAVE: "/api/config",
    GET: (configType: string) => `/api/config/${configType}`,
  },
  GEOFENCE: {
    CREATE: "/api/geofence",
    LIST: "/api/geofence",
  },
} as const;

export const DEFAULT_CONFIG = {
  OPERATIONAL_PERIOD: "monthly",
  FINANCIAL_CYCLE: "calendar",
  SHIFT_START_TIME: "09:00",
  SHIFT_END_TIME: "17:00",
  BREAK_DURATION: 60,
  GRACE_PERIOD: 15,
  OVERTIME_THRESHOLD: 8,
} as const;

export const GEOFENCE_RADIUS = {
  SMALL: 50,
  MEDIUM: 100,
  LARGE: 200,
  EXTRA_LARGE: 500,
} as const;
