import { pgTable, text, integer, timestamp, boolean, jsonb, serial, date } from "drizzle-orm/pg-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod";

// Biometric Integrations table
export const biometricIntegrations = pgTable("biometric_integrations", {
  id: serial("id").primaryKey(),
  organizationId: integer("organization_id").notNull(),
  name: text("name").notNull(),
  integrationType: text("integration_type").notNull(), // 'database', 'api', 'direct_device'
  provider: text("provider").notNull(), // 'ZKTeco', 'Matrix', etc.
  modelName: text("model_name").notNull(),
  serialNumber: text("serial_number").notNull(),
  description: text("description"),
  location: text("location").notNull(),
  status: text("status").notNull().default("offline"), // 'online', 'offline', 'maintenance', 'testing'
  lastSync: timestamp("last_sync"),
  totalRecords: integer("total_records").default(0),
  
  // Encrypted configuration (JSON)
  configuration: jsonb("configuration").notNull(), // DatabaseConfig | ApiConfig | DeviceConfig
  
  // Sync settings
  syncSettings: jsonb("sync_settings").notNull(), // SyncSettings object
  
  // Timestamps
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
  isActive: boolean("is_active").default(true).notNull()
});

// Biometric Sync Logs table
export const biometricSyncLogs = pgTable("biometric_sync_logs", {
  id: serial("id").primaryKey(),
  integrationId: integer("integration_id").notNull(),
  integrationName: text("integration_name").notNull(),
  action: text("action").notNull(), // 'employee_upload', 'attendance_download', 'configuration_sync', 'feasibility_test'
  status: text("status").notNull(), // 'success', 'failed', 'pending', 'in_progress'
  recordsCount: integer("records_count").default(0),
  syncDuration: integer("sync_duration"), // in seconds
  retryCount: integer("retry_count").default(0),
  errorMessage: text("error_message"),
  timestamp: timestamp("timestamp").defaultNow().notNull(),
  
  // Additional metadata
  metadata: jsonb("metadata"), // Store additional sync information
});

// Biometric Alert Configurations table
export const biometricAlertConfigs = pgTable("biometric_alert_configs", {
  id: serial("id").primaryKey(),
  organizationId: integer("organization_id").notNull(),
  
  // Alert types
  deviceOfflineAlerts: boolean("device_offline_alerts").default(true),
  configChangeAlerts: boolean("config_change_alerts").default(true),
  syncFailureAlerts: boolean("sync_failure_alerts").default(true),
  syncSuccessAlerts: boolean("sync_success_alerts").default(false),
  
  // Notification channels
  emailNotifications: boolean("email_notifications").default(true),
  smsNotifications: boolean("sms_notifications").default(false),
  whatsappNotifications: boolean("whatsapp_notifications").default(false),
  
  // Notification settings
  notificationRecipients: jsonb("notification_recipients"), // Array of email addresses, phone numbers
  
  // Auto sync settings
  autoSyncEnabled: boolean("auto_sync_enabled").default(true),
  syncInterval: integer("sync_interval").default(60), // in minutes
  
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull()
});

// Biometric Device Credentials (encrypted storage)
export const biometricCredentials = pgTable("biometric_credentials", {
  id: serial("id").primaryKey(),
  integrationId: integer("integration_id").notNull(),
  credentialType: text("credential_type").notNull(), // 'database_password', 'api_key', 'device_auth'
  encryptedValue: text("encrypted_value").notNull(), // Encrypted credential
  keyId: text("key_id").notNull(), // Reference to encryption key
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull()
});

// Biometric Sync Data - received from devices
export const biometricSyncData = pgTable("biometric_sync_data", {
  id: serial("id").primaryKey(),
  deviceId: text("device_id").notNull(),
  organizationId: integer("organization_id").notNull(),
  employeeId: text("employee_id").notNull(),
  recordedDate: date("recorded_date").notNull(), // Single date value
  punchTimes: jsonb("punch_times").notNull(), // Array of times as requested
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull()
});

// Type definitions
export type BiometricIntegration = typeof biometricIntegrations.$inferSelect;
export type InsertBiometricIntegration = typeof biometricIntegrations.$inferInsert;

export type BiometricSyncLog = typeof biometricSyncLogs.$inferSelect;
export type InsertBiometricSyncLog = typeof biometricSyncLogs.$inferInsert;

export type BiometricAlertConfig = typeof biometricAlertConfigs.$inferSelect;
export type InsertBiometricAlertConfig = typeof biometricAlertConfigs.$inferInsert;

export type BiometricCredential = typeof biometricCredentials.$inferSelect;
export type InsertBiometricCredential = typeof biometricCredentials.$inferInsert;

export type BiometricSyncData = typeof biometricSyncData.$inferSelect;
export type InsertBiometricSyncData = typeof biometricSyncData.$inferInsert;

// Zod schemas for configuration objects
export const databaseConfigSchema = z.object({
  hostName: z.string().min(1, "Host name is required"),
  portNumber: z.number().nullable(),
  databaseName: z.string().min(1, "Database name is required"),
  user: z.string().min(1, "User is required"),
  passwordKeyId: z.string().optional(), // For encrypted password reference
  password: z.string().min(1, "Password is required"), // Direct password for form submission
  databaseType: z.enum(["mysql", "sql", "postgresql", "msaccess"]),
  databasePath: z.string().optional(),
  dbQuery: z.string().min(1, "DB Query is required"),
});

