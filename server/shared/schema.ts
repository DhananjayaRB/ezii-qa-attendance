import {
  pgTable,
  text,
  varchar,
  timestamp,
  jsonb,
  index,
  serial,
  integer,
  boolean,
  decimal,
  time,
  date,
  uuid,
  unique,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table (mandatory for Replit Auth)
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table (mandatory for Replit Auth)
export const users = pgTable("users", {
  id: varchar("id").primaryKey().notNull(),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  role: varchar("role", { enum: ["admin", "hr", "manager", "employee"] }).notNull().default("employee"),
  department: varchar("department"),
  employeeId: varchar("employee_id").unique(),
  organizationId: integer("organization_id").references(() => organizations.id),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Organizations
export const organizations = pgTable("organizations", {
  id: serial("id").primaryKey(),
  name: varchar("name").notNull(),
  address: text("address"),
  timezone: varchar("timezone").default("UTC"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Departments
export const departments = pgTable("departments", {
  id: serial("id").primaryKey(),
  organizationId: integer("organization_id").references(() => organizations.id),
  name: varchar("name").notNull(),
  managerId: varchar("manager_id").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
});

// Shifts
export const shifts = pgTable("shifts", {
  id: serial("id").primaryKey(),
  organizationId: integer("organization_id").references(() => organizations.id),
  name: varchar("name").notNull(),
  startTime: time("start_time").notNull(),
  endTime: time("end_time").notNull(),
  breakDuration: integer("break_duration").default(60), // minutes
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Employee Shift Assignments
export const employeeShifts = pgTable("employee_shifts", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").references(() => users.id),
  shiftId: integer("shift_id").references(() => shifts.id),
  effectiveDate: date("effective_date").notNull(),
  endDate: date("end_date"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Attendance Records
// attendanceRecords table removed - using new consolidated approach


// Attendance Configuration
export const attendanceConfig = pgTable("attendance_config", {
  id: serial("id").primaryKey(),
  organizationId: integer("organization_id").references(() => organizations.id),
  configType: varchar("config_type").notNull(), // period_shift, work_pattern, business_hours, etc.
  configData: jsonb("config_data").notNull(),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Geofence Locations
export const geofenceLocations = pgTable("geofence_locations", {
  id: serial("id").primaryKey(),
  organizationId: integer("organization_id").references(() => organizations.id),
  name: varchar("name").notNull(),
  latitude: decimal("latitude", { precision: 10, scale: 8 }).notNull(),
  longitude: decimal("longitude", { precision: 11, scale: 8 }).notNull(),
  radius: integer("radius"), // meters - optional for polygon geofences
  geofenceType: varchar("geofence_type", { enum: ["circle", "polygon"] }).default("circle"),
  polygonCoordinates: jsonb("polygon_coordinates").$type<Array<{lat: number, lng: number}>>(), // For polygon geofences
  isActive: boolean("is_active").default(true),
  // Employee assignment fields
  assignmentMode: varchar("assignment_mode", { enum: ["all", "attribute", "individual"] }).default("all"),
  assignedEmployeeIds: jsonb("assigned_employee_ids").$type<string[]>().default([]),
  attributeConditions: jsonb("attribute_conditions").$type<Array<{
    id: string;
    attributeType: string;
    attributeValue: string;
  }>>().default([]),
  manualOverrides: jsonb("manual_overrides").$type<{
    added: string[];
    removed: string[];
  }>().default({ added: [], removed: [] }),
  isDraft: boolean("is_draft").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

// Map API Logs
export const mapApiLogs = pgTable("map_api_logs", {
  id: serial("id").primaryKey(),
  organizationId: integer("organization_id").references(() => organizations.id),
  type: varchar("type").notNull(), // 'autocomplete', 'reverse-geocode', 'map-init'
  endpoint: varchar("endpoint").notNull(),
  status: varchar("status").notNull(), // 'success', 'error'
  details: text("details"),
  response: jsonb("response"), // Store API response data
  createdAt: timestamp("created_at").defaultNow(),
});

// Geofence Attendance Records
export const geofenceAttendance = pgTable("geofence_attendance", {
  id: serial("id").primaryKey(),
  orgId: integer("org_id").references(() => organizations.id).notNull(),
  employeeId: varchar("employee_id").notNull(),
  employeeNumber: varchar("employee_number").notNull(),
  date: date("date").notNull().default(sql`CURRENT_DATE`),
  geofenceRecords: jsonb("geofence_records").$type<Array<{
    geofenceId: number;
    geofenceName: string;
    checkInTime: string;
    checkOutTime?: string;
    timeSpent?: number; // in minutes
    location: {
      latitude: number;
      longitude: number;
      radius?: number;
    };
  }>>().notNull().default(sql`'[]'`),
  totalTimeSpent: integer("total_time_spent").default(0), // in minutes
  isProcessed: boolean("is_processed").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const businessHours = pgTable("business_hours", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  type: varchar("type", { length: 100 }).notNull(),
  unitsOfMeasure: varchar("units_of_measure", { length: 100 }),
  quantity: decimal("quantity", { precision: 10, scale: 2 }),
  startTime: varchar("start_time", { length: 20 }),
  endTime: varchar("end_time", { length: 20 }),
  organizationId: integer("organization_id").references(() => organizations.id),
  createdAt: timestamp("created_at").defaultNow(),
});

export const breakManagement = pgTable("break_management", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  type: varchar("type", { length: 100 }).notNull(), // 'fixed' or 'flexible'
  startTime: varchar("start_time", { length: 20 }),
  endTime: varchar("end_time", { length: 20 }),
  duration: varchar("duration", { length: 50 }),
  organizationId: integer("organization_id").references(() => organizations.id),
  createdAt: timestamp("created_at").defaultNow(),
});

export const workingMethods = pgTable("working_methods", {
  id: serial("id").primaryKey(),
  organizationId: integer("organization_id").references(() => organizations.id),
  name: varchar("name", { length: 100 }).notNull(),
  type: varchar("type", { length: 50 }).notNull(),
  description: text("description").notNull(),
  requiresApproval: boolean("requires_approval").default(false),
  hybridConfig: jsonb("hybrid_config"), // Store hybrid configuration as JSON
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Recording Modes table - optimized for performance and accuracy
export const recordingModes = pgTable("recording_modes", {
  id: serial("id").primaryKey(),
  organizationId: integer("organization_id").notNull().default(68),
  category: varchar("category", { length: 100 }).notNull(),
  type: varchar("type", { length: 100 }).notNull(),
  subType: jsonb("sub_type").$type<string[]>().default([]),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
  createdBy: varchar("created_by").references(() => users.id),
  updatedBy: varchar("updated_by").references(() => users.id),
}, (table) => [
  // Composite index for efficient filtering by organization and active status
  index("idx_recording_modes_org_active").on(table.organizationId, table.isActive),
  // Index for category-based queries
  index("idx_recording_modes_category").on(table.category),
  // Partial unique constraint - only applies to active records
  unique("unique_recording_mode_per_org_active").on(table.organizationId, table.category, table.type),
]);

export const attendanceProcessScheduler = pgTable("attendance_process_scheduler", {
  id: serial("id").primaryKey(),
  organizationId: integer("organization_id").notNull().default(68),
  name: varchar("name", { length: 30 }).notNull(),
  type: varchar("type", { length: 10 }).notNull(), // Daily, Weekly
  frequency: integer("frequency").notNull(),
  dayOfWeek: text("day_of_week").array(), // Array of days for Weekly type
  slots: jsonb("slots").$type<Array<{ hour: number; minute: number; period: string }>>().notNull(),
  optionalCheckbox: boolean("optional_checkbox").default(false).notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
  createdBy: varchar("created_by").references(() => users.id),
  updatedBy: varchar("updated_by").references(() => users.id),
}, (table) => [
  // Composite index for efficient filtering by organization and active status
  index("idx_scheduler_org_active").on(table.organizationId, table.isActive),
  // Unique constraint for name per organization (only for active records)
  unique("unique_scheduler_name_per_org").on(table.organizationId, table.name),
  // Index for type-based queries
  index("idx_scheduler_type").on(table.type),
]);

export const communicationChannels = pgTable("communication_channels", {
  id: serial("id").primaryKey(),
  organizationId: integer("organization_id").references(() => organizations.id),
  email: boolean("email").default(false),
  whatsapp: boolean("whatsapp").default(false),
  sms: boolean("sms").default(false),
  inApp: boolean("in_app").default(false),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Relations
export const usersRelations = relations(users, ({ many, one }) => ({
  organization: one(organizations, { fields: [users.organizationId], references: [organizations.id] }),
  // attendanceRecords relation removed - table no longer exists
  employeeShifts: many(employeeShifts),
  managedDepartments: many(departments, { relationName: "manager" }),
}));

export const organizationsRelations = relations(organizations, ({ many }) => ({
  users: many(users),
  departments: many(departments),
  shifts: many(shifts),
  attendanceConfig: many(attendanceConfig),
  geofenceLocations: many(geofenceLocations),
  businessHours: many(businessHours),
  workingMethods: many(workingMethods),
  recordingModes: many(recordingModes),
  attendanceProcessScheduler: many(attendanceProcessScheduler),
  communicationChannels: many(communicationChannels),
  workflows: many(workflows),
  roles: many(roles),
}));

export const departmentsRelations = relations(departments, ({ one }) => ({
  organization: one(organizations, { fields: [departments.organizationId], references: [organizations.id] }),
  manager: one(users, { fields: [departments.managerId], references: [users.id], relationName: "manager" }),
}));

export const shiftsRelations = relations(shifts, ({ one, many }) => ({
  organization: one(organizations, { fields: [shifts.organizationId], references: [organizations.id] }),
  employeeShifts: many(employeeShifts),
}));

export const employeeShiftsRelations = relations(employeeShifts, ({ one }) => ({
  user: one(users, { fields: [employeeShifts.userId], references: [users.id] }),
  shift: one(shifts, { fields: [employeeShifts.shiftId], references: [shifts.id] }),
}));

// attendanceRecordsRelations removed - table no longer exists


export const recordingModesRelations = relations(recordingModes, ({ one }) => ({
  organization: one(organizations, { fields: [recordingModes.organizationId], references: [organizations.id] }),
  creator: one(users, { fields: [recordingModes.createdBy], references: [users.id] }),
  updater: one(users, { fields: [recordingModes.updatedBy], references: [users.id] }),
}));

// Insert and Select types for Recording Modes
export const insertRecordingModeSchema = createInsertSchema(recordingModes);
export type InsertRecordingMode = z.infer<typeof insertRecordingModeSchema>;
export type RecordingMode = typeof recordingModes.$inferSelect;

// Insert and Select types for Attendance Process Scheduler
export const insertSchedulerSchema = createInsertSchema(attendanceProcessScheduler).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertScheduler = z.infer<typeof insertSchedulerSchema>;
export type AttendanceProcessSchedulerType = typeof attendanceProcessScheduler.$inferSelect;

export const attendanceConfigRelations = relations(attendanceConfig, ({ one }) => ({
  organization: one(organizations, { fields: [attendanceConfig.organizationId], references: [organizations.id] }),
}));

export const geofenceLocationsRelations = relations(geofenceLocations, ({ one }) => ({
  organization: one(organizations, { fields: [geofenceLocations.organizationId], references: [organizations.id] }),
}));

export const businessHoursRelations = relations(businessHours, ({ one }) => ({
  organization: one(organizations, { fields: [businessHours.organizationId], references: [organizations.id] }),
}));

// Zod schemas
export const insertUserSchema = createInsertSchema(users).omit({
  createdAt: true,
  updatedAt: true,
});

export const insertOrganizationSchema = createInsertSchema(organizations).omit({
  id: true,
  createdAt: true,
});

export const insertDepartmentSchema = createInsertSchema(departments).omit({
  id: true,
  createdAt: true,
});

export const insertShiftSchema = createInsertSchema(shifts).omit({
  id: true,
  createdAt: true,
});

export const insertEmployeeShiftSchema = createInsertSchema(employeeShifts).omit({
  id: true,
  createdAt: true,
});

// insertAttendanceRecordSchema removed - table no longer exists


export const insertAttendanceConfigSchema = createInsertSchema(attendanceConfig).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertGeofenceLocationSchema = createInsertSchema(geofenceLocations, {
  latitude: z.number().transform(val => val.toString()),
  longitude: z.number().transform(val => val.toString()),
}).omit({
  id: true,
  createdAt: true,
});

// Geofence Attendance Schema
export const insertGeofenceAttendanceSchema = createInsertSchema(geofenceAttendance).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// API Logs Schema
export const insertMapApiLogSchema = createInsertSchema(mapApiLogs, {
  type: z.string().min(1),
  endpoint: z.string().min(1),
  status: z.enum(["success", "error"]),
  details: z.string().optional(),
}).omit({
  id: true,
  createdAt: true,
});

export const insertBusinessHoursSchema = createInsertSchema(businessHours).omit({
  id: true,
  createdAt: true,
});

export const insertBreakManagementSchema = createInsertSchema(breakManagement).omit({
  id: true,
  createdAt: true,
});

export const workingMethodsRelations = relations(workingMethods, ({ one }) => ({
  organization: one(organizations, { fields: [workingMethods.organizationId], references: [organizations.id] }),
}));

export const insertWorkingMethodSchema = createInsertSchema(workingMethods).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Types
export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;
export type InsertOrganization = z.infer<typeof insertOrganizationSchema>;
export type Organization = typeof organizations.$inferSelect;
export type InsertDepartment = z.infer<typeof insertDepartmentSchema>;
export type Department = typeof departments.$inferSelect;
export type InsertShift = z.infer<typeof insertShiftSchema>;
export type Shift = typeof shifts.$inferSelect;
export type InsertEmployeeShift = z.infer<typeof insertEmployeeShiftSchema>;
export type EmployeeShift = typeof employeeShifts.$inferSelect;
// InsertAttendanceRecord type removed - table no longer exists
// AttendanceRecord type removed - table no longer exists
export type InsertAttendanceConfig = z.infer<typeof insertAttendanceConfigSchema>;
export type AttendanceConfig = typeof attendanceConfig.$inferSelect;
export type InsertGeofenceLocation = z.infer<typeof insertGeofenceLocationSchema>;
export type GeofenceLocation = typeof geofenceLocations.$inferSelect;
export type InsertGeofenceAttendance = z.infer<typeof insertGeofenceAttendanceSchema>;
export type GeofenceAttendance = typeof geofenceAttendance.$inferSelect;
export type MapApiLog = typeof mapApiLogs.$inferSelect;
export type InsertMapApiLog = z.infer<typeof insertMapApiLogSchema>;
export type InsertBusinessHours = z.infer<typeof insertBusinessHoursSchema>;
export type BusinessHours = typeof businessHours.$inferSelect;
export type InsertBreakManagement = z.infer<typeof insertBreakManagementSchema>;
export type BreakManagement = typeof breakManagement.$inferSelect;
export type InsertWorkingMethod = z.infer<typeof insertWorkingMethodSchema>;
export type WorkingMethod = typeof workingMethods.$inferSelect;
export type InsertRole = z.infer<typeof insertRoleSchema>;
export type Role = typeof roles.$inferSelect;
export type InsertAttendanceFramework = z.infer<typeof insertAttendanceFrameworkSchema>;
export type AttendanceFramework = typeof attendanceFrameworks.$inferSelect;
export type InsertWorkflow = z.infer<typeof insertWorkflowSchema>;
export type Workflow = typeof workflows.$inferSelect;
export type InsertWorkflowStep = z.infer<typeof insertWorkflowStepSchema>;
export type WorkflowStep = typeof workflowSteps.$inferSelect;

// Apply Role To types
export const applyRoleToModeSchema = z.enum(["all", "filters", "individual"]);

export const applyRoleToFiltersSchema = z.object({
  contractType: z.array(z.string()).optional(),
  department: z.array(z.string()).optional(), 
  location: z.array(z.string()).optional(),
  division: z.array(z.string()).optional(),
  employeeIds: z.array(z.string()).optional(),
});

export const applyRoleToSchema = z.object({
  mode: applyRoleToModeSchema.default("all"),
  filters: applyRoleToFiltersSchema.optional(),
  includes: z.array(z.string()).optional(),
  excludes: z.array(z.string()).optional(),
}).default({ mode: "all" });

export type ApplyRoleTo = z.infer<typeof applyRoleToSchema>;

// Roles table
export const roles = pgTable("roles", {
  id: serial("id").primaryKey(),
  organizationId: integer("organization_id").notNull(),
  name: varchar("name", { length: 100 }).notNull(),
  permissions: jsonb("permissions").notNull().$type<Record<string, string>>(),
  applyRoleTo: jsonb("apply_role_to").$type<ApplyRoleTo>(),
  assignedCount: integer("assigned_count").default(0),
  isDefault: boolean("is_default").default(false),
  createdBy: varchar("created_by", { length: 50 }).references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const rolesRelations = relations(roles, ({ one }) => ({
  organization: one(organizations, { fields: [roles.organizationId], references: [organizations.id] }),
  creator: one(users, { fields: [roles.createdBy], references: [users.id] }),
}));

export const insertRoleSchema = createInsertSchema(roles).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// RBAC System - Menu-based permissions
export const menuKeySchema = z.enum([
  "dashboard",
  "employee_dashboard", 
  "mark_attendance",
  "optional_holidays",
  "modifications_approvals",
  "roster_management",
  "overtime_summary",
  "attendance_for_payrun",
  "provisional_attendance_data",
  "attendance_biometric_records",
  "attendance_configuration",
  "attendance_framework",
  "attendance_cut_off",
  "geo_fence_configuration",
  "roles",
  "workflow",
  "history_migration", 
  "biometric_device_integration",
  "reports",
  "employees", // Employee management
  // Attendance sub-features
  "attendance_my_logs",
  "attendance_regularization_requests",
  "attendance_working_method_requests"
]);

export type MenuKey = z.infer<typeof menuKeySchema>;

// Role Menu Permissions table - stores view/modify permissions per role per menu
export const roleMenuPermissions = pgTable("role_menu_permissions", {
  id: serial("id").primaryKey(),
  organizationId: integer("organization_id").notNull().references(() => organizations.id),
  roleId: integer("role_id").notNull().references(() => roles.id, { onDelete: "cascade" }),
  menuKey: varchar("menu_key", { length: 100 }).notNull(),
  canView: boolean("can_view").default(false).notNull(),
  canModify: boolean("can_modify").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  unique("unique_role_menu_permission").on(table.organizationId, table.roleId, table.menuKey)
]);

export const roleMenuPermissionsRelations = relations(roleMenuPermissions, ({ one }) => ({
  organization: one(organizations, { fields: [roleMenuPermissions.organizationId], references: [organizations.id] }),
  role: one(roles, { fields: [roleMenuPermissions.roleId], references: [roles.id] }),
}));

// Enforce MenuKey enum in validation schema
export const insertRoleMenuPermissionSchema = createInsertSchema(roleMenuPermissions, {
  menuKey: menuKeySchema,
}).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type RoleMenuPermission = typeof roleMenuPermissions.$inferSelect;
export type InsertRoleMenuPermission = z.infer<typeof insertRoleMenuPermissionSchema>;

export const insertAttendanceProcessSchedulerSchema = createInsertSchema(attendanceProcessScheduler).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertCommunicationChannelsSchema = createInsertSchema(communicationChannels).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Attendance Frameworks table - Core framework configuration
export const attendanceFrameworks = pgTable("attendance_frameworks", {
  id: serial("id").primaryKey(),
  organizationId: integer("organization_id").notNull().references(() => organizations.id),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  effectiveDate: date("effective_date"),
  endDate: date("end_date"),
  
  // Step 1: Initial Setup
  shiftId: integer("shift_id").references(() => shifts.id),
  shiftName: varchar("shift_name"),
  workPattern: varchar("work_pattern"), // 5 Days, 6 Days, Custom
  businessHoursId: integer("business_hours_id").references(() => businessHours.id),
  breakManagementId: integer("break_management_id").references(() => breakManagement.id),
  
  // Step 2: Attendance Regulations  
  workingMethodIds: jsonb("working_method_ids").$type<number[]>().default([]),
  punctualityRules: jsonb("punctuality_rules").$type<{
    graceTime: number;
    lateMarkAfter: number;
    halfDayAfter: number;
    absentAfter: number;
  }>(),
  
  // Step 3: Attendance Tracking
  recordingModeIds: jsonb("recording_mode_ids").$type<number[]>().default([]),
  communicationChannelId: integer("communication_channel_id").references(() => communicationChannels.id),
  attendanceProcessSchedulerId: integer("attendance_process_scheduler_id").references(() => attendanceProcessScheduler.id),
  
  // Step 4: Employee Assignment
  assignmentMode: varchar("assignment_mode", { enum: ["employee", "attribute", "individual"] }).default("employee"),
  assignedEmployeeIds: jsonb("assigned_employee_ids").$type<string[]>().default([]),
  attributeConditions: jsonb("attribute_conditions").$type<Array<{
    id: string;
    attributeType: string;
    attributeValue: string;
  }>>().default([]),
  manualOverrides: jsonb("manual_overrides").$type<{
    added: string[];
    removed: string[];
  }>().default({ added: [], removed: [] }),
  reportingManagerId: varchar("reporting_manager_id").references(() => users.id),
  
  status: varchar("status", { enum: ["draft", "published", "expired"] }).default("draft"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const attendanceFrameworksRelations = relations(attendanceFrameworks, ({ one, many }) => ({
  organization: one(organizations, { fields: [attendanceFrameworks.organizationId], references: [organizations.id] }),
  shift: one(shifts, { fields: [attendanceFrameworks.shiftId], references: [shifts.id] }),
  businessHours: one(businessHours, { fields: [attendanceFrameworks.businessHoursId], references: [businessHours.id] }),
  breakManagement: one(breakManagement, { fields: [attendanceFrameworks.breakManagementId], references: [breakManagement.id] }),
  communicationChannel: one(communicationChannels, { fields: [attendanceFrameworks.communicationChannelId], references: [communicationChannels.id] }),
  attendanceProcessScheduler: one(attendanceProcessScheduler, { fields: [attendanceFrameworks.attendanceProcessSchedulerId], references: [attendanceProcessScheduler.id] }),
  reportingManager: one(users, { fields: [attendanceFrameworks.reportingManagerId], references: [users.id] }),
}));

export const insertAttendanceFrameworkSchema = createInsertSchema(attendanceFrameworks).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const attendanceProcessSchedulerRelations = relations(attendanceProcessScheduler, ({ one }) => ({
  organization: one(organizations, { fields: [attendanceProcessScheduler.organizationId], references: [organizations.id] }),
}));

export const communicationChannelsRelations = relations(communicationChannels, ({ one }) => ({
  organization: one(organizations, { fields: [communicationChannels.organizationId], references: [organizations.id] }),
}));

// Workflow Management Tables
export const workflows = pgTable("workflows", {
  id: serial("id").primaryKey(),
  organizationId: integer("organization_id").notNull().references(() => organizations.id),
  workflowName: varchar("workflow_name", { length: 100 }).notNull(),
  effectiveDate: date("effective_date").notNull(),
  process: varchar("process", { length: 200 }).notNull(),
  subProcess: varchar("sub_process", { length: 200 }).notNull(),
  description: text("description"),
  employeesInvolved: varchar("employees_involved", { length: 50 }), // e.g., "12+ Employees"
  createdBy: varchar("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const workflowSteps = pgTable("workflow_steps", {
  id: serial("id").primaryKey(),
  workflowId: integer("workflow_id").notNull().references(() => workflows.id, { onDelete: "cascade" }),
  stepNumber: integer("step_number").notNull(),
  title: varchar("title", { length: 200 }).notNull(),
  assignedRoleIds: jsonb("assigned_role_ids").$type<number[]>().notNull().default([]),
  forwardToNextReview: boolean("forward_to_next_review").default(false),
  autoApproval: boolean("auto_approval").default(false),
  forwardAfterDays: integer("forward_after_days").default(0),
  forwardAfterHours: integer("forward_after_hours").default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

export const workflowsRelations = relations(workflows, ({ one, many }) => ({
  organization: one(organizations, { fields: [workflows.organizationId], references: [organizations.id] }),
  createdByUser: one(users, { fields: [workflows.createdBy], references: [users.id] }),
  steps: many(workflowSteps),
}));

export const workflowStepsRelations = relations(workflowSteps, ({ one }) => ({
  workflow: one(workflows, { fields: [workflowSteps.workflowId], references: [workflows.id] }),
}));

export const insertWorkflowSchema = createInsertSchema(workflows).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertWorkflowStepSchema = createInsertSchema(workflowSteps).omit({
  id: true,
  createdAt: true,
});



// Attendance Cut-off data
export const attendanceCutoff = pgTable("attendance_cutoff", {
  id: serial("id").primaryKey(),
  organizationId: integer("organization_id").notNull().references(() => organizations.id),
  payPeriod: varchar("pay_period").notNull(), // e.g., "Apr 2024"
  month: integer("month").notNull(), // 0-11 (JavaScript month format)
  year: integer("year").notNull(),
  cutoffDate: date("cutoff_date").notNull(),
  graceDays: integer("grace_days").default(0),
  deadlineForRegistration: date("deadline_for_registration"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertAttendanceCutoffSchema = createInsertSchema(attendanceCutoff).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const attendanceCutoffRelations = relations(attendanceCutoff, ({ one }) => ({
  organization: one(organizations, { fields: [attendanceCutoff.organizationId], references: [organizations.id] }),
}));

// Attendance Notifications table
export const attendanceNotifications = pgTable("attendance_notifications", {
  id: serial("id").primaryKey(),
  organizationId: integer("organization_id").notNull(),
  ruleName: varchar("rule_name", { length: 30 }).notNull(),
  conditionType: varchar("condition_type", { length: 100 }).notNull(),
  conditionOperator: varchar("condition_operator", { length: 10 }).notNull().default("="),
  conditionValue: integer("condition_value").notNull(),
  conditionOperator2: varchar("condition_operator2", { length: 10 }),
  conditionValue2: integer("condition_value2"),
  conditionUnit: varchar("condition_unit", { length: 20 }).notNull(),
  numberOfInstances: varchar("number_of_instances", { length: 20 }).notNull().default("1"),
  period: varchar("period", { length: 50 }).notNull(),
  calendarMonths: text("calendar_months").array().notNull(),
  outcomeType: varchar("outcome_type", { length: 20 }).notNull(), // 'reward' or 'penalty'
  selectOutcome: varchar("select_outcome", { length: 100 }).notNull(),
  lopDays: decimal("lop_days", { precision: 5, scale: 2 }),
  bonusAmount: decimal("bonus_amount", { precision: 10, scale: 2 }),
  compOffDays: decimal("comp_off_days", { precision: 5, scale: 2 }),
  deductLeaveDays: decimal("deduct_leave_days", { precision: 5, scale: 2 }),
  leaveType: varchar("leave_type", { length: 50 }),
  message: text("message").notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  createdBy: integer("created_by"),
  updatedBy: integer("updated_by"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => ({
  uniqueRuleName: unique("unique_rule_name_per_org").on(table.organizationId, table.ruleName, table.isActive),
  orgActiveIdx: index("attendance_notifications_org_active_idx").on(table.organizationId, table.isActive),
}));

export const attendanceNotificationsRelations = relations(attendanceNotifications, ({ one }) => ({
  organization: one(organizations, { fields: [attendanceNotifications.organizationId], references: [organizations.id] }),
}));

export const insertAttendanceNotificationSchema = createInsertSchema(attendanceNotifications)
  .omit({
    id: true,
    createdAt: true,
    updatedAt: true,
  })
  .extend({
    ruleName: z.string().min(3).max(30).regex(/^[a-zA-Z0-9\s\-_]+$/, "Rule name must not contain special characters"),
    conditionOperator: z.enum(["=", ">", "<", ">=", "<="]),
    conditionValue: z.number().positive("Condition value must be a positive number"),
    numberOfInstances: z.string().min(1, "Number of instances is required"),
    calendarMonths: z.array(z.string()).min(1, "At least one month must be selected"),
    outcomeType: z.enum(["reward", "penalty"]),
    lopDays: z.number().positive().max(99.99).optional(),
    bonusAmount: z.number().positive().max(99999999.99).optional(),
    compOffDays: z.number().positive().max(99.99).optional(),
    deductLeaveDays: z.number().positive().max(99.99).optional(),
    leaveType: z.enum(["Casual leave", "Earned leave", "Privilege leave"]).optional(),
    message: z.string().min(1, "Message is required"),
  });

export type InsertAttendanceProcessScheduler = z.infer<typeof insertAttendanceProcessSchedulerSchema>;
export type InsertCommunicationChannels = z.infer<typeof insertCommunicationChannelsSchema>;
export type CommunicationChannels = typeof communicationChannels.$inferSelect;
export type InsertAttendanceCutoff = z.infer<typeof insertAttendanceCutoffSchema>;
export type AttendanceCutoff = typeof attendanceCutoff.$inferSelect;
export type InsertAttendanceNotification = z.infer<typeof insertAttendanceNotificationSchema>;
export type AttendanceNotification = typeof attendanceNotifications.$inferSelect;

// History Migration Tables
export const attendanceHistoryPunches = pgTable("attendance_history_punches", {
  id: serial("id").primaryKey(),
  organizationId: integer("organization_id").notNull().references(() => organizations.id),
  migrationId: integer("migration_id").notNull(),
  userId: varchar("user_id").notNull(),
  userName: varchar("user_name"),
  date: date("date").notNull(),
  punchTime: timestamp("punch_time").notNull(),
  recordingMode: varchar("recording_mode").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const attendanceHistorySummary = pgTable("attendance_history_summary", {
  id: serial("id").primaryKey(),
  organizationId: integer("organization_id").notNull().references(() => organizations.id),
  migrationId: integer("migration_id").notNull(),
  userId: varchar("user_id").notNull(),
  userName: varchar("user_name"),
  date: date("date").notNull(),
  clockInTime: timestamp("clock_in_time").notNull(),
  clockOutTime: timestamp("clock_out_time").notNull(),
  recordingMode: varchar("recording_mode").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const migrationAudit = pgTable("migration_audit", {
  id: serial("id").primaryKey(),
  organizationId: integer("organization_id").notNull().references(() => organizations.id),
  uploadedBy: varchar("uploaded_by").notNull().references(() => users.id),
  fileName: varchar("file_name").notNull(),
  migrationType: varchar("migration_type", { enum: ["detailed", "summary"] }).notNull(),
  totalRecords: integer("total_records").notNull(),
  successfulRecords: integer("successful_records").notNull(),
  failedRecords: integer("failed_records").notNull(),
  status: varchar("status", { enum: ["processing", "completed", "failed"] }).notNull(),
  errorReport: text("error_report"),
  createdAt: timestamp("created_at").defaultNow(),
});

// History Migration Relations
export const attendanceHistoryPunchesRelations = relations(attendanceHistoryPunches, ({ one }) => ({
  organization: one(organizations, { fields: [attendanceHistoryPunches.organizationId], references: [organizations.id] }),
}));

export const attendanceHistorySummaryRelations = relations(attendanceHistorySummary, ({ one }) => ({
  organization: one(organizations, { fields: [attendanceHistorySummary.organizationId], references: [organizations.id] }),
}));

export const migrationAuditRelations = relations(migrationAudit, ({ one }) => ({
  organization: one(organizations, { fields: [migrationAudit.organizationId], references: [organizations.id] }),
  uploadedByUser: one(users, { fields: [migrationAudit.uploadedBy], references: [users.id] }),
}));

// History Migration Insert Schemas
export const insertAttendanceHistoryPunchSchema = createInsertSchema(attendanceHistoryPunches).omit({
  id: true,
  createdAt: true,
});

export const insertAttendanceHistorySummarySchema = createInsertSchema(attendanceHistorySummary).omit({
  id: true,
  createdAt: true,
});

export const insertMigrationAuditSchema = createInsertSchema(migrationAudit).omit({
  id: true,
  createdAt: true,
});

// History Migration Types
export type InsertAttendanceHistoryPunch = z.infer<typeof insertAttendanceHistoryPunchSchema>;
export type AttendanceHistoryPunch = typeof attendanceHistoryPunches.$inferSelect;
export type InsertAttendanceHistorySummary = z.infer<typeof insertAttendanceHistorySummarySchema>;
export type AttendanceHistorySummary = typeof attendanceHistorySummary.$inferSelect;
export type InsertMigrationAudit = z.infer<typeof insertMigrationAuditSchema>;
export type MigrationAudit = typeof migrationAudit.$inferSelect;

// ===== ATTENDANCE DATA PIPELINE TABLES =====

// Source Table 1: Punch Data (unprocessed)
export const punchData = pgTable("punch_data", {
  id: serial("id").primaryKey(),
  orgId: integer("org_id").notNull().references(() => organizations.id),
  employeeId: varchar("employee_id").notNull(),
  employeeNumber: varchar("employee_number").notNull(),
  punchTime: timestamp("punch_time").notNull(),
  recordingMode: varchar("recording_mode").notNull(), // web, mobile, kiosk, etc.
  location: text("location"),
  deviceInfo: text("device_info"),
  rawData: jsonb("raw_data"), // Original payload from source
  createdAt: timestamp("created_at").defaultNow(),
});

// Source Table 2: Biometric Data (unprocessed)
export const biometricData = pgTable("biometric_data", {
  id: serial("id").primaryKey(),
  orgId: integer("org_id").notNull().references(() => organizations.id),
  employeeId: varchar("employee_id").notNull(),
  employeeNumber: varchar("employee_number").notNull(),
  deviceId: varchar("device_id").notNull(),
  punchTime: timestamp("punch_time").notNull(),
  biometricType: varchar("biometric_type").notNull(), // fingerprint, face, iris
  confidence: decimal("confidence", { precision: 5, scale: 2 }), // 0-100
  rawData: jsonb("raw_data"), // Original biometric payload
  createdAt: timestamp("created_at").defaultNow(),
});

// Source Table 3: Other Punch Data (unprocessed)
export const otherPunchData = pgTable("other_punch_data", {
  id: serial("id").primaryKey(),
  orgId: integer("org_id").notNull().references(() => organizations.id),
  employeeId: varchar("employee_id").notNull(),
  employeeNumber: varchar("employee_number").notNull(),
  punchTime: timestamp("punch_time").notNull(),
  recordingMode: varchar("recording_mode").notNull(), // rfid, qr_code, manual, etc.
  sourceSystem: varchar("source_system"), // Name of the source system
  externalId: varchar("external_id"), // ID from external system
  rawData: jsonb("raw_data"), // Original payload from source
  createdAt: timestamp("created_at").defaultNow(),
});

// Source Table 4: Manual Web Entry (unprocessed)
export const manualWebEntry = pgTable("manual_web_entry", {
  id: serial("id").primaryKey(),
  orgId: integer("org_id").notNull().references(() => organizations.id),
  employeeId: varchar("employee_id").notNull(),
  employeeNumber: varchar("employee_number").notNull(),
  date: date("date").notNull().default(sql`CURRENT_DATE`),
  punchTimes: timestamp("punch_times").array().notNull().default(sql`'{}'`),
  recordingMode: varchar("recording_mode").notNull(), // manual_web, web, etc.
  method: varchar("method").notNull(), // web, qr, face
  location: text("location"), // Location information
  deviceInfo: text("device_info"), // Device information
  rawData: jsonb("raw_data"), // Original payload for audit
  createdAt: timestamp("created_at").defaultNow(),
});

// Consolidated Table: Attendance Logs (all unprocessed data)
export const attendanceLogs = pgTable("attendance_logs", {
  id: serial("id").primaryKey(),
  orgId: integer("org_id").notNull().references(() => organizations.id),
  employeeId: varchar("employee_id").notNull(),
  employeeNumber: varchar("employee_number").notNull(),
  date: date("date").notNull().default(sql`CURRENT_DATE`),
  punchTimes: timestamp("punch_times").array().notNull().default(sql`'{}'`),
  recordingMode: varchar("recording_mode").notNull(), // biometric, punch, manual, rfid, etc.
  source: varchar("source"), // Recording mode type from framework (e.g., "Manual Entry Web", "Facial Recognition")
  sourceTable: varchar("source_table").notNull(), // punch_data, biometric_data, other_punch_data, manual_web_entry
  sourceId: integer("source_id").notNull(), // ID from source table
  isProcessed: boolean("is_processed").default(false),
  processedAt: timestamp("processed_at"),
  rawData: jsonb("raw_data"), // Copy of original data for audit
  createdAt: timestamp("created_at").defaultNow(),
});

// Processed Table: Attendance Register (final processed data)
export const attendanceRegister = pgTable("attendance_register", {
  id: serial("id").primaryKey(),
  orgId: integer("org_id").notNull().references(() => organizations.id),
  employeeId: varchar("employee_id").notNull(),
  employeeNumber: varchar("employee_number").notNull(),
  attendanceDate: date("attendance_date").notNull(),
  punchTimes: jsonb("punch_times").notNull(), // Array of timestamps: ["09:00:00", "13:00:00", "14:00:00", "18:00:00"]
  totalHours: decimal("total_hours", { precision: 5, scale: 2 }),
  clockIn: timestamp("clock_in"), // First punch of the day
  clockOut: timestamp("clock_out"), // Last punch of the day
  status: varchar("status", { enum: ["present", "absent", "partial", "late"] }).default("present"),
  sourceLogIds: jsonb("source_log_ids").notNull(), // Array of attendance_logs IDs that contributed to this record
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  // Optimize queries with compound index
  index("attendance_register_org_employee_date_idx").on(table.orgId, table.employeeNumber, table.attendanceDate),
  // Unique constraint: one record per employee per date per org
  unique("attendance_register_unique").on(table.orgId, table.employeeNumber, table.attendanceDate),
]);

// Regularization Requests Table  
export const regularizationRequests = pgTable("regularization_requests", {
  id: serial("id").primaryKey(),
  orgId: integer("org_id").notNull().references(() => organizations.id),
  employeeNumber: varchar("employee_number").notNull(),
  requestDate: date("request_date").notNull(),
  requestType: varchar("request_type"), // e.g. Full Day, Partial Day, Attendance Correction
  comments: text("comments"),
  status: varchar("status", { enum: ["Pending", "Approved", "Rejected"] }).default("Pending"),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  // Index for efficient org + employee filtering
  index("regularization_requests_org_employee_idx").on(table.orgId, table.employeeNumber),
]);

// Working Method Requests Table
export const workingMethodRequests = pgTable("working_method_requests", {
  id: serial("id").primaryKey(),
  orgId: integer("org_id").notNull().references(() => organizations.id),
  employeeNumber: varchar("employee_number").notNull(),
  requestName: varchar("request_name"),
  requestType: varchar("request_type"), // Work From Home, Business Travel, etc.
  startDate: date("start_date").notNull(),
  endDate: date("end_date").notNull(),
  reason: text("reason"),
  status: varchar("status", { enum: ["Pending", "Approved", "Rejected"] }).default("Pending"),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  // Index for efficient org + employee filtering
  index("working_method_requests_org_employee_idx").on(table.orgId, table.employeeNumber),
]);

// Manual Web Entry types and schema
export const insertManualWebEntrySchema = createInsertSchema(manualWebEntry);
export type InsertManualWebEntry = z.infer<typeof insertManualWebEntrySchema>;
export type ManualWebEntry = typeof manualWebEntry.$inferSelect;

// ===== RELATIONS =====

export const punchDataRelations = relations(punchData, ({ one }) => ({
  organization: one(organizations, { fields: [punchData.orgId], references: [organizations.id] }),
}));

export const biometricDataRelations = relations(biometricData, ({ one }) => ({
  organization: one(organizations, { fields: [biometricData.orgId], references: [organizations.id] }),
}));

export const otherPunchDataRelations = relations(otherPunchData, ({ one }) => ({
  organization: one(organizations, { fields: [otherPunchData.orgId], references: [organizations.id] }),
}));

export const attendanceLogsRelations = relations(attendanceLogs, ({ one }) => ({
  organization: one(organizations, { fields: [attendanceLogs.orgId], references: [organizations.id] }),
}));

export const attendanceRegisterRelations = relations(attendanceRegister, ({ one }) => ({
  organization: one(organizations, { fields: [attendanceRegister.orgId], references: [organizations.id] }),
}));

export const regularizationRequestsRelations = relations(regularizationRequests, ({ one }) => ({
  organization: one(organizations, { fields: [regularizationRequests.orgId], references: [organizations.id] }),
}));

export const workingMethodRequestsRelations = relations(workingMethodRequests, ({ one }) => ({
  organization: one(organizations, { fields: [workingMethodRequests.orgId], references: [organizations.id] }),
}));

// ===== INSERT SCHEMAS =====

export const insertPunchDataSchema = createInsertSchema(punchData).omit({
  id: true,
  createdAt: true,
}).extend({
  employeeId: z.string().min(1, "Employee ID is required"),
  employeeNumber: z.string().min(1, "Employee number is required"),
  recordingMode: z.string().min(1, "Recording mode is required"),
});

export const insertBiometricDataSchema = createInsertSchema(biometricData).omit({
  id: true,
  createdAt: true,
}).extend({
  employeeId: z.string().min(1, "Employee ID is required"),
  employeeNumber: z.string().min(1, "Employee number is required"),
  deviceId: z.string().min(1, "Device ID is required"),
  biometricType: z.string().min(1, "Biometric type is required"),
});

export const insertOtherPunchDataSchema = createInsertSchema(otherPunchData).omit({
  id: true,
  createdAt: true,
}).extend({
  employeeId: z.string().min(1, "Employee ID is required"),
  employeeNumber: z.string().min(1, "Employee number is required"),
  recordingMode: z.string().min(1, "Recording mode is required"),
});

export const insertAttendanceLogSchema = createInsertSchema(attendanceLogs).omit({
  id: true,
  createdAt: true,
  processedAt: true,
}).extend({
  employeeId: z.string().min(1, "Employee ID is required"),
  employeeNumber: z.string().min(1, "Employee number is required"),
  recordingMode: z.string().min(1, "Recording mode is required"),
  sourceTable: z.string().min(1, "Source table is required"),
});

export const insertAttendanceRegisterSchema = createInsertSchema(attendanceRegister).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  employeeId: z.string().min(1, "Employee ID is required"),
  employeeNumber: z.string().min(1, "Employee number is required"),
  punchTimes: z.array(z.string()).min(1, "At least one punch time is required"),
  sourceLogIds: z.array(z.number()).min(1, "Source log IDs are required"),
});

export const insertRegularizationRequestSchema = createInsertSchema(regularizationRequests).omit({
  id: true,
  createdAt: true,
}).extend({
  employeeNumber: z.string().min(1, "Employee number is required"),
  requestDate: z.coerce.date({ required_error: "Request date is required" }),
});

export const insertWorkingMethodRequestSchema = createInsertSchema(workingMethodRequests).omit({
  id: true,
  createdAt: true,
}).extend({
  employeeNumber: z.string().min(1, "Employee number is required"),
  startDate: z.coerce.date({ required_error: "Start date is required" }),
  endDate: z.coerce.date({ required_error: "End date is required" }),
});

// ===== TYPES =====

export type InsertPunchData = z.infer<typeof insertPunchDataSchema>;
export type PunchData = typeof punchData.$inferSelect;
export type InsertBiometricData = z.infer<typeof insertBiometricDataSchema>;
export type BiometricData = typeof biometricData.$inferSelect;
export type InsertOtherPunchData = z.infer<typeof insertOtherPunchDataSchema>;
export type OtherPunchData = typeof otherPunchData.$inferSelect;
export type InsertAttendanceLog = z.infer<typeof insertAttendanceLogSchema>;
export type AttendanceLog = typeof attendanceLogs.$inferSelect;
export type InsertAttendanceRegister = z.infer<typeof insertAttendanceRegisterSchema>;
export type AttendanceRegister = typeof attendanceRegister.$inferSelect;
export type InsertRegularizationRequest = z.infer<typeof insertRegularizationRequestSchema>;
export type RegularizationRequest = typeof regularizationRequests.$inferSelect;
export type InsertWorkingMethodRequest = z.infer<typeof insertWorkingMethodRequestSchema>;
export type WorkingMethodRequest = typeof workingMethodRequests.$inferSelect;
