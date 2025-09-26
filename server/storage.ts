import {
  users,
  organizations,
  departments,
  shifts,
  employeeShifts,
  attendanceConfig,
  geofenceLocations,
  mapApiLogs,
  businessHours,
  breakManagement,
  workingMethods,
  recordingModes,
  attendanceCutoff,
  attendanceFrameworks,
  attendanceProcessScheduler,
  manualWebEntry,
  type User,
  type UpsertUser,
  type Organization,
  type InsertOrganization,
  type Department,
  type InsertDepartment,
  type Shift,
  type InsertShift,
  type EmployeeShift,
  type InsertEmployeeShift,
  type AttendanceConfig,
  type InsertAttendanceConfig,
  type GeofenceLocation,
  type InsertGeofenceLocation,
  type MapApiLog,
  type InsertMapApiLog,
  type BusinessHours,
  type InsertBusinessHours,
  type BreakManagement,
  type InsertBreakManagement,
  type WorkingMethod,
  type InsertWorkingMethod,
  type RecordingMode,
  type InsertRecordingMode,
  type AttendanceCutoff,
  type InsertAttendanceCutoff,
  type ManualWebEntry,
  type InsertManualWebEntry,
  roles,
  type Role,
  type InsertRole,
  type AttendanceHistoryPunch,
  type InsertAttendanceHistoryPunch,
  type AttendanceHistorySummary,  
  type InsertAttendanceHistorySummary,
  type MigrationAudit,
  type InsertMigrationAudit,
  attendanceHistoryPunches,
  attendanceHistorySummary,
  migrationAudit,
  // Attendance Pipeline tables
  punchData,
  biometricData,
  otherPunchData,
  attendanceLogs,
  attendanceRegister,
  type PunchData,
  type InsertPunchData,
  type BiometricData,
  type InsertBiometricData,
  type OtherPunchData,
  type InsertOtherPunchData,
  type AttendanceLog,
  type InsertAttendanceLog,
  type AttendanceRegister,
  type InsertAttendanceRegister,
  // Employee request tables
  regularizationRequests,
  workingMethodRequests,
  type RegularizationRequest,
  type InsertRegularizationRequest,
  type WorkingMethodRequest,
  type InsertWorkingMethodRequest,
} from "./shared/schema";
import { db, pool, withDbRetry } from "./db";
import { eq, and, gte, lte, desc, sql, inArray } from "drizzle-orm";
import { getTodayForOrganization, validateDateIsToday, getNowForOrganization } from "./dateUtils";

export interface IStorage {
  // User operations (mandatory for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  getUsersByRole(role: string): Promise<User[]>;
  getUsersByOrganization(organizationId: number): Promise<User[]>;
  updateUserRole(userId: string, role: string): Promise<User>;
  
  // Organization operations
  createOrganization(organization: InsertOrganization): Promise<Organization>;
  getOrganizations(): Promise<Organization[]>;
  
  // Department operations
  createDepartment(department: InsertDepartment): Promise<Department>;
  getDepartmentsByOrganization(organizationId: number): Promise<Department[]>;
  
  // Shift operations
  createShift(shift: InsertShift): Promise<Shift>;
  getShiftsByOrganization(organizationId: number): Promise<Shift[]>;
  updateShift(id: number, shift: Partial<InsertShift>): Promise<Shift>;
  deleteShift(id: number): Promise<void>;
  
  // Employee shift assignments
  assignEmployeeToShift(assignment: InsertEmployeeShift): Promise<EmployeeShift>;
  getEmployeeShifts(userId: string): Promise<EmployeeShift[]>;
  
  // Attendance operations - using new consolidated approach
  getTodaysAttendance(userId: string, orgId: number): Promise<any>;
  
  // Employee Attendance View operations
  getMyLogs(organizationId: number, employeeNumber: string): Promise<AttendanceRegister[]>;
  
  // Regularization requests operations
  getRegularizationRequests(organizationId: number, employeeNumber: string): Promise<RegularizationRequest[]>;
  createRegularizationRequest(data: InsertRegularizationRequest): Promise<RegularizationRequest>;
  
  // Working method requests operations
  getWorkingMethodRequests(organizationId: number, employeeNumber: string): Promise<WorkingMethodRequest[]>;
  createWorkingMethodRequest(data: InsertWorkingMethodRequest): Promise<WorkingMethodRequest>;
  
  // Configuration operations
  saveAttendanceConfig(config: InsertAttendanceConfig): Promise<AttendanceConfig>;
  getAttendanceConfig(organizationId: number, configType: string): Promise<AttendanceConfig | undefined>;
  
  // Geofence operations
  createGeofenceLocation(location: InsertGeofenceLocation): Promise<GeofenceLocation>;
  getGeofenceLocations(organizationId: number): Promise<GeofenceLocation[]>;
  getGeofenceLocationById(id: number, organizationId: number): Promise<GeofenceLocation | null>;
  updateGeofenceLocation(id: number, organizationId: number, data: Partial<InsertGeofenceLocation>): Promise<GeofenceLocation>;
  deleteGeofenceLocation(id: number, organizationId: number): Promise<void>;
  
  // Ola API logs operations
  createMapApiLog(log: InsertMapApiLog): Promise<MapApiLog>;
  getMapApiLogs(organizationId: number): Promise<MapApiLog[]>;
  getMapApiLogsPaginated(params: {
    organizationId: number;
    page?: number;
    pageSize?: number;
    dateFrom?: string;
    dateTo?: string;
    type?: string;
    endpoint?: string;
  }): Promise<{
    items: MapApiLog[];
    total: number;
    page: number;
    pageSize: number;
  }>;
  getMapApiLogsFilters(organizationId: number): Promise<{
    types: string[];
    endpoints: string[];
  }>;
  
  // Business hours operations
  createBusinessHours(data: InsertBusinessHours): Promise<BusinessHours>;
  getBusinessHours(organizationId: number): Promise<BusinessHours[]>;
  updateBusinessHours(id: number, organizationId: number, data: Partial<InsertBusinessHours>): Promise<BusinessHours>;
  deleteBusinessHours(id: number, organizationId: number): Promise<void>;
  
  // Break management operations
  createBreakManagement(data: InsertBreakManagement): Promise<BreakManagement>;
  getBreakManagement(organizationId: number): Promise<BreakManagement[]>;
  updateBreakManagement(id: number, organizationId: number, data: Partial<InsertBreakManagement>): Promise<BreakManagement>;
  deleteBreakManagement(id: number, organizationId: number): Promise<void>;
  
  // Working method operations
  createWorkingMethod(data: InsertWorkingMethod): Promise<WorkingMethod>;
  getWorkingMethods(organizationId: number): Promise<WorkingMethod[]>;
  updateWorkingMethod(id: number, organizationId: number, data: Partial<InsertWorkingMethod>): Promise<WorkingMethod>;
  deleteWorkingMethod(id: number, organizationId: number): Promise<void>;
  
  // Recording mode operations
  createRecordingMode(data: InsertRecordingMode): Promise<RecordingMode>;
  getRecordingModes(organizationId: number): Promise<RecordingMode[]>;
  updateRecordingMode(id: number, organizationId: number, data: Partial<InsertRecordingMode>): Promise<RecordingMode>;
  deleteRecordingMode(id: number, organizationId: number): Promise<void>;
  
  // Attendance cut-off operations
  saveAttendanceCutoff(data: InsertAttendanceCutoff): Promise<AttendanceCutoff>;
  getAttendanceCutoff(organizationId: number): Promise<AttendanceCutoff[]>;
  updateAttendanceCutoff(organizationId: number, data: InsertAttendanceCutoff[]): Promise<AttendanceCutoff[]>;
  
  // Roles operations
  createRole(data: InsertRole): Promise<Role>;
  getRoles(organizationId: number): Promise<Role[]>;
  getRoleById(id: number, organizationId: number): Promise<Role | null>;
  updateRole(id: number, organizationId: number, data: Partial<InsertRole>): Promise<Role>;
  deleteRole(id: number, organizationId: number): Promise<void>;
  
  // Framework operations
  createFramework(data: any): Promise<any>;
  getFrameworks(organizationId?: number): Promise<any[]>;
  updateFramework(id: number, data: any): Promise<any>;
  deleteFramework(id: number): Promise<void>;

  // History Migration operations
  createMigrationAudit(audit: InsertMigrationAudit): Promise<MigrationAudit>;
  getMigrationAudits(organizationId: number): Promise<MigrationAudit[]>;
  updateMigrationAuditStatus(migrationId: number, status: string, successfulRecords?: number, failedRecords?: number, errorReport?: string): Promise<void>;
  
  // Punch records operations
  insertHistoryPunches(punches: InsertAttendanceHistoryPunch[]): Promise<AttendanceHistoryPunch[]>;
  getHistoryPunchesByMigration(migrationId: number): Promise<AttendanceHistoryPunch[]>;
  
  // Summary records operations  
  insertHistorySummary(summaries: InsertAttendanceHistorySummary[]): Promise<AttendanceHistorySummary[]>;
  getHistorySummaryByMigration(migrationId: number): Promise<AttendanceHistorySummary[]>;
  
  // ===== ATTENDANCE DATA PIPELINE OPERATIONS =====
  
  // Punch Data operations (unprocessed)
  createPunchData(data: InsertPunchData): Promise<PunchData>;
  getPunchDataByOrg(orgId: number, filters?: { startDate?: string; endDate?: string; employeeId?: string }): Promise<PunchData[]>;
  
  // Biometric Data operations (unprocessed)
  createBiometricData(data: InsertBiometricData): Promise<BiometricData>;
  getBiometricDataByOrg(orgId: number, filters?: { startDate?: string; endDate?: string; employeeId?: string; deviceId?: string }): Promise<BiometricData[]>;
  
  // Other Punch Data operations (unprocessed)
  createOtherPunchData(data: InsertOtherPunchData): Promise<OtherPunchData>;
  getOtherPunchDataByOrg(orgId: number, filters?: { startDate?: string; endDate?: string; employeeId?: string; recordingMode?: string }): Promise<OtherPunchData[]>;
  