export const apiConfigSchema = z.object({
  baseUrl: z.string().url("Valid base URL is required"),
  apiKeyId: z.string().min(1, "API Key ID is required"),
  authMethod: z.enum(["bearer", "api_key", "basic"]),
  documentationUrl: z.string().url().optional(),
});

export const deviceConfigSchema = z.object({
  deviceIP: z.string().min(1, "Device IP is required"),
  devicePort: z.number().min(1, "Device port is required"),
  protocol: z.enum(["tcp", "http", "https"]),
  authCredentialsKeyId: z.string().optional(),
});

// Zod schemas for validation
export const insertBiometricIntegrationSchema = createInsertSchema(biometricIntegrations, {
  name: z.string().min(1, "Name is required"),
  integrationType: z.enum(["database", "api", "direct_device"]),
  provider: z.string().min(1, "Provider is required"),
  modelName: z.string().min(1, "Model name is required"),
  serialNumber: z.string().min(1, "Serial number is required"),
  location: z.string().min(1, "Location is required"),
  status: z.enum(["online", "offline", "maintenance", "testing"]).default("offline"),
}).omit({
  id: true,
  organizationId: true, // Omit organizationId since it's set from JWT token on server
  createdAt: true,
  updatedAt: true
}).extend({
  // Add configuration validation based on integration type
  configuration: z.union([databaseConfigSchema, apiConfigSchema, deviceConfigSchema]),
  syncSettings: z.object({
    isSyncBackDated: z.boolean(),
    syncFromDate: z.string().optional(),
    syncToDate: z.string().optional(),
    syncType: z.enum(["employee_number", "biometric"]),
    isSyncLive: z.boolean(),
    syncFrequency: z.number().min(1),
    liveSyncCommencementDate: z.string().optional(),
    lastSyncAttempt: z.string().optional(),
    nextScheduledSync: z.string().optional(),
  }),
});

export const insertBiometricSyncLogSchema = createInsertSchema(biometricSyncLogs, {
  integrationId: z.number().min(1),
  integrationName: z.string().min(1),
  action: z.enum(["employee_upload", "attendance_download", "configuration_sync", "feasibility_test"]),
  status: z.enum(["success", "failed", "pending", "in_progress"]),
  recordsCount: z.number().min(0).default(0),
  retryCount: z.number().min(0).default(0)
}).omit({
  id: true,
  timestamp: true
});

export const insertBiometricAlertConfigSchema = createInsertSchema(biometricAlertConfigs, {
  organizationId: z.number().min(1),
  syncInterval: z.number().min(1).max(1440) // 1 minute to 24 hours
}).omit({
  id: true,
  createdAt: true,
  updatedAt: true
});

export const insertBiometricSyncDataSchema = createInsertSchema(biometricSyncData, {
  deviceId: z.string().min(1, "Device ID is required"),
  organizationId: z.number().min(1, "Organization ID is required"),
  employeeId: z.string().min(1, "Employee ID is required"),
  recordedDate: z.string().min(1, "Recorded date is required"), // Will accept date string and convert
  punchTimes: z.array(z.string()).min(1, "At least one punch time is required")
}).omit({
  id: true,
  createdAt: true,
  updatedAt: true
});

// Configuration type definitions for JSON fields - Updated per requirements
export interface DatabaseConfig {
  hostName: string;
  portNumber: number | null;
  databaseName: string;
  user: string;
  passwordKeyId: string; // Reference to encrypted password
  password: string; // Direct password for form submission
  databaseType: "mysql" | "sql" | "postgresql" | "msaccess";
  databasePath?: string; // Required for MS Access
  dbQuery: string; // Resolve Tech Support Required
}

export interface ApiConfig {
  baseUrl: string;
  apiKeyId: string; // Reference to encrypted API key
  authMethod: "bearer" | "api_key" | "basic";
  documentationUrl?: string; // API Documentation/Collection
}

export interface DeviceConfig {
  deviceIP: string;
  devicePort: number;
  protocol: "tcp" | "http" | "https";
  authCredentialsKeyId?: string; // Reference to encrypted credentials
}

export interface SyncSettings {
  isSyncBackDated: boolean;
  syncFromDate?: string; // Required when isSyncBackDated is true
  syncToDate?: string; // Required when isSyncBackDated is true
  syncType: "employee_number" | "biometric";
  isSyncLive: boolean;
  syncFrequency: number; // Default: Every 1 Hour (60 minutes)
  lastSyncAttempt?: string;
  nextScheduledSync?: string;
  retrySettings?: {
    maxRetries: number;
    retryDelayMinutes: number;
  };
}

// Windows Utility and Scheduler Configuration
export interface UtilityConfig {
  isUtilityRequired: boolean;
  utilityDownloadUrl?: string;
  installationInstructions: string[];
  windowsSchedulerEnabled: boolean;
  schedulerInstructions: string[];
}

// Feasibility Test Results
export interface FeasibilityTest {
  testId: string;
  testDate: string;
  status: "pending" | "success" | "failed";
  testResults?: {
    connectionStatus: boolean;
    authenticationStatus: boolean;
    dataAccessStatus: boolean;
    errorDetails?: string;
  };
  supportRequired: boolean; // Resolve Tech Support Required
}