  // Attendance Logs operations (consolidated unprocessed)
  createAttendanceLog(data: {
    employeeId: string;
    employeeNumber: string;
    orgId: number;
    punchTime: Date;
    recordingMode: string;
    source: string | null;
    sourceTable: string;
    sourceId: number;
    rawData?: any;
  }): Promise<AttendanceLog>;
  getAttendanceLogsByOrg(orgId: number, filters?: { startDate?: string; endDate?: string; employeeId?: string; isProcessed?: boolean; recordingMode?: string }): Promise<AttendanceLog[]>;
  markLogsAsProcessed(orgId: number, logIds: number[]): Promise<void>;
  getUnprocessedLogs(orgId: number, limit?: number): Promise<AttendanceLog[]>;
  
  // Attendance Register operations (processed)
  createAttendanceRegister(data: InsertAttendanceRegister): Promise<AttendanceRegister>;
  getAttendanceRegisterByOrg(orgId: number, filters?: { startDate?: string; endDate?: string; employeeId?: string; status?: string }): Promise<AttendanceRegister[]>;
  updateAttendanceRegister(id: number, data: Partial<InsertAttendanceRegister>): Promise<AttendanceRegister>;
  upsertAttendanceRegister(data: InsertAttendanceRegister): Promise<AttendanceRegister>;
  
  // Clock Summary operations (direct processed import)
  createClockSummary(data: { orgId: number; employeeId: string; employeeNumber: string; attendanceDate: string; clockIn: string; clockOut: string; recordingMode: string }): Promise<AttendanceRegister>;
  
  // Processing operations
  processAttendanceLogs(orgId: number, dateRange?: { startDate: string; endDate: string }): Promise<{ processed: number; errors: any[] }>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async getUsersByRole(role: string): Promise<User[]> {
    return await db.select().from(users).where(eq(users.role, role as any));
  }

  async getUsersByOrganization(organizationId: number): Promise<User[]> {
    return await db
      .select()
      .from(users)
      .where(eq(users.organizationId, organizationId))
      .orderBy(users.firstName);
  }

  async updateUserRole(userId: string, role: string): Promise<User> {
    const [user] = await db
      .update(users)
      .set({ role: role as any, updatedAt: new Date() })
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  // Company operations
  async createOrganization(organization: InsertOrganization): Promise<Organization> {
    const [newOrganization] = await db
      .insert(organizations)
      .values(organization)
      .returning();
    return newOrganization;
  }

  async getOrganizations(): Promise<Organization[]> {
    return await db.select().from(organizations);
  }

  // Department operations
  async createDepartment(department: InsertDepartment): Promise<Department> {
    const [newDepartment] = await db
      .insert(departments)
      .values(department)
      .returning();
    return newDepartment;
  }

  async getDepartmentsByOrganization(organizationId: number): Promise<Department[]> {
    return await db
      .select()
      .from(departments)
      .where(eq(departments.organizationId, organizationId));
  }

  // Shift operations
  async createShift(shift: InsertShift): Promise<Shift> {
    const [newShift] = await db
      .insert(shifts)
      .values(shift)
      .returning();
    return newShift;
  }

  async getShiftsByOrganization(organizationId: number): Promise<Shift[]> {
    return await db
      .select()
      .from(shifts)
      .where(eq(shifts.organizationId, organizationId));
  }

  async updateShift(id: number, shift: Partial<InsertShift>): Promise<Shift> {
    const [updatedShift] = await db
      .update(shifts)
      .set(shift)
      .where(eq(shifts.id, id))
      .returning();
    return updatedShift;
  }

  async deleteShift(id: number): Promise<void> {
    await db.delete(shifts).where(eq(shifts.id, id));
  }

  // Employee shift assignments
  async assignEmployeeToShift(assignment: InsertEmployeeShift): Promise<EmployeeShift> {
    const [newAssignment] = await db
      .insert(employeeShifts)
      .values(assignment)
      .returning();
    return newAssignment;
  }

  async getEmployeeShifts(userId: string): Promise<EmployeeShift[]> {
    return await db
      .select()
      .from(employeeShifts)
      .where(eq(employeeShifts.userId, userId));
  }

  // Attendance operations
  // Old clockIn method removed - using new consolidated approach

  // Old clockOut method removed - using new consolidated approach

  // Old startBreak method removed - using new consolidated approach

  // Old endBreak method removed - using new consolidated approach

  // Old getAttendanceRecords method removed - using new consolidated approach

  async getTodaysAttendance(userId: string, orgId: number, employeeNumber?: string): Promise<any> {
    // Use timezone-aware date calculation for proper daily reset logic
      const today = await getTodayForOrganization(orgId);
    
    console.log(`🔍 getTodaysAttendance - userId: ${userId}, orgId: ${orgId}, today: ${today}`);
    
      // Get today's punch records from attendance logs
      // Try both employeeId (userId) and employeeNumber for backward compatibility
      const filters = {
        startDate: today,
        endDate: today,
        employeeId: userId // This will filter by attendanceLogs.employeeId
      };
      
      console.log(`🔍 getTodaysAttendance - filters:`, filters);
      console.log(`🔍 getTodaysAttendance - userId: ${userId}, employeeNumber: ${employeeNumber}, today: ${today}`);
      
      let todayLogs = await this.getAttendanceLogsByOrg(orgId, filters);
      
      console.log(`🔍 getTodaysAttendance - found ${todayLogs.length} logs for today with employeeId filter`);
      console.log(`🔍 getTodaysAttendance - todayLogs:`, todayLogs.map(l => ({
        id: l.id,
        employeeId: l.employeeId,
        employeeNumber: l.employeeNumber,
        punchTimes: l.punchTimes
      })));
      
      // TEMPORARY: Check what getAttendanceLogsByOrg is actually returning
      console.log(`🔍 getTodaysAttendance - Raw todayLogs:`, todayLogs);
      
      // If no logs found with employeeId, try with employeeNumber if available
      if (todayLogs.length === 0 && employeeNumber) {
        console.log(`🔍 getTodaysAttendance - trying with employeeNumber: ${employeeNumber}`);
        const employeeNumberFilters = {
          startDate: today,
          endDate: today,
          employeeId: employeeNumber // This will filter by attendanceLogs.employeeNumber
        };
        todayLogs = await this.getAttendanceLogsByOrg(orgId, employeeNumberFilters);
        console.log(`🔍 getTodaysAttendance - found ${todayLogs.length} logs for today with employeeNumber filter`);
        console.log(`🔍 getTodaysAttendance - todayLogs with employeeNumber:`, todayLogs.map(l => ({
          id: l.id,
          employeeId: l.employeeId,
          employeeNumber: l.employeeNumber,
          punchTimes: l.punchTimes
        })));
      }
    
    // Get today's processed attendance from register if available
    const registerRecords = await this.getAttendanceRegisterByOrg(orgId, {
      startDate: today,
      endDate: today,
      employeeId: employeeNumber || userId
    });
    
      // Compute attendance status
      const punchTimes = todayLogs
        .flatMap(log => log.punchTimes || [])
        .map(punchTime => punchTime.toISOString())
        .sort((a, b) => new Date(a).getTime() - new Date(b).getTime());
      
      console.log(`🔍 getTodaysAttendance - punchTimes computed:`, punchTimes);
      console.log(`🔍 getTodaysAttendance - punchTimes.length: ${punchTimes.length}`);
      
      let status = "not_clocked_in";
      let clockInTime = null;
      let clockOutTime = null;
      let breakPeriods: Array<{start: string, end?: string}> = [];
      let totalHours = 0;
      
      if (punchTimes.length > 0) {
        clockInTime = punchTimes[0];
        status = "clocked_in";
        console.log(`🔍 getTodaysAttendance - Setting status to clocked_in with clockInTime: ${clockInTime}`);
        
        if (punchTimes.length > 1) {
          // Determine status based on number of punches
          if (punchTimes.length === 2) {
            // Clock-in + Break-start: Show as "on_break"
            status = "on_break";
            console.log(`🔍 getTodaysAttendance - 2 punches detected, setting status to on_break`);
          } else if (punchTimes.length >= 3) {
            // 3+ punches: Clock-in + Break-start + Break-end (+ possibly Clock-out)
            clockOutTime = punchTimes[punchTimes.length - 1];
            
            // Check if last punch is actually a clock-out (even number of punches after clock-in)
            if (punchTimes.length % 2 === 0) {
              // Even number of punches: Clock-in + (Break-start + Break-end) pairs + Clock-out
              status = "clocked_out";
              console.log(`🔍 getTodaysAttendance - Even number of punches (${punchTimes.length}), setting status to clocked_out`);
            } else {
              // Odd number of punches: Clock-in + (Break-start + Break-end) pairs + Break-start (no clock-out yet)
              status = "on_break";
              clockOutTime = null; // No actual clock-out yet
              console.log(`🔍 getTodaysAttendance - Odd number of punches (${punchTimes.length}), setting status to on_break`);
            }
          }
          
          // Calculate break periods (pairs of punches between first and last)
          for (let i = 1; i < punchTimes.length - 1; i += 2) {
            if (i + 1 < punchTimes.length) {
              breakPeriods.push({
                start: punchTimes[i],
                end: punchTimes[i + 1]
              });
            }
          }
          
          // Calculate total hours worked (only if clocked out)
          if (status === "clocked_out" && clockOutTime) {
            const startTime = new Date(clockInTime).getTime();
            const endTime = new Date(clockOutTime).getTime();
            const totalTimeMs = endTime - startTime;
            
            // Subtract break time
            const breakTimeMs = breakPeriods.reduce((total, period) => {
              const breakStart = new Date(period.start).getTime();
              const breakEnd = new Date(period.end!).getTime();
              return total + (breakEnd - breakStart);
            }, 0);
            
            totalHours = (totalTimeMs - breakTimeMs) / (1000 * 60 * 60);
          }
        }
      } else {
        console.log(`🔍 getTodaysAttendance - No punch times found, status remains: ${status}`);
      }
    
    // Check if there's processed data in attendance_register
    if (registerRecords.length > 0) {
      const processedRecord = registerRecords[0];
      return {
        status: processedRecord.status || status,
        clockIn: processedRecord.clockIn,
        clockOut: processedRecord.clockOut,
        breakPeriods: (processedRecord as any).breakTimes || breakPeriods,
        totalHours: processedRecord.totalHours || totalHours,
        isOnBreak: false,
        currentBreakStart: null,
        clockInMethod: 'web' // Default for processed records
      };
    }
    
    return {
      status,
      clockIn: clockInTime,
      clockOut: clockOutTime,
      breakPeriods,
      totalHours,
      isOnBreak: false,
      currentBreakStart: null,
      clockInMethod: 'web'
    };
  }

  // Helper method to get recording mode type from framework
  async getRecordingModeTypeFromFramework(employeeNumber: string, orgId: number): Promise<string | null> {
    try {
      // Get employee's assigned framework
      const frameworks = await db
        .select({
          recordingModeIds: attendanceFrameworks.recordingModeIds,
          assignmentMode: attendanceFrameworks.assignmentMode,
          assignedEmployeeIds: attendanceFrameworks.assignedEmployeeIds
        })
        .from(attendanceFrameworks)
        .where(and(
          eq(attendanceFrameworks.organizationId, orgId),
          eq(attendanceFrameworks.status, 'published')
        ));

      // Filter frameworks where the employee is assigned
      const assignedFramework = frameworks.find(framework => {
        if ((framework.assignmentMode === 'employee' || framework.assignmentMode === 'individual') && framework.assignedEmployeeIds) {
          // Handle both array and JSONB formats
          if (Array.isArray(framework.assignedEmployeeIds)) {
          return framework.assignedEmployeeIds.includes(employeeNumber);
          } else if (framework.assignedEmployeeIds && typeof framework.assignedEmployeeIds === 'object') {
            // For JSONB, check if the employee number exists in the array
            return (framework.assignedEmployeeIds as any[]).some((id: any) => id === employeeNumber);
          }
          return false;
        }
        if (framework.assignmentMode === 'attribute') {
          return true; // For now, attribute-based assignment includes all
        }
        return false;
      });

      if (!assignedFramework || !assignedFramework.recordingModeIds || assignedFramework.recordingModeIds.length === 0) {
        return null;
      }

      // Get the first recording mode type (for manual web entry, it should be "Manual Entry Web")
      const recordingModeId = assignedFramework.recordingModeIds[0];
      const [recordingMode] = await db
        .select({
          type: recordingModes.type
        })
        .from(recordingModes)
        .where(eq(recordingModes.id, recordingModeId))
        .limit(1);

      return recordingMode?.type || null;
    } catch (error) {
      console.error('Error getting recording mode type from framework:', error);
      return null;
    }
  }

  // New method to create manual web entry record
  async createManualWebEntry(data: {
    employeeId: string;
    employeeNumber: string;
    orgId: number;
    punchTime: Date;
    method: string;
    location?: string;
    deviceInfo?: string;
  }): Promise<ManualWebEntry> {
    // Use timezone-aware date calculation for the organization
    const todayString = await getTodayForOrganization(data.orgId);
    
    // Check if there's already an entry for this employee on this date
    const existingEntry = await db
      .select()
      .from(manualWebEntry)
      .where(
        and(
          eq(manualWebEntry.orgId, data.orgId),
          eq(manualWebEntry.employeeId, data.employeeId),
          eq(manualWebEntry.date, todayString)
        )
      )
      .limit(1);

    if (existingEntry.length > 0) {
      // Append to existing entry
      const updatedPunchTimes = [...existingEntry[0].punchTimes, data.punchTime];
      
      const [updatedEntry] = await db
        .update(manualWebEntry)
        .set({
          punchTimes: updatedPunchTimes,
          location: data.location || existingEntry[0].location,
          deviceInfo: data.deviceInfo || existingEntry[0].deviceInfo,
          rawData: {
            ...(existingEntry[0].rawData as any || {}),
            lastPunch: {
              source: 'clock_in_widget',
              timestamp: data.punchTime.toISOString(),
              method: data.method,
              location: data.location,
              deviceInfo: data.deviceInfo
            }
          }
        })
        .where(eq(manualWebEntry.id, existingEntry[0].id))
        .returning();

      return updatedEntry;
    } else {
      // Create new entry
    const entryData: InsertManualWebEntry = {
      orgId: data.orgId,
      employeeId: data.employeeId,
      employeeNumber: data.employeeNumber,
        date: todayString,
        punchTimes: [data.punchTime],
      recordingMode: 'manual_web',
      method: data.method,
      location: data.location,
      deviceInfo: data.deviceInfo,
      rawData: {
        source: 'clock_in_widget',
        timestamp: data.punchTime.toISOString(),
        method: data.method,
        location: data.location,
        deviceInfo: data.deviceInfo
      }
    };

    const [newEntry] = await db
      .insert(manualWebEntry)
      .values(entryData)
      .returning();

    return newEntry;
    }
  }

  // New method to create attendance log entry
  async createAttendanceLog(data: {
    employeeId: string;
    employeeNumber: string;
    orgId: number;
    punchTime: Date;
    recordingMode: string;
    source: string | null;
    sourceTable: string;
    sourceId: number;
    rawData?: any;
  }): Promise<AttendanceLog> {
    // Use timezone-aware date calculation for the organization
    const todayString = await getTodayForOrganization(data.orgId);
    
    console.log('🔧 Creating attendance log with data:', {
      orgId: data.orgId,
      employeeId: data.employeeId,
      employeeNumber: data.employeeNumber,
      punchTime: data.punchTime,
      recordingMode: 'manual',
      source: data.source,
      sourceTable: data.sourceTable,
      sourceId: data.sourceId,
      isProcessed: false,
      rawData: data.rawData
    });

    // Check if there's already an attendance log for this employee on this date
    // Consolidate ALL punch sources into one record per employee per date
    const existingLog = await db
      .select()
      .from(attendanceLogs)
      .where(
        and(
          eq(attendanceLogs.orgId, data.orgId),
          eq(attendanceLogs.employeeId, data.employeeId),
          eq(attendanceLogs.date, todayString)
        )
      )
      .limit(1);

    if (existingLog.length > 0) {
      // Append to existing log and sort by time
      const updatedPunchTimes = [...existingLog[0].punchTimes, data.punchTime]
        .sort((a, b) => new Date(a).getTime() - new Date(b).getTime());
      
      // Update source information to track multiple sources
      const existingRawData = existingLog[0].rawData as any || {};
      const sources = existingRawData.sources || [];
      sources.push({
        sourceTable: data.sourceTable,
        sourceId: data.sourceId,
        source: data.source,
        punchTime: data.punchTime
      });

      const [updatedLog] = await db
        .update(attendanceLogs)
        .set({
          punchTimes: updatedPunchTimes,
          rawData: {
            ...existingRawData,
            sources: sources,
            lastPunch: data.rawData
          }
        })
        .where(eq(attendanceLogs.id, existingLog[0].id))
        .returning();

      console.log('✅ Attendance log updated successfully with ID:', updatedLog.id);
      return updatedLog;
    } else {
      // Create new log
      const [result] = await db
      .insert(attendanceLogs)
      .values({
        orgId: data.orgId,
        employeeId: data.employeeId,
        employeeNumber: data.employeeNumber,
          date: todayString,
          punchTimes: [data.punchTime],
          recordingMode: data.recordingMode,
        source: data.source,
        sourceTable: data.sourceTable,
        sourceId: data.sourceId,
        isProcessed: false,
        rawData: {
          ...data.rawData,
          sources: [{
            sourceTable: data.sourceTable,
            sourceId: data.sourceId,
            source: data.source,
            punchTime: data.punchTime
          }]
        }
        })
        .returning();
      
      console.log('✅ Attendance log created successfully with ID:', result.id);
      return result;
    }
  }

  // Old getAttendanceStats method removed - using new consolidated approach


  // Configuration operations
  async saveAttendanceConfig(config: InsertAttendanceConfig): Promise<AttendanceConfig> {
    // First check if a config already exists - use raw SQL to avoid type issues
    const existingConfig = await db
      .select()
      .from(attendanceConfig)
      .where(sql`organization_id = ${config.organizationId} AND config_type = ${config.configType}`)
      .limit(1);

    if (existingConfig.length > 0) {
      // Update existing config
      const [updatedConfig] = await db
        .update(attendanceConfig)
        .set({
          configData: config.configData,
          updatedAt: new Date(),
        })
        .where(eq(attendanceConfig.id, existingConfig[0].id))
        .returning();
      return updatedConfig;
    } else {
      // Insert new config
      const [newConfig] = await db
        .insert(attendanceConfig)
        .values({
          organizationId: config.organizationId,
          configType: config.configType,
          configData: config.configData,
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date()
        })
        .returning();
      return newConfig;
    }
  }

  async getAttendanceConfig(organizationId: number, configType: string): Promise<AttendanceConfig | undefined> {
    const [config] = await db
      .select()
      .from(attendanceConfig)
      .where(and(
        eq(attendanceConfig.organizationId, organizationId),
        eq(attendanceConfig.configType, configType)
      ));
    return config;
  }

  // Geofence operations
  async createGeofenceLocation(location: InsertGeofenceLocation): Promise<GeofenceLocation> {
    // Handle custom typed fields explicitly
    const insertData = {
      ...location,
      polygonCoordinates: location.polygonCoordinates || null,
      assignedEmployeeIds: location.assignedEmployeeIds || [],
      attributeConditions: location.attributeConditions || [],
      manualOverrides: location.manualOverrides || { added: [], removed: [] }
    };
    
    const [newLocation] = await db
      .insert(geofenceLocations)
      .values(insertData as any)
      .returning();
    return newLocation;
  }

  async getGeofenceLocations(organizationId: number): Promise<GeofenceLocation[]> {
    try {
      // Direct SQL query that works
      const result = await pool.query('SELECT * FROM geofence_locations WHERE organization_id = $1', [organizationId]);
      // Transform snake_case field names to camelCase for frontend compatibility
      return result.rows.map(row => ({
        ...row,
        organizationId: row.organization_id,
        geofenceType: row.geofence_type,
        polygonCoordinates: row.polygon_coordinates,
        isActive: row.is_active,
        assignedEmployeeIds: row.assigned_employee_ids,
        attributeConditions: row.attribute_conditions,
        manualOverrides: row.manual_overrides,
        isDraft: row.is_draft,
        assignmentMode: row.assignment_mode,
        createdAt: row.created_at
      }));
    } catch (error) {
      console.error("Error in getGeofenceLocations:", error);
      return [];
    }
  }

  async getGeofenceLocationById(id: number, organizationId: number): Promise<GeofenceLocation | null> {
    try {
      // Ensure we only get geofences belonging to the organization for security
      const result = await pool.query('SELECT * FROM geofence_locations WHERE id = $1 AND organization_id = $2', [id, organizationId]);
      const row = result.rows[0];
      if (!row) return null;
      
      // Transform snake_case field names to camelCase for frontend compatibility
      return {
        ...row,
        organizationId: row.organization_id,
        geofenceType: row.geofence_type,
        polygonCoordinates: row.polygon_coordinates,
        isActive: row.is_active,
        assignedEmployeeIds: row.assigned_employee_ids,
        attributeConditions: row.attribute_conditions,
        manualOverrides: row.manual_overrides,
        isDraft: row.is_draft,
        assignmentMode: row.assignment_mode,
        createdAt: row.created_at
      };
    } catch (error) {
      console.error("Error in getGeofenceLocationById:", error);
      return null;
    }
  }

  async updateGeofenceLocation(id: number, organizationId: number, data: Partial<InsertGeofenceLocation>): Promise<GeofenceLocation> {
    // Filter out fields that might cause type issues
    const updateData: any = {};
    Object.keys(data).forEach(key => {
      if (data[key as keyof InsertGeofenceLocation] !== undefined) {
        updateData[key] = data[key as keyof InsertGeofenceLocation];
      }
    });
    
    const [location] = await db
      .update(geofenceLocations)
      .set(updateData)
      .where(and(eq(geofenceLocations.id, id), eq(geofenceLocations.organizationId, organizationId)))
      .returning();
    
    if (!location) {
      throw new Error('Geofence location not found or access denied');
    }
    return location;
  }

  async deleteGeofenceLocation(id: number, organizationId: number): Promise<void> {
    const result = await db
      .delete(geofenceLocations)
      .where(and(eq(geofenceLocations.id, id), eq(geofenceLocations.organizationId, organizationId)))
      .returning();
    
    if (result.length === 0) {
      throw new Error('Geofence location not found or access denied');
    }
  }

  // Ola API logs operations
  async createMapApiLog(log: InsertMapApiLog): Promise<MapApiLog> {
    const [newLog] = await db
      .insert(mapApiLogs)
      .values(log)
      .returning();
    return newLog;
  }

  async getMapApiLogs(organizationId: number): Promise<MapApiLog[]> {
    return await db
      .select()
      .from(mapApiLogs)
      .where(eq(mapApiLogs.organizationId, organizationId))
      .orderBy(desc(mapApiLogs.createdAt))
      .limit(100); // Limit to recent 100 logs
  }

  async getMapApiLogsPaginated(params: {
    organizationId: number;
    page?: number;
    pageSize?: number;
    dateFrom?: string;
    dateTo?: string;
    type?: string;
    endpoint?: string;
  }): Promise<{
    items: MapApiLog[];
    total: number;
    page: number;
    pageSize: number;
  }> {
    const page = Math.max(1, params.page || 1);
    const pageSize = Math.min(100, Math.max(1, params.pageSize || 20));
    const offset = (page - 1) * pageSize;

    let whereConditions = [eq(mapApiLogs.organizationId, params.organizationId)];

    // Add date range filter
    if (params.dateFrom) {
      whereConditions.push(gte(mapApiLogs.createdAt, new Date(params.dateFrom)));
    }
    if (params.dateTo) {
      const dateTo = new Date(params.dateTo);
      dateTo.setHours(23, 59, 59, 999); // Set to end of day
      whereConditions.push(lte(mapApiLogs.createdAt, dateTo));
    }

    // Add type filter
    if (params.type) {
      whereConditions.push(eq(mapApiLogs.type, params.type));
    }

    // Add endpoint filter
    if (params.endpoint) {
      whereConditions.push(eq(mapApiLogs.endpoint, params.endpoint));
    }

    // Get total count
    const [totalResult] = await db
      .select({ count: sql`count(*)` })
      .from(mapApiLogs)
      .where(and(...whereConditions));

    const total = Number(totalResult.count);

    // Get paginated items
    const items = await db
      .select()
      .from(mapApiLogs)
      .where(and(...whereConditions))
      .orderBy(desc(mapApiLogs.createdAt))
      .limit(pageSize)
      .offset(offset);

    return {
      items,
      total,
      page,
      pageSize,
    };
  }

  async getMapApiLogsFilters(organizationId: number): Promise<{
    types: string[];
    endpoints: string[];
  }> {
    const typesResult = await db
      .selectDistinct({ type: mapApiLogs.type })
      .from(mapApiLogs)
      .where(eq(mapApiLogs.organizationId, organizationId));

    const endpointsResult = await db
      .selectDistinct({ endpoint: mapApiLogs.endpoint })
      .from(mapApiLogs)
      .where(eq(mapApiLogs.organizationId, organizationId));

    return {
      types: typesResult.map(r => r.type).filter(Boolean),
      endpoints: endpointsResult.map(r => r.endpoint).filter(Boolean),
    };
  }

  // Business hours operations
  async createBusinessHours(data: InsertBusinessHours): Promise<BusinessHours> {
    console.log("Creating business hours with data:", data);
    const [businessHour] = await db
      .insert(businessHours)
      .values(data)
      .returning();
    console.log("Created business hour:", businessHour);
    return businessHour;
  }

  async getBusinessHours(organizationId?: number): Promise<any[]> {
    // Get business hours - if organizationId provided, filter by it, otherwise get all
    if (organizationId) {
      return await db.select().from(businessHours).where(eq(businessHours.organizationId, organizationId));
    } else {
      return await db.select().from(businessHours);
    }
  }

  async updateBusinessHours(id: number, organizationId: number, data: Partial<InsertBusinessHours>): Promise<BusinessHours> {
    const [businessHour] = await db
      .update(businessHours)
      .set(data)
      .where(and(eq(businessHours.id, id), eq(businessHours.organizationId, organizationId)))
      .returning();
    
    if (!businessHour) {
      throw new Error('Business hours not found or access denied');
    }
    return businessHour;
  }

  async deleteBusinessHours(id: number, organizationId: number): Promise<void> {
    const result = await db
      .delete(businessHours)
      .where(and(eq(businessHours.id, id), eq(businessHours.organizationId, organizationId)))
      .returning();
    
    if (result.length === 0) {
      throw new Error('Business hours not found or access denied');
    }
  }

  // Break Management operations
  async createBreakManagement(data: any): Promise<any> {
    console.log("Creating break management with data:", data);
    const result = await db.execute(sql`
      INSERT INTO break_management (name, type, start_time, end_time, duration, organization_id)
      VALUES (${data.name}, ${data.type}, ${data.startTime}, ${data.endTime}, ${data.duration}, ${data.organizationId})
      RETURNING *
    `);
    return result.rows[0];
  }

  async getBreakManagement(organizationId: number): Promise<any[]> {
    // Direct SQL query to get break management for the organization
    const result = await db.execute(sql`
      SELECT id, name, type, start_time as "startTime", end_time as "endTime", duration, organization_id as "organizationId"
      FROM break_management 
      WHERE organization_id = ${organizationId} 
      ORDER BY id DESC
    `);
    return result.rows as any[];
  }

  async updateBreakManagement(id: number, organizationId: number, data: any): Promise<any> {
    console.log("Updating break management with ID:", id, "Org ID:", organizationId, "Data:", data);
    const result = await db.execute(sql`
      UPDATE break_management 
      SET name = ${data.name}, type = ${data.type}, start_time = ${data.startTime}, 
          end_time = ${data.endTime}, duration = ${data.duration}
      WHERE id = ${id} AND organization_id = ${organizationId}
      RETURNING *
    `);
    
    if (result.rows.length === 0) {
      throw new Error('Break management record not found or access denied');
    }
    return result.rows[0];
  }

  async deleteBreakManagement(id: number, organizationId: number): Promise<void> {
    const result = await db.execute(sql`
      DELETE FROM break_management 
      WHERE id = ${id} AND organization_id = ${organizationId}
      RETURNING *
    `);
    
    if (result.rows.length === 0) {
      throw new Error('Break management record not found or access denied');
    }
  }

  // Attendance cut-off operations
  async saveAttendanceCutoff(data: InsertAttendanceCutoff): Promise<AttendanceCutoff> {
    const [cutoff] = await db
      .insert(attendanceCutoff)
      .values(data)
      .returning();
    return cutoff;
  }

  async getAttendanceCutoff(organizationId: number): Promise<AttendanceCutoff[]> {
    return await db
      .select()
      .from(attendanceCutoff)
      .where(eq(attendanceCutoff.organizationId, organizationId))
      .orderBy(attendanceCutoff.year, attendanceCutoff.month);
  }

  async updateAttendanceCutoff(organizationId: number, cutoffData: InsertAttendanceCutoff[]): Promise<AttendanceCutoff[]> {
    // Delete existing data for this organization
    await db.delete(attendanceCutoff).where(eq(attendanceCutoff.organizationId, organizationId));
    
    // Insert new data
    const results: AttendanceCutoff[] = [];
    for (const data of cutoffData) {
      const [cutoff] = await db
        .insert(attendanceCutoff)
        .values(data)
        .returning();
      results.push(cutoff);
    }
    return results;
  }

  // Placeholder methods for missing interface requirements
  async createWorkingMethod(data: any): Promise<any> {
    throw new Error("Not implemented");
  }

  async getWorkingMethods(organizationId: number): Promise<any[]> {
    return [];
  }

  async updateWorkingMethod(id: number, data: any): Promise<any> {
    throw new Error("Not implemented");
  }

  async deleteWorkingMethod(id: number): Promise<void> {
    throw new Error("Not implemented");
  }

  // Recording mode operations
  async createRecordingMode(data: InsertRecordingMode): Promise<RecordingMode> {
    // Handle custom typed fields explicitly
    const insertData = {
      ...data,
      subType: data.subType || []
    };
    
    const [recordingMode] = await db
      .insert(recordingModes)
      .values(insertData as any)
      .returning();
    return recordingMode;
  }

  async getRecordingModes(organizationId: number): Promise<RecordingMode[]> {
    return await db
      .select()
      .from(recordingModes)
      .where(eq(recordingModes.organizationId, organizationId));
  }

  async updateRecordingMode(id: number, organizationId: number, data: Partial<InsertRecordingMode>): Promise<RecordingMode> {
    // Filter out fields that might cause type issues
    const updateData: any = {};
    Object.keys(data).forEach(key => {
      if (data[key as keyof InsertRecordingMode] !== undefined) {
        updateData[key] = data[key as keyof InsertRecordingMode];
      }
    });
    
    const [updated] = await db
      .update(recordingModes)
      .set(updateData)
      .where(and(eq(recordingModes.id, id), eq(recordingModes.organizationId, organizationId)))
      .returning();
    return updated;
  }

  async deleteRecordingMode(id: number): Promise<void> {
    await db
      .delete(recordingModes)
      .where(eq(recordingModes.id, id));
  }

  // Framework operations (using database storage)
  async createFramework(data: any): Promise<any> {
    // Create additional metadata object to store form-specific data
    const metadata = {
      businessHours: data.businessHours || '',
      breaks: data.breaks || [],
      attendanceScheduler: data.attendanceScheduler || '',
      workMethod: data.workMethod || '',
      selectedWorkingMethods: data.selectedWorkingMethods || [],
      selectedNotificationRules: data.selectedNotificationRules || [],
      recordingModes: data.recordingModes || {},
      notifications: data.notifications || { inApp: [], email: [] },
      employeeCount: data.employeeCount || 0,
      assignedEmployees: data.assignedEmployees || [],
      communicationPreferences: data.communicationPreferences || {
        dailyReport: 'none',
        notificationRules: {}
      }
    };

    // Validate that organizationId is provided - no default fallback for security
    if (!data.organizationId) {
      throw new Error('Organization ID is required for framework creation');
    }

    const frameworkData = {
      organizationId: data.organizationId,
      name: data.frameworkName || data.name,
      description: JSON.stringify(metadata), // Store additional data in description field
      effectiveDate: data.effectiveDate && data.effectiveDate.trim() ? data.effectiveDate : null,
      endDate: data.endDate && data.endDate.trim() ? data.endDate : null, 
      shiftId: data.shiftId || null,
      shiftName: data.shiftName && data.shiftName.trim() ? data.shiftName : null,
      workPattern: data.workPattern && data.workPattern.trim() ? data.workPattern : null,
      businessHoursId: data.businessHoursId || null,
      breakManagementId: data.breakManagementId || null,
      workingMethodIds: data.workingMethodIds || [],
      punctualityRules: data.punctualityRules || {},
      recordingModeIds: data.recordingModeIds || [],
      communicationChannelId: data.communicationChannelId || null,
      attendanceProcessSchedulerId: data.attendanceProcessSchedulerId || null,
      assignedEmployeeIds: data.assignedEmployeeIds || [],
      reportingManagerId: data.reportingManagerId || null,
      status: data.status || 'Draft',
      isActive: data.isActive !== undefined ? data.isActive : true
    };

    const [newFramework] = await db
      .insert(attendanceFrameworks)
      .values(frameworkData)
      .returning();

    // Return framework with additional computed fields for compatibility
    return {
      ...newFramework,
      frameworkName: newFramework.name,
      ...metadata
    };
  }

  async getFrameworks(organizationId?: number): Promise<any[]> {
    // Build query conditionally
    const frameworks = organizationId 
      ? await db.select().from(attendanceFrameworks)
          .where(eq(attendanceFrameworks.organizationId, organizationId))
          .orderBy(desc(attendanceFrameworks.createdAt))
      : await db.select().from(attendanceFrameworks)
          .orderBy(desc(attendanceFrameworks.createdAt));
    
    // Transform database format to expected format for compatibility
    return frameworks.map(framework => {
      // Parse metadata from description field
      let metadata = {
        businessHours: '',
        breaks: [],
        attendanceScheduler: '',
        workMethod: '',
        selectedWorkingMethods: [],
        selectedNotificationRules: [],
        recordingModes: {},
        notifications: { inApp: [], email: [] },
        employeeCount: 0,
        assignedEmployees: [],
        communicationPreferences: {
          dailyReport: 'none',
          notificationRules: {}
        }
      };
      
      try {
        if (framework.description && framework.description.startsWith('{')) {
          metadata = { ...metadata, ...JSON.parse(framework.description) };
        }
      } catch (e) {
        console.warn('Failed to parse framework metadata:', e);
      }

      return {
        id: framework.id,
        name: framework.name,
        frameworkName: framework.name,
        status: framework.status,
        effectiveFrom: framework.effectiveDate,
        effectiveTo: framework.endDate,
        effectiveDate: framework.effectiveDate,
        endDate: framework.endDate,
        workPattern: framework.workPattern,
        shiftType: framework.shiftName,
        shiftName: framework.shiftName,
        workSchedule: framework.businessHoursId,
        workingMethod: framework.workingMethodIds,
        recordingMode: framework.recordingModeIds,
        assignedEmployeeIds: typeof framework.assignedEmployeeIds === 'string' 
          ? JSON.parse(framework.assignedEmployeeIds) 
          : framework.assignedEmployeeIds || [],
        attributeConditions: typeof framework.attributeConditions === 'string'
          ? JSON.parse(framework.attributeConditions)
          : framework.attributeConditions || [],
        manualOverrides: typeof framework.manualOverrides === 'string'
          ? JSON.parse(framework.manualOverrides)
          : framework.manualOverrides || { added: [], removed: [] },
        assignmentMode: framework.assignmentMode || 'employee',
        reportingManager: framework.reportingManagerId,
        publishedOn: framework.createdAt,
        organizationId: framework.organizationId,
        punctualityRules: typeof framework.punctualityRules === 'string'
          ? JSON.parse(framework.punctualityRules)
          : framework.punctualityRules,
        // Include metadata fields
        ...metadata
      };
    });
  }

  async updateFramework(id: number, data: any): Promise<any> {
    // Create updated metadata object
    const metadata = {
      businessHours: data.businessHours,
      breaks: data.breaks,
      attendanceScheduler: data.attendanceScheduler,
      workMethod: data.workMethod,
      selectedWorkingMethods: data.selectedWorkingMethods || [],
      selectedNotificationRules: data.selectedNotificationRules || [],
      recordingModes: data.recordingModes,
      notifications: data.notifications,
      employeeCount: data.employeeCount,
      assignedEmployees: data.assignedEmployees,
      communicationPreferences: data.communicationPreferences || {
        dailyReport: 'none',
        notificationRules: {}
      }
    };

    const updateData: any = {};
    
    if (data.frameworkName !== undefined) updateData.name = data.frameworkName;
    if (data.effectiveDate !== undefined) updateData.effectiveDate = data.effectiveDate && data.effectiveDate.trim() ? data.effectiveDate : null;
    if (data.endDate !== undefined) updateData.endDate = data.endDate && data.endDate.trim() ? data.endDate : null;
    if (data.shiftName !== undefined) updateData.shiftName = data.shiftName && data.shiftName.trim() ? data.shiftName : null;
    if (data.workPattern !== undefined) updateData.workPattern = data.workPattern && data.workPattern.trim() ? data.workPattern : null;
    if (data.status !== undefined) updateData.status = data.status;
    if (data.assignedEmployeeIds !== undefined) updateData.assignedEmployeeIds = JSON.stringify(data.assignedEmployeeIds);
    if (data.attributeConditions !== undefined) updateData.attributeConditions = JSON.stringify(data.attributeConditions);
    if (data.selectedAttributes !== undefined && data.selectedAttributes !== null) updateData.attributeConditions = JSON.stringify(data.selectedAttributes);
    if (data.manualOverrides !== undefined) updateData.manualOverrides = JSON.stringify(data.manualOverrides);
    if (data.assignmentMode !== undefined) updateData.assignmentMode = data.assignmentMode;
    if (data.punctualityRules !== undefined) updateData.punctualityRules = JSON.stringify(data.punctualityRules);
    if (data.workingMethodIds !== undefined) updateData.workingMethodIds = JSON.stringify(data.workingMethodIds);
    if (data.recordingModeIds !== undefined) updateData.recordingModeIds = JSON.stringify(data.recordingModeIds);
    
    // Debug logging for communicationPreferences
    console.log('🔧 DEBUG updateFramework - Input communicationPreferences:', data.communicationPreferences);
    console.log('🔧 DEBUG updateFramework - Built metadata keys:', Object.keys(metadata));
    console.log('🔧 DEBUG updateFramework - Built metadata communicationPreferences:', metadata.communicationPreferences);
    
    // Update metadata in description field
    updateData.description = JSON.stringify(metadata);
    console.log('🔧 DEBUG updateFramework - Final description to save:', updateData.description);

    const [updatedFramework] = await db
      .update(attendanceFrameworks)
      .set({ ...updateData, updatedAt: new Date() })
      .where(eq(attendanceFrameworks.id, id))
      .returning();

    if (!updatedFramework) {
      throw new Error("Framework not found");
    }

    // Return framework with additional computed fields for compatibility
    return {
      ...updatedFramework,
      frameworkName: updatedFramework.name,
      ...metadata
    };
  }

  async deleteFramework(id: number): Promise<void> {
    const result = await db
      .delete(attendanceFrameworks)
      .where(eq(attendanceFrameworks.id, id));
    
    if (result.rowCount === 0) {
      throw new Error("Framework not found");
    }
  }

  // Roles operations
  async createRole(data: InsertRole): Promise<Role> {
    // Ensure applyRoleTo.mode has the correct type
    const roleData = {
      ...data,
      applyRoleTo: data.applyRoleTo ? {
        mode: data.applyRoleTo.mode as "all" | "individual" | "filters",
        includes: data.applyRoleTo.includes ? data.applyRoleTo.includes as string[] : undefined,
        filters: data.applyRoleTo.filters as any,
        excludes: data.applyRoleTo.excludes ? data.applyRoleTo.excludes as string[] : undefined
      } : undefined,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    
    const [role] = await db
      .insert(roles)
      .values(roleData)
      .returning();
    return role;
  }

  async getRoles(organizationId: number): Promise<any[]> {
    return await db
      .select()
      .from(roles)
      .where(eq(roles.organizationId, organizationId))
      .orderBy(desc(roles.createdAt));
  }

  async getRoleById(id: number, organizationId: number): Promise<Role | null> {
    const [role] = await db
      .select()
      .from(roles)
      .where(and(eq(roles.id, id), eq(roles.organizationId, organizationId)));
    return role || null;
  }

  async updateRole(id: number, organizationId: number, data: Partial<InsertRole>): Promise<Role> {
    // Ensure applyRoleTo.mode has the correct type
    const updateData = {
      ...data,
      applyRoleTo: data.applyRoleTo ? {
        mode: data.applyRoleTo.mode as "all" | "individual" | "filters",
        includes: data.applyRoleTo.includes ? data.applyRoleTo.includes as string[] : undefined,
        filters: data.applyRoleTo.filters as any,
        excludes: data.applyRoleTo.excludes ? data.applyRoleTo.excludes as string[] : undefined
      } : undefined,
      updatedAt: new Date()
    };
    
    const [role] = await db
      .update(roles)
      .set(updateData)
      .where(and(eq(roles.id, id), eq(roles.organizationId, organizationId)))
      .returning();
    
    if (!role) {
      throw new Error("Role not found or access denied");
    }
    return role;
  }

  async deleteRole(id: number, organizationId: number): Promise<void> {
    const result = await db
      .delete(roles)
      .where(and(eq(roles.id, id), eq(roles.organizationId, organizationId)));
    
    if (result.rowCount === 0) {
      throw new Error("Role not found or access denied");
    }
  }

  // History Migration operations
  async createMigrationAudit(audit: InsertMigrationAudit): Promise<MigrationAudit> {
    const [newMigrationAudit] = await db
      .insert(migrationAudit)
      .values(audit)
      .returning();
    return newMigrationAudit;
  }

  async getMigrationAudits(organizationId: number): Promise<MigrationAudit[]> {
    return await db
      .select()
      .from(migrationAudit)
      .where(eq(migrationAudit.organizationId, organizationId))
      .orderBy(desc(migrationAudit.createdAt));
  }

  async updateMigrationAuditStatus(
    migrationId: number, 
    status: string, 
    successfulRecords?: number, 
    failedRecords?: number, 
    errorReport?: string
  ): Promise<void> {
    const updateData: any = { status };
    if (successfulRecords !== undefined) updateData.successfulRecords = successfulRecords;
    if (failedRecords !== undefined) updateData.failedRecords = failedRecords;
    if (errorReport !== undefined) updateData.errorReport = errorReport;

    await db
      .update(migrationAudit)
      .set(updateData)
      .where(eq(migrationAudit.id, migrationId));
  }

  // Punch records operations
  async insertHistoryPunches(punches: InsertAttendanceHistoryPunch[]): Promise<AttendanceHistoryPunch[]> {
    if (punches.length === 0) return [];
    
    return await db
      .insert(attendanceHistoryPunches)
      .values(punches)
      .returning();
  }

  async getHistoryPunchesByMigration(migrationId: number): Promise<AttendanceHistoryPunch[]> {
    return await db
      .select()
      .from(attendanceHistoryPunches)
      .where(eq(attendanceHistoryPunches.migrationId, migrationId))
      .orderBy(attendanceHistoryPunches.date, attendanceHistoryPunches.punchTime);
  }

  // Summary records operations  
  async insertHistorySummary(summaries: InsertAttendanceHistorySummary[]): Promise<AttendanceHistorySummary[]> {
    if (summaries.length === 0) return [];
    
    // Check for existing records with same userId and date combinations
    const duplicateChecks = summaries.map(summary => ({
      userId: summary.userId,
      date: summary.date,
      organizationId: summary.organizationId
    }));
    
    const existingRecords = await db
      .select({
        userId: attendanceHistorySummary.userId,
        date: attendanceHistorySummary.date
      })
      .from(attendanceHistorySummary)
      .where(
        and(
          eq(attendanceHistorySummary.organizationId, summaries[0].organizationId),
          inArray(
            sql`(${attendanceHistorySummary.userId}, ${attendanceHistorySummary.date})`,
            duplicateChecks.map(check => sql`(${check.userId}, ${check.date})`)
          )
        )
      );
    
    if (existingRecords.length > 0) {
      const duplicateKeys = existingRecords.map(record => `${record.userId}-${record.date}`);
      throw new Error(`Duplicate records found for the following User ID and Date combinations: ${duplicateKeys.join(', ')}. Records already exist for these user-date pairs.`);
    }
    
    return await db
      .insert(attendanceHistorySummary)
      .values(summaries)
      .returning();
  }

  async getHistorySummaryByMigration(migrationId: number): Promise<AttendanceHistorySummary[]> {
    return await db
      .select()
      .from(attendanceHistorySummary)
      .where(eq(attendanceHistorySummary.migrationId, migrationId))
      .orderBy(attendanceHistorySummary.date);
  }

  // ===== ATTENDANCE DATA PIPELINE IMPLEMENTATIONS =====

  // Punch Data operations (unprocessed)
  async createPunchData(data: InsertPunchData): Promise<PunchData> {
    const [result] = await db.insert(punchData).values(data).returning();
    return result;
  }

  async getPunchDataByOrg(orgId: number, filters: { startDate?: string; endDate?: string; employeeId?: string } = {}): Promise<PunchData[]> {
    let conditions = [eq(punchData.orgId, orgId)];
    
    if (filters.startDate) {
      conditions.push(gte(punchData.punchTime, new Date(filters.startDate)));
    }
    if (filters.endDate) {
      conditions.push(lte(punchData.punchTime, new Date(filters.endDate)));
    }
    if (filters.employeeId) {
      conditions.push(eq(punchData.employeeId, filters.employeeId));
    }
    
    return await db
      .select()
      .from(punchData)
      .where(and(...conditions))
      .orderBy(desc(punchData.punchTime));
  }

  // Biometric Data operations (unprocessed)
  async createBiometricData(data: InsertBiometricData): Promise<BiometricData> {
    const [result] = await db.insert(biometricData).values(data).returning();
    return result;
  }

  async getBiometricDataByOrg(orgId: number, filters: { startDate?: string; endDate?: string; employeeId?: string; deviceId?: string } = {}): Promise<BiometricData[]> {
    let conditions = [eq(biometricData.orgId, orgId)];
    
    if (filters.startDate) {
      conditions.push(gte(biometricData.punchTime, new Date(filters.startDate)));
    }
    if (filters.endDate) {
      conditions.push(lte(biometricData.punchTime, new Date(filters.endDate)));
    }
    if (filters.employeeId) {
      conditions.push(eq(biometricData.employeeId, filters.employeeId));
    }
    if (filters.deviceId) {
      conditions.push(eq(biometricData.deviceId, filters.deviceId));
    }
    
    return await db
      .select()
      .from(biometricData)
      .where(and(...conditions))
      .orderBy(desc(biometricData.punchTime));
  }

  // Other Punch Data operations (unprocessed)
  async createOtherPunchData(data: InsertOtherPunchData): Promise<OtherPunchData> {
    const [result] = await db.insert(otherPunchData).values(data).returning();
    return result;
  }

  async getOtherPunchDataByOrg(orgId: number, filters: { startDate?: string; endDate?: string; employeeId?: string; recordingMode?: string } = {}): Promise<OtherPunchData[]> {
    let conditions = [eq(otherPunchData.orgId, orgId)];
    
    if (filters.startDate) {
      conditions.push(gte(otherPunchData.punchTime, new Date(filters.startDate)));
    }
    if (filters.endDate) {
      conditions.push(lte(otherPunchData.punchTime, new Date(filters.endDate)));
    }
    if (filters.employeeId) {
      conditions.push(eq(otherPunchData.employeeId, filters.employeeId));
    }
    if (filters.recordingMode) {
      conditions.push(eq(otherPunchData.recordingMode, filters.recordingMode));
    }
    
    return await db
      .select()
      .from(otherPunchData)
      .where(and(...conditions))
      .orderBy(desc(otherPunchData.punchTime));
  }

  // Attendance Logs operations (consolidated unprocessed) - removed duplicate implementation

  async getAttendanceLogsByOrg(orgId: number, filters: { startDate?: string; endDate?: string; employeeId?: string; isProcessed?: boolean; recordingMode?: string } = {}): Promise<AttendanceLog[]> {
    let conditions = [eq(attendanceLogs.orgId, orgId)];
    
    if (filters.startDate) {
      conditions.push(gte(attendanceLogs.date, filters.startDate));
    }
    if (filters.endDate) {
      conditions.push(lte(attendanceLogs.date, filters.endDate));
    }
    if (filters.employeeId) {
      conditions.push(eq(attendanceLogs.employeeId, filters.employeeId));
    }
    if (filters.isProcessed !== undefined) {
      conditions.push(eq(attendanceLogs.isProcessed, filters.isProcessed));
    }
    if (filters.recordingMode) {
      conditions.push(eq(attendanceLogs.recordingMode, filters.recordingMode));
    }
    
    return await db
      .select()
      .from(attendanceLogs)
      .where(and(...conditions))
      .orderBy(desc(attendanceLogs.date), desc(attendanceLogs.createdAt));
  }

  async markLogsAsProcessed(orgId: number, logIds: number[]): Promise<void> {
    if (logIds.length === 0) return;
    
    await db
      .update(attendanceLogs)
      .set({ 
        isProcessed: true,
        processedAt: new Date()
      })
      .where(and(
        eq(attendanceLogs.orgId, orgId),
        inArray(attendanceLogs.id, logIds)
      ));
  }

  async getUnprocessedLogs(orgId: number, limit: number = 1000): Promise<AttendanceLog[]> {
    return await db
      .select()
      .from(attendanceLogs)
      .where(and(
        eq(attendanceLogs.orgId, orgId),
        eq(attendanceLogs.isProcessed, false)
      ))
      .orderBy(attendanceLogs.date, attendanceLogs.id)
      .limit(limit);
  }

  // Attendance Register operations (processed)
  async createAttendanceRegister(data: InsertAttendanceRegister): Promise<AttendanceRegister> {
    const [result] = await db.insert(attendanceRegister).values(data).returning();
    return result;
  }

  async getAttendanceRegisterByOrg(orgId: number, filters: { startDate?: string; endDate?: string; employeeId?: string; status?: string } = {}): Promise<AttendanceRegister[]> {
    let conditions = [eq(attendanceRegister.orgId, orgId)];
    
    if (filters.startDate) {
      conditions.push(gte(attendanceRegister.attendanceDate, filters.startDate));
    }
    if (filters.endDate) {
      conditions.push(lte(attendanceRegister.attendanceDate, filters.endDate));
    }
    if (filters.employeeId) {
      conditions.push(eq(attendanceRegister.employeeId, filters.employeeId));
    }
    if (filters.status) {
      conditions.push(eq(attendanceRegister.status, filters.status as "present" | "absent" | "late" | "partial"));
    }
    
    return await db
      .select()
      .from(attendanceRegister)
      .where(and(...conditions))
      .orderBy(desc(attendanceRegister.attendanceDate), attendanceRegister.employeeNumber);
  }

  async updateAttendanceRegister(id: number, data: Partial<InsertAttendanceRegister>): Promise<AttendanceRegister> {
    const [result] = await db
      .update(attendanceRegister)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(attendanceRegister.id, id))
      .returning();
    return result;
  }

  async upsertAttendanceRegister(data: InsertAttendanceRegister): Promise<AttendanceRegister> {
    const [result] = await db
      .insert(attendanceRegister)
      .values(data)
      .onConflictDoUpdate({
        target: [attendanceRegister.orgId, attendanceRegister.employeeNumber, attendanceRegister.attendanceDate],
        set: {
          employeeId: data.employeeId,
          clockIn: data.clockIn,
          clockOut: data.clockOut,
          status: data.status,
          punchTimes: data.punchTimes,
          totalHours: data.totalHours,
          updatedAt: new Date()
        }
      })
      .returning();
    
    return result;
  }

  // Clock Summary operations (direct processed import)
  async createClockSummary(data: { 
    orgId: number; 
    employeeId: string; 
    employeeNumber: string; 
    attendanceDate: string; 
    clockIn: string; 
    clockOut: string; 
    recordingMode: string;
  }): Promise<AttendanceRegister> {
    const registerData: InsertAttendanceRegister = {
      orgId: data.orgId,
      employeeId: data.employeeId,
      employeeNumber: data.employeeNumber,
      attendanceDate: data.attendanceDate,
      clockIn: new Date(data.clockIn),
      clockOut: new Date(data.clockOut),
      status: 'present', // Default status for clock summary import
      punchTimes: [data.clockIn, data.clockOut], // Store as array
      totalHours: this.calculateHours(data.clockIn, data.clockOut),
      sourceLogIds: []
    };

    return await this.upsertAttendanceRegister(registerData);
  }

  // Helper method to calculate hours with overnight handling
  private calculateHours(clockIn: string, clockOut: string): string {
    try {
      const inTime = new Date(`1970-01-01T${clockIn}`);
      let outTime = new Date(`1970-01-01T${clockOut}`);
      
      // Handle overnight shifts (out time is next day)
      if (outTime <= inTime) {
        outTime = new Date(`1970-01-02T${clockOut}`);
      }
      
      const diffMs = outTime.getTime() - inTime.getTime();
      const hours = diffMs / (1000 * 60 * 60);
      return hours.toFixed(2);
    } catch (error) {
      return '0.00';
    }
  }

  // Helper to calculate total hours from punch pairs
  private calculateTotalHoursFromPairs(punchTimes: string[]): string {
    if (punchTimes.length < 2) return '0.00';
    
    let totalMinutes = 0;
    
    // Process punches in pairs (in, out, in, out, ...)
    for (let i = 0; i < punchTimes.length - 1; i += 2) {
      const inTime = punchTimes[i];
      const outTime = punchTimes[i + 1];
      
      if (inTime && outTime) {
        const hours = parseFloat(this.calculateHours(inTime, outTime));
        totalMinutes += hours * 60;
      }
    }
    
    return (totalMinutes / 60).toFixed(2);
  }

  // New comprehensive attendance processing with break logic
  async processAttendanceLogsWithBreaks(orgId: number, dateRange?: { startDate: string; endDate: string }): Promise<{ processed: number; errors: any[] }> {
    return await db.transaction(async (tx) => {
      let conditions = [
        eq(attendanceLogs.orgId, orgId),
        eq(attendanceLogs.isProcessed, false)
      ];

      if (dateRange) {
        conditions.push(
          gte(attendanceLogs.date, dateRange.startDate),
          lte(attendanceLogs.date, dateRange.endDate)
        );
      }

      // Get unprocessed logs
      const logs = await tx
        .select()
        .from(attendanceLogs)
        .where(and(...conditions))
        .orderBy(attendanceLogs.date, attendanceLogs.employeeId);

      const errors: any[] = [];
      const processedLogIds: number[] = [];
      
      // Group logs by employee and date
      const groupedLogs = new Map<string, Map<string, typeof logs>>();
      
      for (const log of logs) {
        if (!groupedLogs.has(log.employeeId)) {
          groupedLogs.set(log.employeeId, new Map());
        }
        const employeeMap = groupedLogs.get(log.employeeId)!;
        const punchDate = log.date;
        if (!employeeMap.has(punchDate)) {
          employeeMap.set(punchDate, []);
        }
        employeeMap.get(punchDate)!.push(log);
      }

      // Process each group
      for (const [employeeId, dateMap] of Array.from(groupedLogs.entries())) {
        for (const [date, dayLogs] of Array.from(dateMap.entries())) {
          try {
            // Flatten all punch times from all logs for this day
            const allPunchTimes = dayLogs.flatMap((log: any) => log.punchTimes || []);
            
            if (allPunchTimes.length === 0) {
              // No punches, mark as absent
              await this.createAttendanceRegisterRecord(tx, {
                orgId,
                employeeId,
                employeeNumber: dayLogs[0].employeeNumber,
                attendanceDate: date,
                punchTimes: [],
                totalHours: 0,
                clockIn: null,
                clockOut: null,
                status: 'absent',
                sourceLogIds: dayLogs.map((l: any) => l.id)
              });
              
              processedLogIds.push(...dayLogs.map((l: any) => l.id));
              continue;
            }
          
          // Sort punches by time
            const sortedPunches = allPunchTimes.sort((a: Date, b: Date) => 
              a.getTime() - b.getTime()
            );

            const clockIn = sortedPunches[0];
            const clockOut = sortedPunches[sortedPunches.length - 1];
            
            // Calculate breaks and total hours
            const { totalHours, breakTimes } = this.calculateHoursWithBreaks(sortedPunches);
            
            // Determine status
            let status = 'present';
            if (sortedPunches.length === 1) {
              status = 'half_day'; // Only clock in, no clock out
            } else if (totalHours < 4) {
              status = 'half_day';
            }

            // Create attendance register record
            await this.createAttendanceRegisterRecord(tx, {
              orgId,
              employeeId,
              employeeNumber: dayLogs[0].employeeNumber,
              attendanceDate: date,
              punchTimes: sortedPunches,
              totalHours: parseFloat(totalHours.toFixed(2)),
              clockIn,
              clockOut: sortedPunches.length > 1 ? clockOut : null,
              status,
              sourceLogIds: dayLogs.map((l: any) => l.id)
            });

            processedLogIds.push(...dayLogs.map((l: any) => l.id));

          } catch (error) {
            errors.push({
              employeeId,
              date,
              error: error instanceof Error ? error.message : 'Unknown error',
              logs: dayLogs.map((l: any) => ({ id: l.id, times: l.punchTimes }))
            });
          }
        }
      }

      // Mark logs as processed
      if (processedLogIds.length > 0) {
        await tx
          .update(attendanceLogs)
          .set({ 
            isProcessed: true, 
            processedAt: new Date() 
          })
          .where(inArray(attendanceLogs.id, processedLogIds));
      }

      return { processed: processedLogIds.length, errors };
    });
  }

  // Helper function to calculate hours with break logic
  private calculateHoursWithBreaks(punchTimes: Date[]): { totalHours: number; breakTimes: any[] } {
    if (punchTimes.length < 2) {
      return { totalHours: 0, breakTimes: [] };
    }

    const clockIn = punchTimes[0];
    const clockOut = punchTimes[punchTimes.length - 1];
    const totalTimeMs = clockOut.getTime() - clockIn.getTime();
    const totalTimeHours = totalTimeMs / (1000 * 60 * 60);

    let breakTimeMs = 0;
    const breakTimes: any[] = [];

    // Process breaks: 2nd punch = break start, 3rd = break end, 4th = break start, etc.
    for (let i = 1; i < punchTimes.length - 1; i += 2) {
      const breakStart = punchTimes[i];
      const breakEnd = punchTimes[i + 1];
      
      if (breakStart && breakEnd) {
        const breakDuration = breakEnd.getTime() - breakStart.getTime();
        breakTimeMs += breakDuration;
        
        breakTimes.push({
          start: breakStart,
          end: breakEnd,
          duration: breakDuration / (1000 * 60 * 60) // Convert to hours
        });
      }
    }

    const breakTimeHours = breakTimeMs / (1000 * 60 * 60);
    const workingHours = totalTimeHours - breakTimeHours;

    return { 
      totalHours: Math.max(0, workingHours), 
      breakTimes 
    };
  }

  // Helper function to create attendance register record
  private async createAttendanceRegisterRecord(tx: any, data: {
    orgId: number;
    employeeId: string;
    employeeNumber: string;
    attendanceDate: string;
    punchTimes: Date[];
    totalHours: number;
    clockIn: Date | null;
    clockOut: Date | null;
    status: string;
    sourceLogIds: number[];
  }) {
    const registerData = {
      orgId: data.orgId,
      employeeId: data.employeeId,
      employeeNumber: data.employeeNumber,
      attendanceDate: data.attendanceDate,
      punchTimes: data.punchTimes,
      totalHours: data.totalHours,
      clockIn: data.clockIn,
      clockOut: data.clockOut,
      status: data.status,
      sourceLogIds: data.sourceLogIds
    };

    // Use upsert to handle duplicate entries
    await tx
      .insert(attendanceRegister)
      .values(registerData)
      .onConflictDoUpdate({
        target: [attendanceRegister.orgId, attendanceRegister.employeeNumber, attendanceRegister.attendanceDate],
        set: {
          punchTimes: registerData.punchTimes,
          totalHours: registerData.totalHours,
          clockIn: registerData.clockIn,
          clockOut: registerData.clockOut,
          status: registerData.status,
          sourceLogIds: registerData.sourceLogIds,
          updatedAt: new Date()
        }
      });
  }

  // Legacy processing operations (keeping for backward compatibility)
  async processAttendanceLogs(orgId: number, dateRange?: { startDate: string; endDate: string }): Promise<{ processed: number; errors: any[] }> {
    return await db.transaction(async (tx) => {
      let conditions = [
        eq(attendanceLogs.orgId, orgId),
        eq(attendanceLogs.isProcessed, false)
      ];

      if (dateRange) {
        conditions.push(
          gte(attendanceLogs.date, dateRange.startDate),
          lte(attendanceLogs.date, dateRange.endDate)
        );
      }

      // Get unprocessed logs
      const logs = await tx
        .select()
        .from(attendanceLogs)
        .where(and(...conditions))
        .orderBy(attendanceLogs.date, attendanceLogs.employeeId);

      const errors: any[] = [];
      const processedLogIds: number[] = [];
      
      // Group logs by employee and date using safe composite key
      const groupedLogs = new Map<string, Map<string, typeof logs>>();
      
      for (const log of logs) {
        if (!groupedLogs.has(log.employeeId)) {
          groupedLogs.set(log.employeeId, new Map());
        }
        const employeeMap = groupedLogs.get(log.employeeId)!;
        const punchDate = log.date;
        if (!employeeMap.has(punchDate)) {
          employeeMap.set(punchDate, []);
        }
        employeeMap.get(punchDate)!.push(log);
      }

      // Process each group
      for (const [employeeId, dateMap] of Array.from(groupedLogs.entries())) {
        for (const [date, dayLogs] of Array.from(dateMap.entries())) {
          try {
          
          // Flatten all punch times from all logs for this day
          const allPunchTimes = dayLogs.flatMap((log: any) => log.punchTimes || []);
          const sortedPunches = allPunchTimes.sort((a: Date, b: Date) => 
            a.getTime() - b.getTime()
          );
          const punchTimes = sortedPunches;
          const clockInTime = punchTimes[0];
          const clockOutTime = punchTimes[punchTimes.length - 1];
          
          // Determine status based on punch pairs
          const hasEvenPunches = punchTimes.length % 2 === 0;
          const hasPunches = punchTimes.length > 0;
          let status: string;
          
          if (!hasPunches) {
            status = 'absent';
          } else if (punchTimes.length === 1) {
            status = 'partial';
          } else if (hasEvenPunches) {
            status = 'present';
          } else {
            status = 'partial'; // Odd number of punches (missing checkout)
          }

          // Create or update attendance register using transaction
          const registerData: InsertAttendanceRegister = {
            orgId,
            employeeId,
            employeeNumber: dayLogs[0].employeeNumber,
            attendanceDate: date,
            clockIn: hasPunches ? clockInTime : null,
            clockOut: punchTimes.length > 1 ? clockOutTime : null,
            status: status as "present" | "absent" | "late" | "partial",
            punchTimes,
            totalHours: hasEvenPunches && punchTimes.length >= 2 ? this.calculateTotalHoursFromPairs(punchTimes) : '0.00',
            sourceLogIds: dayLogs.map((log: any) => log.id)
          };

          // Upsert using proper conflict handling
          await tx
            .insert(attendanceRegister)
            .values(registerData)
            .onConflictDoUpdate({
              target: [attendanceRegister.orgId, attendanceRegister.employeeNumber, attendanceRegister.attendanceDate],
              set: {
                employeeId: registerData.employeeId,
                clockIn: registerData.clockIn,
                clockOut: registerData.clockOut,
                status: registerData.status,
                punchTimes: registerData.punchTimes,
                totalHours: registerData.totalHours,
                updatedAt: new Date()
              }
            });
          
          // Mark logs as processed
          processedLogIds.push(...dayLogs.map((log: any) => log.id));
          
          } catch (error) {
            errors.push({
              employeeId,
              date,
              error: error instanceof Error ? error.message : 'Unknown error',
              logs: dayLogs.map((l: any) => ({ id: l.id, times: l.punchTimes }))
            });
          }
        }
      }

      // Mark successful logs as processed within transaction
      if (processedLogIds.length > 0) {
        await tx
          .update(attendanceLogs)
          .set({ 
            isProcessed: true,
            processedAt: new Date()
          })
          .where(and(
            eq(attendanceLogs.orgId, orgId),
            inArray(attendanceLogs.id, processedLogIds)
          ));
      }

      return {
        processed: processedLogIds.length,
        errors
      };
    });
  }
  
  // Employee Attendance View operations
  async getMyLogs(organizationId: number, employeeNumber: string): Promise<any[]> {
    return await withDbRetry(async () => {
      // First, find which framework the employee is assigned to
      const frameworks = await db
        .select()
        .from(attendanceFrameworks)
        .where(and(
          eq(attendanceFrameworks.organizationId, organizationId),
          sql`${attendanceFrameworks.assignedEmployeeIds}::jsonb ? ${employeeNumber}`
        ));

      let schedulerInfo = null;
      if (frameworks.length > 0 && frameworks[0].attendanceProcessSchedulerId) {
        // Get the scheduler information for the framework
        const schedulers = await db
          .select()
          .from(attendanceProcessScheduler)
          .where(and(
            eq(attendanceProcessScheduler.id, frameworks[0].attendanceProcessSchedulerId),
            eq(attendanceProcessScheduler.isActive, true)
          ));
        
        if (schedulers.length > 0) {
          schedulerInfo = schedulers[0];
        }
      }

      // Get processed attendance records from attendance_register
      const processedLogs = await db
        .select()
        .from(attendanceRegister)
        .where(and(
          eq(attendanceRegister.orgId, organizationId),
          eq(attendanceRegister.employeeNumber, employeeNumber)
        ))
        .orderBy(desc(attendanceRegister.attendanceDate));
      
      // Get ALL unprocessed attendance logs (not just today's)
      console.log(`🔍 getMyLogs - Looking for ALL unprocessed logs for employeeNumber: ${employeeNumber}, orgId: ${organizationId}`);
      
      const unprocessedLogs = await db
        .select()
        .from(attendanceLogs)
        .where(and(
          eq(attendanceLogs.orgId, organizationId),
          eq(attendanceLogs.employeeNumber, employeeNumber),
          eq(attendanceLogs.isProcessed, false)
        ))
        .orderBy(desc(attendanceLogs.date));
      
      console.log(`🔍 getMyLogs - Found ${unprocessedLogs.length} unprocessed attendance logs`);

      // Note: manual_web_entry is only for audit/logging purposes
      // All display data comes from attendance_logs and attendance_register

      // Combine and format the data
      const allLogs = [];

      // Add processed logs (from attendance_register)
      for (const log of processedLogs) {
        allLogs.push({
          ...log,
          isProcessed: true,
          source: 'attendance_register'
        });
      }

      // Add unprocessed logs (from attendance_logs)
      for (const log of unprocessedLogs) {
        allLogs.push({
          id: log.id,
          orgId: log.orgId,
          employeeId: log.employeeId,
          employeeNumber: log.employeeNumber,
          attendanceDate: log.date,
          punchTimes: log.punchTimes,
          totalHours: null, // Not calculated yet
          clockIn: log.punchTimes.length > 0 ? log.punchTimes[0] : null,
          clockOut: log.punchTimes.length > 1 ? log.punchTimes[log.punchTimes.length - 1] : null,
          status: 'unprocessed',
          sourceLogIds: [log.id],
          isProcessed: false,
          source: 'attendance_logs',
          schedulerInfo: schedulerInfo
        });
      }

      // Note: manual_web_entry is only for audit/logging purposes
      // All display data comes from attendance_logs and attendance_register

      // Sort by date (newest first)
      allLogs.sort((a, b) => new Date(b.attendanceDate).getTime() - new Date(a.attendanceDate).getTime());
      
      return allLogs;
    });
  }
  
  // Regularization requests operations
  async getRegularizationRequests(organizationId: number, employeeNumber: string): Promise<RegularizationRequest[]> {
    return await withDbRetry(async () => {
      const requests = await db
        .select()
        .from(regularizationRequests)
        .where(and(
          eq(regularizationRequests.orgId, organizationId),
          eq(regularizationRequests.employeeNumber, employeeNumber)
        ))
        .orderBy(desc(regularizationRequests.createdAt));
      
      return requests;
    });
  }
  
  async createRegularizationRequest(data: InsertRegularizationRequest): Promise<RegularizationRequest> {
    return await withDbRetry(async () => {
      const requestData = {
        ...data,
        requestDate: data.requestDate instanceof Date ? data.requestDate.toISOString() : data.requestDate
      };
      const [request] = await db
        .insert(regularizationRequests)
        .values([requestData])
        .returning();
      
      return request;
    });
  }
  
  // Working method requests operations
  async getWorkingMethodRequests(organizationId: number, employeeNumber: string): Promise<WorkingMethodRequest[]> {
    return await withDbRetry(async () => {
      const requests = await db
        .select()
        .from(workingMethodRequests)
        .where(and(
          eq(workingMethodRequests.orgId, organizationId),
          eq(workingMethodRequests.employeeNumber, employeeNumber)
        ))
        .orderBy(desc(workingMethodRequests.createdAt));
      
      return requests;
    });
  }
  
  async createWorkingMethodRequest(data: InsertWorkingMethodRequest): Promise<WorkingMethodRequest> {
    return await withDbRetry(async () => {
      const requestData = {
        ...data,
        startDate: data.startDate instanceof Date ? data.startDate.toISOString() : data.startDate,
        endDate: data.endDate instanceof Date ? data.endDate.toISOString() : data.endDate
      };
      const [request] = await db
        .insert(workingMethodRequests)
        .values([requestData])
        .returning();
      
      return request;
    });
  }
}

export const storage = new DatabaseStorage();
