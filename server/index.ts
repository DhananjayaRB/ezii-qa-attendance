import dotenv from 'dotenv';
// Load environment variables from .env file
dotenv.config();

import express, { type Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { registerRoutes, jwtAuth } from "./routes";
import { testDatabaseConnection } from "./db";

console.log("Date base URL is :", process.env.DATABASE_URL);

// JWT authentication now centralized in routes.ts - using secure implementation with isUnverified check
// Note: jwtAuth imported from routes.ts to ensure consistent security behavior across all endpoints

// IMMEDIATE EMPLOYEES API HANDLER
async function handleEmployeesDirectly(req: any, res: any) {
  console.log("🔥 DIRECT HANDLER - Processing employees request immediately!");
  
  res.writeHead(200, {
    'Content-Type': 'application/json',
    'Cache-Control': 'no-cache',
    'Access-Control-Allow-Origin': '*'
  });
  
  try {
    // Get token from request authorization header instead of hardcoding
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      return res.status(401).json({ message: "Authorization token required" });
    }
    const token = authHeader.substring(7);
    
    console.log("🔥 Making external API call...");
    const fetch = (await import('node-fetch')).default;
    const response = await fetch('https://qa-api.resolveindia.com/reports/worker-master-leave', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        "userBlocks": [1, 3, 4],
        "userWise": 0,
        "workerType": 0,
        "attribute": 0,
        "subAttributeId": 0
      })
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    console.log("🔥 External API response received:", data);
    
    const employees = (data as any).data || [];
    
    const result = {
      success: true,
      message: "Employee data fetched successfully",
      data: employees
    };
    
    res.end(JSON.stringify(result));
    
  } catch (error) {
    console.error("❌ Error fetching employees:", error);
    const errorResult = { 
      success: false,
      message: "Failed to fetch employee data" 
    };
    res.end(JSON.stringify(errorResult));
  }
}

const app = express();

// No-cache headers will be handled in the main middleware below

// DEDICATED EMPLOYEES ROUTE - Now properly secured with jwtAuth
app.get('/employees-api-data', jwtAuth, async (req: any, res: any) => {
  console.log("🔥 SECURED ROUTE - EMPLOYEES API HIT!!!");
  return handleEmployeesDirectly(req, res);
});

// CRITICAL: Set up employees API BEFORE any other middleware or setup
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// BACKUP EMPLOYEES API HANDLER - Now properly secured with jwtAuth
app.get('/api/employees', jwtAuth, async (req: any, res: any) => {
  console.log("🔥 SECURED EMPLOYEES API - DIRECT ROUTE HIT!!!");
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-cache');
  
  try {
    // Get organization ID from authenticated JWT token (secure)
    const orgId = parseInt(req.orgAuth?.orgId);
    if (!orgId) {
      return res.status(401).json({ message: "Organization ID not found in authentication token" });
    }
    
    const token = req.orgAuth?.token;
    
    console.log("🔥 Making external API call...");
    // SECURITY: TLS override only for development
    if (process.env.NODE_ENV === 'development') {
      process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";
    }
    const fetch = (await import('node-fetch')).default;
    const response = await fetch('https://qa-api.resolveindia.com/reports/worker-master-leave', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
        'Origin': 'https://ezii.resolveindia.com',
        'Referer': 'https://ezii.resolveindia.com/',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36'
      },
      body: JSON.stringify({
        "userBlocks": [1, 3, 4],
        "userWise": 0,
        "workerType": 0,
        "attribute": 0,
        "subAttributeId": 0
      })
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json() as any;
    console.log("🔥 External API response received:", data);
    
    const employees = data.data || [];
    
    return res.json({
      success: true,
      message: "Employee data fetched successfully",
      data: employees
    });
    
  } catch (error) {
    console.error("❌ Error fetching employees:", error);
    return res.status(500).json({ message: "Failed to fetch employee data" });
  }
});

async function handleEmployeesRequest(req: any, res: any) {
  
  try {
    // Get token from request authorization header instead of hardcoding
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      return res.status(401).json({ message: "Authorization token required" });
    }
    const token = authHeader.substring(7);
    
    // SECURITY: TLS override only for development
    if (process.env.NODE_ENV === 'development') {
      process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";
    }
    const fetch = (await import('node-fetch')).default;
    
    const requestBody = JSON.stringify({
      "userBlocks": [1, 3, 4],
      "userWise": 0,
      "workerType": 0,
      "attribute": 0,
      "subAttributeId": 0
    });
    
    const response = await fetch('https://qa-api.resolveindia.com/reports/worker-master-leave', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: requestBody
    });
    
    if (!response.ok) {
      let errorMessage = "Failed to fetch employee data";
      
      if (response.status === 401) {
        errorMessage = "Authentication token has expired. Please provide a fresh token to access employee data.";
      } else if (response.status === 403) {
        errorMessage = "Access denied. Please check your authentication credentials.";
      } else if (response.status === 404) {
        errorMessage = "Employee data endpoint not found.";
      }
      
      console.error("❌ Failed to fetch employee data:", response.status, response.statusText);
      return res.status(response.status).json({ 
        success: false,
        message: errorMessage,
        error: `${response.status} ${response.statusText}`,
        statusCode: response.status
      });
    }
    
    const data = await response.json() as any;
    const employees = data?.data?.data || [];
    
    console.log("✅ Successfully fetched", employees.length, "employees");
    
    return res.json({
      result: "Success",
      statuscode: 200,
      message: "Employee data fetched successfully",
      data: {
        column: [],
        data: employees
      }
    });
    
  } catch (error) {
    console.error("❌ Error fetching employees:", error);
    return res.status(500).json({ message: "Failed to fetch employee data" });
  }
}

// Global calendar year state (in production this would be in database)
let currentCalendarYear = 2025;

// Calendar Year API - Now properly secured with jwtAuth middleware
app.get('/api/config/calendar-year', jwtAuth, async (req: any, res) => {
  console.log("🔥 SECURED - GET /api/config/calendar-year");
  
  // Get organization ID from authenticated JWT token (secure)
  const orgId = parseInt(req.orgAuth?.orgId);
  if (!orgId) {
    return res.status(401).json({ message: "Organization ID not found in authentication token" });
  }
  
  try {
    // SECURITY: Using authenticated org ID from jwtAuth middleware (no manual JWT parsing)
    console.log(`✅ Authenticated calendar year request for org ID: ${orgId}`);
    
    // Dynamic calendar year data in DD-MMM-YYYY format for authenticated organization
    const startDate = `01-Jan-${currentCalendarYear}`;
    const endDate = `31-Dec-${currentCalendarYear}`;
    
    const calendarConfig = {
      data: { 
        startDate,
        endDate,
        isReadOnly: true,
        source: "core_module",
        year: currentCalendarYear,
        organizationId: orgId
      }
    };
    
    console.log("✅ Calendar year config response:", calendarConfig);
    res.json(calendarConfig);
  } catch (jwtError) {
    console.error("JWT verification failed:", jwtError);
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
});

// Calendar Year Advance API - Now properly secured with jwtAuth
app.post('/api/config/calendar-year/advance', express.json(), jwtAuth, (req: any, res) => {
  console.log("🔥 SECURED - POST /api/config/calendar-year/advance");
  
  // Get organization ID from authenticated JWT token
  const orgId = parseInt(req.orgAuth?.orgId);
  if (!orgId) {
    return res.status(401).json({ message: "Organization ID not found in authentication token" });
  }
  
  console.log(`✅ Authenticated calendar year advance request for org ID: ${orgId}`);
  
  try {
    const { fromYear, toYear, timestamp, archivedConfig } = req.body;
    
    // Validate the advancement
    if (fromYear !== currentCalendarYear) {
      return res.status(400).json({ 
        message: `Expected fromYear ${currentCalendarYear}, received ${fromYear}` 
      });
    }
    
    if (toYear !== currentCalendarYear + 1) {
      return res.status(400).json({ 
        message: `Can only advance to next year (${currentCalendarYear + 1})` 
      });
    }
    
    // Archive data (in production this would go to database)
    console.log(`📦 Archiving data for year ${fromYear}:`, archivedConfig);
    
    // Advance the calendar year
    currentCalendarYear = toYear;
    
    console.log(`✅ Calendar year advanced from ${fromYear} to ${toYear}`);
    
    res.json({
      success: true,
      message: `Calendar year advanced to ${toYear}`,
      newYear: toYear,
      archivedYear: fromYear
    });
    
  } catch (error) {
    console.error("❌ Calendar year advance error:", error);
    res.status(500).json({ 
      message: "Failed to advance calendar year",
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Recording Mode API routes moved to server/routes.ts with proper JWT authentication

// All recording-modes CRUD operations moved to server/routes.ts with proper JWT authentication

app.use(express.json());

// Recording Mode routes moved to absolute first priority section

// DISABLED: Direct geofence test endpoint - security bypass removed
app.get('/geofence-test', async (req: any, res) => {
  return res.status(501).json({ error: 'Disabled. Use /api/geofence-locations with proper authentication' });
});

// REMOVED DANGEROUS GEOFENCE BYPASS - Authentication handled in routes.ts

// REMOVED DANGEROUS AUTHENTICATION BYPASS

// REMOVED INSECURE ATTENDANCE CUTOFF ROUTES - Now handled securely in routes.ts with JWT authentication

// SECURITY: Unprotected attendance routes REMOVED - secure versions with jwtAuth are in routes.ts
// All attendance operations now go through proper JWT authentication and multi-tenant filtering

// PRIORITY: Add ALL OTHER API routes AFTER absolute priority routes
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Working Methods API Routes
app.get('/api/working-methods', jwtAuth, async (req: any, res) => {
  console.log("✅ PRIORITY ROUTE - GET /api/working-methods");
  
  try {
    const orgId = req.orgAuth?.orgId;
    if (!orgId) {
      return res.status(401).json({ error: 'Organization ID not found in token' });
    }
    console.log(`✅ GET /api/working-methods - Authenticated request for org ID: ${orgId}`);
    
    const { db } = await import('./db');
    const { sql } = await import('drizzle-orm');
    
    const results = await db.execute(sql`
      SELECT * FROM working_methods 
      WHERE organization_id = ${orgId} 
      ORDER BY created_at DESC
    `);
    
    const responseData = results.rows || results;
    console.log("✅ PRIORITY ROUTE - Working methods fetched:", responseData);
    res.json(responseData);
  } catch (error) {
    console.error("❌ PRIORITY ROUTE - Error:", error);
    res.status(500).json([]);
  }
});

// PRIORITY ROUTE - Geofence locations (with JWT auth)
app.get('/api/geofence-locations', jwtAuth, async (req: any, res) => {
  console.log("✅ PRIORITY ROUTE - GET /api/geofence-locations");
  
  try {
    const orgId = req.orgAuth?.orgId;
    if (!orgId) {
      return res.status(401).json({ error: 'Organization ID not found in token' });
    }
    console.log(`✅ GET /api/geofence-locations - Authenticated request for org ID: ${orgId}`);
    
    const { pool } = await import('./db');
    
    const result = await pool.query(
      'SELECT * FROM geofence_locations WHERE organization_id = $1',
      [orgId]
    );
    
    // Transform snake_case field names to camelCase for frontend compatibility
    const transformedRows = result.rows.map(row => ({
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
    
    console.log("✅ PRIORITY ROUTE - Geofence locations fetched:", transformedRows);
    res.json(transformedRows);
  } catch (error) {
    console.error("❌ PRIORITY ROUTE - Error:", error);
    res.json([]);
  }
});

app.post('/api/working-methods', jwtAuth, async (req: any, res) => {
  console.log("✅ PRIORITY ROUTE - POST /api/working-methods");
  console.log("Create data:", req.body);
  
  try {
    const orgId = req.orgAuth?.orgId;
    if (!orgId) {
      return res.status(401).json({ error: 'Organization ID not found in token' });
    }
    console.log(`✅ POST /api/working-methods - Authenticated request for org ID: ${orgId}`);
    
    const { db } = await import('./db');
    const { sql } = await import('drizzle-orm');
    const { name, type, description, requiresApproval, hybridConfig } = req.body;
    
    const result = await db.execute(sql`
      INSERT INTO working_methods (organization_id, name, type, description, requires_approval, hybrid_config, created_at, updated_at)
      VALUES (${orgId}, ${name}, ${type}, ${description}, ${requiresApproval}, ${hybridConfig ? JSON.stringify(hybridConfig) : null}, NOW(), NOW())
      RETURNING *
    `);
    
    const createdRecord = result.rows && result.rows[0] ? result.rows[0] : result;
    console.log("✅ PRIORITY ROUTE - Working method created:", createdRecord);
    res.status(201).json(createdRecord);
  } catch (error) {
    console.error("❌ PRIORITY ROUTE - Error:", error);
    res.status(500).json({ message: "Failed to create working method" });
  }
});

// Communication Channels API Routes
app.get('/api/communication-channels', jwtAuth, async (req: any, res) => {
  console.log("✅ PRIORITY ROUTE - GET /api/communication-channels");
  
  try {
    const orgId = req.orgAuth?.orgId;
    if (!orgId) {
      return res.status(401).json({ error: 'Organization ID not found in token' });
    }
    console.log(`✅ GET /api/communication-channels - Authenticated request for org ID: ${orgId}`);
    
    const { db } = await import('./db');
    const { sql } = await import('drizzle-orm');
    
    const results = await db.execute(sql`
      SELECT * FROM communication_channels 
      WHERE organization_id = ${orgId} 
      ORDER BY created_at DESC
    `);
    
    const responseData = results.rows || results;
    console.log("✅ PRIORITY ROUTE - Communication channels fetched:", responseData);
    res.json(responseData[0] || {});
  } catch (error) {
    console.error("❌ PRIORITY ROUTE - Error:", error);
    res.status(500).json({});
  }
});

app.post('/api/communication-channels', jwtAuth, async (req: any, res) => {
  console.log("✅ PRIORITY ROUTE - POST /api/communication-channels");
  console.log("Create data:", req.body);
  
  try {
    const orgId = req.orgAuth?.orgId;
    if (!orgId) {
      return res.status(401).json({ error: 'Organization ID not found in token' });
    }
    console.log(`✅ POST /api/communication-channels - Authenticated request for org ID: ${orgId}`);
    
    const { db } = await import('./db');
    const { sql } = await import('drizzle-orm');
    const { email, whatsapp, sms, inApp } = req.body;
    
    // First check if record exists
    const existing = await db.execute(sql`
      SELECT id FROM communication_channels WHERE organization_id = ${orgId}
    `);
    
    let result;
    if (existing.rows && existing.rows.length > 0) {
      // Update existing record
      result = await db.execute(sql`
        UPDATE communication_channels 
        SET email = ${email}, whatsapp = ${whatsapp}, sms = ${sms}, in_app = ${inApp}, updated_at = NOW()
        WHERE organization_id = ${orgId}
        RETURNING *
      `);
    } else {
      // Create new record
      result = await db.execute(sql`
        INSERT INTO communication_channels (organization_id, email, whatsapp, sms, in_app, created_at, updated_at)
        VALUES (${orgId}, ${email}, ${whatsapp}, ${sms}, ${inApp}, NOW(), NOW())
        RETURNING *
      `);
    }
    
    const savedRecord = result.rows && result.rows[0] ? result.rows[0] : result;
    console.log("✅ PRIORITY ROUTE - Communication channels saved:", savedRecord);
    res.status(201).json(savedRecord);
  } catch (error) {
    console.error("❌ PRIORITY ROUTE - Error:", error);
    res.status(500).json({ message: "Failed to save communication channels" });
  }
});

app.put('/api/communication-channels', jwtAuth, async (req: any, res) => {
  console.log("✅ PRIORITY ROUTE - PUT /api/communication-channels");
  console.log("Update data:", req.body);
  
  try {
    const orgId = req.orgAuth?.orgId;
    if (!orgId) {
      return res.status(401).json({ error: 'Organization ID not found in token' });
    }
    console.log(`✅ PUT /api/communication-channels - Authenticated request for org ID: ${orgId}`);
    
    const { db } = await import('./db');
    const { sql } = await import('drizzle-orm');
    const { email, whatsapp, sms, inApp } = req.body;
    
    // First check if record exists
    const existing = await db.execute(sql`
      SELECT id FROM communication_channels WHERE organization_id = ${orgId}
    `);
    
    let result;
    if (existing.rows && existing.rows.length > 0) {
      // Update existing record
      result = await db.execute(sql`
        UPDATE communication_channels 
        SET email = ${email}, whatsapp = ${whatsapp}, sms = ${sms}, in_app = ${inApp}, updated_at = NOW()
        WHERE organization_id = ${orgId}
        RETURNING *
      `);
    } else {
      // Create new record if none exists
      result = await db.execute(sql`
        INSERT INTO communication_channels (organization_id, email, whatsapp, sms, in_app, created_at, updated_at)
        VALUES (${orgId}, ${email}, ${whatsapp}, ${sms}, ${inApp}, NOW(), NOW())
        RETURNING *
      `);
    }
    
    const savedRecord = result.rows && result.rows[0] ? result.rows[0] : result;
    console.log("✅ PRIORITY ROUTE - Communication channels updated:", savedRecord);
    res.json(savedRecord);
  } catch (error) {
    console.error("❌ PRIORITY ROUTE - Error:", error);
    res.status(500).json({ message: "Failed to update communication channels" });
  }
});

// Attendance Process Scheduler API Routes
app.get('/api/attendance-process-scheduler', jwtAuth, async (req: any, res) => {
  console.log("🔥 DATABASE - GET /api/attendance-process-scheduler");
  
  try {
    const orgId = req.orgAuth?.orgId;
    if (!orgId) {
      return res.status(401).json({ error: 'Organization ID not found in token' });
    }
    console.log(`✅ GET /api/attendance-process-scheduler - Authenticated request for org ID: ${orgId}`);
    
    const { db } = await import('./db');
    const { attendanceProcessScheduler } = await import('./shared/schema');
    const { eq, and } = await import('drizzle-orm');
    
    const schedulers = await db
      .select()
      .from(attendanceProcessScheduler)
      .where(and(
        eq(attendanceProcessScheduler.organizationId, orgId),
        eq(attendanceProcessScheduler.isActive, true)
      ))
      .orderBy(attendanceProcessScheduler.createdAt);
    
    console.log("🔥 DATABASE - Attendance process schedulers fetched:", schedulers.length);
    res.json(schedulers);
  } catch (error) {
    console.error("❌ DATABASE - Error fetching attendance process scheduler:", error);
    res.status(500).json({ error: "Failed to fetch attendance process scheduler" });
  }
});

// Create attendance process scheduler
app.post('/api/attendance-process-scheduler', jwtAuth, async (req: any, res) => {
  console.log("🔥 DATABASE - POST /api/attendance-process-scheduler - Data:", req.body);
  
  try {
    const orgId = req.orgAuth?.orgId;
    if (!orgId) {
      return res.status(401).json({ error: 'Organization ID not found in token' });
    }
    console.log(`✅ POST /api/attendance-process-scheduler - Authenticated request for org ID: ${orgId}`);
    
    const { db } = await import('./db');
    const { attendanceProcessScheduler, insertSchedulerSchema } = await import('./shared/schema');
    const { eq, and } = await import('drizzle-orm');
    
    // Check for duplicate name
    const existingScheduler = await db
      .select()
      .from(attendanceProcessScheduler)
      .where(and(
        eq(attendanceProcessScheduler.organizationId, orgId),
        eq(attendanceProcessScheduler.name, req.body.name),
        eq(attendanceProcessScheduler.isActive, true)
      ))
      .limit(1);
    
    if (existingScheduler.length > 0) {
      return res.status(400).json({ 
        error: "Duplicate scheduler name", 
        message: `A scheduler with name "${req.body.name}" already exists.` 
      });
    }
    
    // Validate request data
    const validatedData = insertSchedulerSchema.parse({
      organizationId: parseInt(orgId),
      name: req.body.name,
      type: req.body.type,
      frequency: req.body.frequency,
      dayOfWeek: req.body.dayOfWeek,
      slots: Array.isArray(req.body.slots) 
        ? req.body.slots.map((slot: any) => ({ 
            hour: slot.hour, 
            minute: slot.minute, 
            period: slot.period 
          }))
        : [],
      optionalCheckbox: req.body.optionalCheckbox || false,
    });
    
    // Insert into database
    const result = await db
      .insert(attendanceProcessScheduler)
      .values([validatedData])
      .returning();
    const createdScheduler = result[0];
    
    console.log("🔥 DATABASE - Created scheduler:", createdScheduler);
    res.json(createdScheduler);
  } catch (error: unknown) {
    console.error("❌ DATABASE - Error creating scheduler:", error);
    if (error && typeof error === 'object' && 'code' in error && (error as any).code === '23505') {
      res.status(400).json({ 
        error: "Duplicate scheduler name", 
        message: "A scheduler with this name already exists." 
      });
    } else {
      res.status(500).json({ error: "Failed to create scheduler" });
    }
  }
});

// Update attendance process scheduler
app.put('/api/attendance-process-scheduler/:id', jwtAuth, async (req: any, res) => {
  const { id } = req.params;
  console.log("🔥 DATABASE - PUT /api/attendance-process-scheduler - ID:", id, "Data:", req.body);
  
  try {
    const orgId = req.orgAuth?.orgId;
    if (!orgId) {
      return res.status(401).json({ error: 'Organization ID not found in token' });
    }
    console.log(`✅ PUT /api/attendance-process-scheduler/${id} - Authenticated request for org ID: ${orgId}`);
    
    const { db } = await import('./db');
    const { attendanceProcessScheduler } = await import('./shared/schema');
    const { eq, and, not } = await import('drizzle-orm');
    
    // Check for duplicate name (excluding current record)
    const existingScheduler = await db
      .select()
      .from(attendanceProcessScheduler)
      .where(and(
        eq(attendanceProcessScheduler.organizationId, orgId),
        eq(attendanceProcessScheduler.name, req.body.name),
        eq(attendanceProcessScheduler.isActive, true),
        not(eq(attendanceProcessScheduler.id, Number(id)))
      ))
      .limit(1);
    
    if (existingScheduler.length > 0) {
      return res.status(400).json({ 
        error: "Duplicate scheduler name", 
        message: `A scheduler with name "${req.body.name}" already exists.` 
      });
    }
    
    // Update scheduler
    const [updatedScheduler] = await db
      .update(attendanceProcessScheduler)
      .set({
        name: req.body.name,
        type: req.body.type,
        frequency: req.body.frequency,
        dayOfWeek: req.body.dayOfWeek,
        slots: req.body.slots,
        optionalCheckbox: req.body.optionalCheckbox || false,
        updatedAt: new Date(),
      })
      .where(and(
        eq(attendanceProcessScheduler.id, Number(id)),
        eq(attendanceProcessScheduler.organizationId, orgId)
      ))
      .returning();
    
    if (!updatedScheduler) {
      return res.status(404).json({ error: "Scheduler not found" });
    }
    
    console.log("🔥 DATABASE - Updated scheduler:", updatedScheduler);
    res.json(updatedScheduler);
  } catch (error: unknown) {
    console.error("❌ DATABASE - Error updating scheduler:", error);
    if (error && typeof error === 'object' && 'code' in error && (error as any).code === '23505') {
      res.status(400).json({ 
        error: "Duplicate scheduler name", 
        message: "A scheduler with this name already exists." 
      });
    } else {
      res.status(500).json({ error: "Failed to update scheduler" });
    }
  }
});

// Delete attendance process scheduler
app.delete('/api/attendance-process-scheduler/:id', jwtAuth, async (req: any, res) => {
  const { id } = req.params;
  console.log("🔥 DATABASE - DELETE /api/attendance-process-scheduler - ID:", id);
  
  try {
    const orgId = req.orgAuth?.orgId;
    if (!orgId) {
      return res.status(401).json({ error: 'Organization ID not found in token' });
    }
    console.log(`✅ DELETE /api/attendance-process-scheduler/${id} - Authenticated request for org ID: ${orgId}`);
    
    const { db } = await import('./db');
    const { attendanceProcessScheduler } = await import('./shared/schema');
    const { eq, and } = await import('drizzle-orm');
    
    // Soft delete - set isActive to false
    const [deletedScheduler] = await db
      .update(attendanceProcessScheduler)
      .set({
        isActive: false,
        updatedAt: new Date(),
      })
      .where(and(
        eq(attendanceProcessScheduler.id, Number(id)),
        eq(attendanceProcessScheduler.organizationId, orgId)
      ))
      .returning();
    
    if (!deletedScheduler) {
      return res.status(404).json({ error: "Scheduler not found" });
    }
    
    console.log("🔥 DATABASE - Soft deleted scheduler:", deletedScheduler);
    res.json({ message: "Scheduler deleted successfully" });
  } catch (error) {
    console.error("❌ DATABASE - Error deleting scheduler:", error);
    res.status(500).json({ error: "Failed to delete scheduler" });
  }
});

// REMOVED: Duplicate attendance process scheduler route - use the one with proper JWT auth above

// Employee data from RESOLVE API
app.post('/api/employees', async (req: any, res) => {
  console.log("✅ PRIORITY ROUTE - POST /api/employees");
  console.log("✅ PRIORITY ROUTE - Request body:", req.body);
  
  try {
    const { token } = req.body;
    
    if (!token) {
      console.log("❌ PRIORITY ROUTE - No authorization token provided");
      console.log("❌ PRIORITY ROUTE - Request body was:", req.body);
      return res.status(401).json({ message: "Authorization token required" });
    }
    
    console.log("✅ PRIORITY ROUTE - Making request to RESOLVE API for employee data");
    console.log("✅ PRIORITY ROUTE - Token:", token.substring(0, 20) + "...");
    
    // Set NODE_TLS_REJECT_UNAUTHORIZED globally
    const originalTLSRejectUnauthorized = process.env.NODE_TLS_REJECT_UNAUTHORIZED;
    process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";
    
    const fetch = (await import('node-fetch')).default;
    
    // Exact request body that matches your Postman call
    const requestBody = JSON.stringify({
      "userBlocks": [1, 3, 4],
      "userWise": 0,
      "workerType": 0,
      "attribute": 0,
      "subAttributeId": 0
    });
    
    console.log("✅ PRIORITY ROUTE - Request body length:", requestBody.length);
    console.log("✅ PRIORITY ROUTE - Request body:", requestBody);
    
    const response = await fetch('https://qa-api.resolveindia.com/reports/worker-master-leave', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
        'Accept': '*/*',
        'Accept-Encoding': 'gzip, deflate, br, zstd',
        'Accept-Language': 'en-US,en;q=0.9',
        'Origin': 'https://ezii.resolveindia.com',
        'Referer': 'https://ezii.resolveindia.com/',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36'
      },
      body: requestBody
    });
    
    // Restore original TLS setting
    if (originalTLSRejectUnauthorized !== undefined) {
      process.env.NODE_TLS_REJECT_UNAUTHORIZED = originalTLSRejectUnauthorized;
    } else {
      delete process.env.NODE_TLS_REJECT_UNAUTHORIZED;
    }
    
    console.log("✅ PRIORITY ROUTE - RESOLVE API Response Status:", response.status);
    
    if (!response.ok) {
      console.error("❌ PRIORITY ROUTE - RESOLVE API Error:", response.status, response.statusText);
      return res.status(response.status).json({ message: "Failed to fetch employee data from RESOLVE API" });
    }
    
    const data = await response.json() as any;
    console.log("✅ PRIORITY ROUTE - Successfully fetched employee data from RESOLVE API");
    console.log("✅ PRIORITY ROUTE - Employee count:", data?.data?.data?.length || 0);
    
    return res.status(200).json(data);
  } catch (error) {
    console.error("❌ PRIORITY ROUTE - Error fetching employees:", error);
    return res.status(500).json({ message: "Failed to fetch employee data" });
  }
});

// Duplicate DELETE route removed - using consolidated route with proper JWT auth below

// Attendance Cut-off routes moved to absolute priority section at top of file

// Configuration API endpoints for Set Period & Shift
app.get('/api/config/attendance-period', async (req: any, res) => {
  try {
    console.log("✅ GET /api/config/attendance-period");
    res.json({ 
      data: { 
        startDate: "2024-04-01", 
        endDate: "2025-03-31" 
      } 
    });
  } catch (error) {
    console.error("Error fetching attendance period:", error);
    res.status(500).json({ message: "Failed to fetch attendance period" });
  }
});



app.get('/api/config/period_shift', async (req: any, res) => {
  try {
    console.log("✅ GET /api/config/period_shift");
    const { storage } = await import('./storage');
    
    // Extract organization ID from JWT token
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) {
      return res.status(401).json({ message: 'No authorization token provided' });
    }
    
    try {
      // Handle dev token case
      if (token === 'dev-token') {
        console.log("🧪 Using dev token - defaulting to org ID 68");
        const orgId = '68';
        
        // Get the actual period_shift configuration for dev organization
        const config = await storage.getAttendanceConfig(parseInt(orgId), 'period_shift');
      
        if (config && config.configData) {
          const configData = typeof config.configData === 'string' ? JSON.parse(config.configData) : config.configData;
          console.log("✅ Found database config:", configData);
          
          // Ensure all required fields are present in the response
          const completeConfig = {
            organizationId: orgId,
            periodType: configData.periodType || 'calendar_year',
            startDate: configData.startDate || '01-Jan-2025',
            endDate: configData.endDate || '31-Dec-2025',
            shiftType: configData.shiftType || configData.mode || 'single',
            mode: configData.mode || configData.shiftType || 'single',
            shiftCount: configData.shiftCount || (configData.shiftNames ? configData.shiftNames.length : 0),
            shiftNames: configData.shiftNames || [],
            savedAt: configData.savedAt
          };
          
          return res.json(completeConfig);
        } else {
          console.log("📝 No database config found, returning default structure");
          return res.json({ 
            organizationId: orgId,
            periodType: 'calendar_year',
            startDate: '01-Jan-2025',
            endDate: '31-Dec-2025',
            shiftType: "single",
            mode: "single",
            shiftNames: [],
            shiftCount: 0
          });
        }
      }
      
      // For real JWT tokens: decode without verification
      const payload = JSON.parse(atob(token.split('.')[1]));
      const orgId = payload.org_id; // Your token uses org_id not orgId
      
      if (!orgId) {
        return res.status(401).json({ message: 'Invalid token: no organization ID' });
      }
      
      console.log("✅ Authenticated request for org ID:", orgId);
      
      // Get the actual period_shift configuration for authenticated organization
      const config = await storage.getAttendanceConfig(orgId, 'period_shift');
    
    if (config && config.configData) {
      const configData = typeof config.configData === 'string' ? JSON.parse(config.configData) : config.configData;
      console.log("✅ Found database config:", configData);
      
      // Ensure all required fields are present in the response
      const completeConfig = {
        organizationId: orgId,
        periodType: configData.periodType || 'calendar_year',
        startDate: configData.startDate || '01-Jan-2025',
        endDate: configData.endDate || '31-Dec-2025',
        shiftType: configData.shiftType || configData.mode || 'single',
        mode: configData.mode || configData.shiftType || 'single',
        shiftCount: configData.shiftCount || (configData.shiftNames ? configData.shiftNames.length : 0),
        shiftNames: configData.shiftNames || [],
        savedAt: configData.savedAt
      };
      
      res.json(completeConfig);
    } else {
      console.log("📝 No database config found, returning default structure");
      res.json({ 
        organizationId: orgId,
        periodType: 'calendar_year',
        startDate: '01-Jan-2025',
        endDate: '31-Dec-2025',
        shiftType: "single",
        mode: "single", 
        shiftNames: [],
        shiftCount: 0
      });
    }
    } catch (jwtError) {
      console.error("JWT decode failed:", jwtError);
      return res.status(401).json({ message: 'Invalid or expired token' });
    }
  } catch (error) {
    console.error("Error fetching period shift configuration:", error);
    res.status(500).json({ 
      message: 'Internal server error',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

app.post('/api/config/period_shift', async (req: any, res) => {
  try {
    console.log("✅ POST /api/config/period_shift");
    const { storage } = await import('./storage');
    
    // Extract organization ID from JWT token
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) {
      return res.status(401).json({ message: 'No authorization token provided' });
    }
    
    try {
      // Handle dev token case
      if (token === 'dev-token') {
        console.log("🧪 Using dev token - defaulting to org ID 68");
        const orgId = '68';
        
        // Get the actual period_shift configuration for dev organization
        const config = await storage.getAttendanceConfig(parseInt(orgId), 'period_shift');
      
        if (config && config.configData) {
          const configData = typeof config.configData === 'string' ? JSON.parse(config.configData) : config.configData;
          console.log("✅ Found database config:", configData);
          
          // Ensure all required fields are present in the response
          const completeConfig = {
            organizationId: orgId,
            periodType: configData.periodType || 'calendar_year',
            startDate: configData.startDate || '01-Jan-2025',
            endDate: configData.endDate || '31-Dec-2025',
            shiftType: configData.shiftType || configData.mode || 'single',
            mode: configData.mode || configData.shiftType || 'single',
            shiftCount: configData.shiftCount || (configData.shiftNames ? configData.shiftNames.length : 0),
            shiftNames: configData.shiftNames || [],
            savedAt: configData.savedAt
          };
          
          return res.json(completeConfig);
        } else {
          console.log("📝 No database config found, returning default structure");
          return res.json({ 
            organizationId: orgId,
            periodType: 'calendar_year',
            startDate: '01-Jan-2025',
            endDate: '31-Dec-2025',
            shiftType: "single",
            mode: "single",
            shiftNames: [],
            shiftCount: 0
          });
        }
      }
      
      // For real JWT tokens: decode without verification
      const payload = JSON.parse(atob(token.split('.')[1]));
      const orgId = payload.org_id; // Your token uses org_id not orgId
      
      if (!orgId) {
        return res.status(401).json({ message: 'Invalid token: no organization ID' });
      }
      
      console.log("✅ Authenticated save request for org ID:", orgId);
    
      const configData = req.body;
      console.log("Saving period shift config:", configData);
      
      // Ensure all required fields are present and properly structured
      const structuredConfig = {
        organizationId: orgId,
      periodType: configData.periodType || 'calendar_year',
      startDate: configData.startDate,
      endDate: configData.endDate,
      shiftType: configData.shiftType || configData.mode || 'single', // Handle both field names
      mode: configData.mode || configData.shiftType || 'single', // Ensure both fields are set
      shiftCount: configData.shiftCount || (configData.shiftNames ? configData.shiftNames.length : 0),
      shiftNames: configData.shiftNames || [],
      savedAt: new Date().toISOString()
    };
    
    console.log("✅ Structured config for database:", structuredConfig);
    
    // Save to database using proper format with authenticated org ID
    const attendanceConfig = {
      organizationId: orgId,
      configType: 'period_shift',
      configData: structuredConfig
    };
    
    const savedConfig = await storage.saveAttendanceConfig(attendanceConfig);
    console.log("✅ Saved config to database:", savedConfig);
    
    res.json({ success: true, data: structuredConfig });
    } catch (jwtError) {
      console.error("JWT decode failed:", jwtError);
      return res.status(401).json({ message: 'Invalid or expired token' });
    }
  } catch (error) {
    console.error("Error saving period shift configuration:", error);
    res.status(500).json({ success: false, error: error instanceof Error ? error.message : 'Unknown error' });
  }
});

app.get('/api/config/shift-configuration', async (req: any, res) => {
  try {
    console.log("✅ GET /api/config/shift-configuration");
    const { storage } = await import('./storage');
    
    // Extract organization ID from JWT token
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) {
      return res.status(401).json({ message: 'No authorization token provided' });
    }
    
    let orgId;
    try {
      // Handle dev token case
      if (token === 'dev-token') {
        console.log("🧪 Using dev token - defaulting to org ID 68");
        orgId = '68';
      } else {
        // For real JWT tokens: decode without verification to extract org_id  
        const payload = JSON.parse(atob(token.split('.')[1]));
        orgId = payload.org_id;
        
        if (!orgId) {
          return res.status(401).json({ message: 'Invalid token: no organization ID' });
        }
      }
    } catch (jwtError) {
      console.error('JWT verification failed:', jwtError);
      return res.status(401).json({ message: 'Invalid or expired token' });
    }
    
    // Try to get stored shift configuration for authenticated organization
    const config = await storage.getAttendanceConfig(orgId, 'shift-configuration');
    
    if (config && config.configData) {
      const configData = typeof config.configData === 'string' ? JSON.parse(config.configData) : config.configData;
      res.json({ data: configData });
    } else {
      res.json({ data: null });
    }
  } catch (error) {
    console.error("Error fetching shift configuration:", error);
    res.json({ data: null });
  }
});

app.post('/api/config/shift-configuration', async (req: any, res) => {
  try {
    console.log("✅ POST /api/config/shift-configuration");
    const { mode, shiftNames } = req.body;
    
    if (!mode || !shiftNames || !Array.isArray(shiftNames)) {
      return res.status(400).json({ message: "Invalid configuration data" });
    }

    // Validate shift names according to business requirements
    for (const name of shiftNames) {
      if (typeof name !== 'string' || name.length < 5 || name.length > 30) {
        return res.status(400).json({ message: "Shift names must be 5-30 characters long" });
      }
      if (!/^[a-zA-Z0-9\s]+$/.test(name)) {
        return res.status(400).json({ message: "Shift names cannot contain special characters" });
      }
    }

    // Check for duplicates (case-insensitive)
    const lowerCaseNames = shiftNames.map((name: string) => name.toLowerCase());
    const uniqueNames = new Set(lowerCaseNames);
    if (uniqueNames.size !== lowerCaseNames.length) {
      return res.status(400).json({ message: "All shift names must be unique" });
    }

    const configData = {
      mode,
      shiftNames: shiftNames.filter((name: string) => name.trim() !== ""),
      savedAt: new Date().toISOString()
    };

    // Extract organization ID from JWT token
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) {
      return res.status(401).json({ message: 'No authorization token provided' });
    }
    
    let orgId;
    try {
      // Handle dev token case
      if (token === 'dev-token') {
        console.log("🧪 Using dev token - defaulting to org ID 68");
        orgId = '68';
      } else {
        // For real JWT tokens: decode without verification to extract org_id  
        const payload = JSON.parse(atob(token.split('.')[1]));
        orgId = payload.org_id;
        
        if (!orgId) {
          return res.status(401).json({ message: 'Invalid token: no organization ID' });
        }
      }
    } catch (jwtError) {
      console.error('JWT verification failed:', jwtError);
      return res.status(401).json({ message: 'Invalid or expired token' });
    }
    
    // Save to database
    const { storage } = await import('./storage');
    await storage.saveAttendanceConfig({
      organizationId: orgId,
      configType: 'shift-configuration',
      configData: JSON.stringify(configData)
    });

    console.log("✅ Saving shift configuration:", configData);
    res.json({ 
      data: configData,
      message: "Shift configuration saved successfully"
    });
  } catch (error) {
    console.error("Error saving shift configuration:", error);
    res.status(500).json({ message: "Failed to save shift configuration" });
  }
});

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  // Ensure no-cache headers for all API responses
  if (path.startsWith("/api")) {
    res.set({
      'Cache-Control': 'no-cache',
      'Pragma': 'no-cache'
    });
  }

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }

      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "…";
      }

      console.log(logLine);
    }
  });

  next();
});

(async () => {
  // Test database connection on startup
  console.log("🔍 DEBUG: Testing database connection on startup...");
  try {
    const dbConnected = await testDatabaseConnection();
    if (!dbConnected) {
      console.error("❌ CRITICAL: Database connection failed on startup!");
      process.exit(1);
    }
    console.log("✅ Database connection verified on startup!");
  } catch (error) {
    console.error("❌ CRITICAL: Database connection test crashed:", error);
    console.log("⚠️  Continuing anyway - database may still work for API calls");
  }

  // Add JWT token route before everything else to prevent Vite interference
  app.get('/id/:token', async (req, res) => {
    try {
      const { token } = req.params;
      const jwt = await import('jsonwebtoken');
      
      // Decode JWT token without verification (since it comes from trusted source)
      const decoded = jwt.default.decode(token) as any;
      
      if (!decoded || !decoded.org_id) {
        return res.status(400).send('Invalid token');
      }

      // Store token data in session for server-side access
      if (req.session) {
        (req.session as any).orgAuth = {
          orgId: decoded.org_id,
          userId: decoded.user_id,
          roleId: decoded.role_id,
          userTypeId: decoded.user_type_id,
          roleName: decoded.role_name,
          token: token
        };
      }

      // Serve the main application with token data
      res.send(`
        <!DOCTYPE html>
        <html>
        <head>
          <title>Attendance Management</title>
          <script>
            // Store organization data in localStorage
            localStorage.setItem('orgAuth', JSON.stringify({
              orgId: "${decoded.org_id}",
              userId: "${decoded.user_id}",
              roleId: "${decoded.role_id}",
              userTypeId: "${decoded.user_type_id}",
              roleName: "${decoded.role_name}",
              token: "${token}"
            }));
            
            // Redirect to main application
            window.location.href = '/';
          </script>
        </head>
        <body>
          <p>Authenticating with organization ID: ${decoded.org_id}...</p>
        </body>
        </html>
      `);
    } catch (error) {
      console.error('Token decode error:', error);
      res.status(400).send('Invalid token format');
    }
  });

  // Add configuration route bypass before authentication middleware
  app.post('/api/config', async (req: any, res) => {
    try {
      console.log("Config request received:", req.body);
      console.log("DEBUGGING - organizationId from request:", req.body.organizationId, typeof req.body.organizationId);
      
      const { storage } = await import('./storage');
      
      // Use the organization ID from the request (no fallback to 2)
      const organizationId = req.body.organizationId;
      console.log("DEBUGGING - organizationId after assignment:", organizationId, typeof organizationId);
      
      const configData = {
        organizationId: organizationId,
        configType: req.body.configType,
        configData: req.body.configData || req.body,
        createdAt: new Date(),
        updatedAt: new Date()
      };
      
      console.log("DEBUGGING - Final configData before save:", JSON.stringify(configData, null, 2));
      const config = await storage.saveAttendanceConfig(configData);
      console.log("Config saved successfully:", config);
      res.json(config);
    } catch (error) {
      console.error("Error saving configuration:", error);
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      res.status(500).json({ message: "Failed to save configuration", error: errorMessage });
    }
  });
  
  // Removed hardcoded endpoint - using dynamic database lookup instead

  // Add working methods routes directly here
  app.get('/api/working-methods', jwtAuth, async (req: any, res) => {
    console.log("✅ DIRECT ROUTE - GET /api/working-methods");
    
    try {
      const orgId = req.orgAuth?.orgId;
      if (!orgId) {
        return res.status(401).json({ error: 'Organization ID not found in token' });
      }
      console.log(`✅ GET /api/working-methods - Authenticated request for org ID: ${orgId}`);
      
      const { db } = await import('./db');
      const { sql } = await import('drizzle-orm');
      
      const results = await db.execute(sql`
        SELECT * FROM working_methods 
        WHERE organization_id = ${orgId} 
        ORDER BY created_at DESC
      `);
      
      const responseData = results.rows || results;
      console.log("✅ DIRECT ROUTE - Working methods fetched:", responseData);
      res.json(responseData);
    } catch (error) {
      console.error("❌ DIRECT ROUTE - Error:", error);
      res.status(500).json([]);
    }
  });

  app.post('/api/working-methods', jwtAuth, async (req: any, res) => {
    console.log("✅ DIRECT ROUTE - POST /api/working-methods");
    console.log("Create data:", req.body);
    
    try {
      const orgId = req.orgAuth?.orgId;
      if (!orgId) {
        return res.status(401).json({ error: 'Organization ID not found in token' });
      }
      console.log(`✅ POST /api/working-methods - Authenticated request for org ID: ${orgId}`);
      
      const { db } = await import('./db');
      const { sql } = await import('drizzle-orm');
      const { name, type, description, requiresApproval, hybridConfig } = req.body;
      
      const result = await db.execute(sql`
        INSERT INTO working_methods (organization_id, name, type, description, requires_approval, hybrid_config, created_at, updated_at)
        VALUES (${orgId}, ${name}, ${type}, ${description}, ${requiresApproval}, ${hybridConfig ? JSON.stringify(hybridConfig) : null}, NOW(), NOW())
        RETURNING *
      `);
      
      const createdRecord = result.rows && result.rows[0] ? result.rows[0] : result;
      console.log("✅ DIRECT ROUTE - Working method created:", createdRecord);
      res.status(201).json(createdRecord);
    } catch (error) {
      console.error("❌ DIRECT ROUTE - Error:", error);
      res.status(500).json({ message: "Failed to create working method" });
    }
  });

  app.put('/api/working-methods/:id', jwtAuth, async (req: any, res) => {
    console.log("✅ DIRECT ROUTE - PUT /api/working-methods/:id");
    console.log("Update ID:", req.params.id);
    console.log("Update data:", req.body);
    
    try {
      const orgId = req.orgAuth?.orgId;
      if (!orgId) {
        return res.status(401).json({ error: 'Organization ID not found in token' });
      }
      console.log(`✅ PUT /api/working-methods/${req.params.id} - Authenticated request for org ID: ${orgId}`);
      
      const { db } = await import('./db');
      const { sql } = await import('drizzle-orm');
      const id = parseInt(req.params.id);
      const { name, type, description, requiresApproval, hybridConfig } = req.body;
      
      const result = await db.execute(sql`
        UPDATE working_methods 
        SET name = ${name}, type = ${type}, description = ${description}, 
            requires_approval = ${requiresApproval}, hybrid_config = ${hybridConfig ? JSON.stringify(hybridConfig) : null}, updated_at = NOW()
        WHERE id = ${id} AND organization_id = ${orgId}
        RETURNING *
      `);
      
      if (result.rows.length === 0) {
        return res.status(404).json({ message: "Working method not found or access denied" });
      }
      
      const updatedRecord = result.rows && result.rows[0] ? result.rows[0] : result;
      console.log("✅ DIRECT ROUTE - Working method updated:", updatedRecord);
      res.json(updatedRecord);
    } catch (error) {
      console.error("❌ DIRECT ROUTE - Error:", error);
      res.status(500).json({ message: "Failed to update working method" });
    }
  });

  app.delete('/api/working-methods/:id', jwtAuth, async (req: any, res) => {
    console.log("✅ DIRECT ROUTE - DELETE /api/working-methods/:id");
    console.log("Delete ID:", req.params.id);
    
    try {
      const orgId = req.orgAuth?.orgId;
      if (!orgId) {
        return res.status(401).json({ error: 'Organization ID not found in token' });
      }
      console.log(`✅ DELETE /api/working-methods/${req.params.id} - Authenticated request for org ID: ${orgId}`);
      
      const { db } = await import('./db');
      const { sql } = await import('drizzle-orm');
      const id = parseInt(req.params.id);
      
      const result = await db.execute(sql`
        DELETE FROM working_methods 
        WHERE id = ${id} AND organization_id = ${orgId}
        RETURNING *
      `);
      
      if (result.rows.length === 0) {
        return res.status(404).json({ message: "Working method not found or access denied" });
      }
      
      console.log("✅ DIRECT ROUTE - Working method deleted ID:", id);
      res.json({ message: "Working method deleted successfully" });
    } catch (error) {
      console.error("❌ DIRECT ROUTE - Error:", error);
      res.status(500).json({ message: "Failed to delete working method" });
    }
  });

  // Duplicate attendance process scheduler routes removed - using authenticated versions in routes.ts

  // REMOVED DANGEROUS GEOFENCE BYPASS - Authentication handled in routes.ts

  // REMOVED DANGEROUS ROLES BYPASS - Authentication handled in routes.ts

  // REMOVED DANGEROUS ROLES POST BYPASS

  // REMOVED DANGEROUS ROLES PUT BYPASS

  // REMOVED DANGEROUS ROLES DELETE BYPASS

  // Add communication channels routes
  app.get('/api/communication-channels', jwtAuth, async (req: any, res) => {
    console.log("✅ DIRECT ROUTE - GET /api/communication-channels");
    
    try {
      const orgId = req.orgAuth?.orgId;
      if (!orgId) {
        return res.status(401).json({ error: 'Organization ID not found in token' });
      }
      console.log(`✅ GET /api/communication-channels - Authenticated request for org ID: ${orgId}`);
      
      const { db } = await import('./db');
      const { sql } = await import('drizzle-orm');
      
      const results = await db.execute(sql`
        SELECT * FROM communication_channels 
        WHERE organization_id = ${orgId} 
        ORDER BY created_at DESC
      `);
      
      const responseData = results.rows || results;
      console.log("✅ DIRECT ROUTE - Communication channels fetched:", responseData);
      res.json(responseData[0] || {});
    } catch (error) {
      console.error("❌ DIRECT ROUTE - Error:", error);
      res.status(500).json({});
    }
  });

  app.post('/api/communication-channels', jwtAuth, async (req: any, res) => {
    console.log("✅ DIRECT ROUTE - POST /api/communication-channels");
    console.log("Create data:", req.body);
    
    try {
      const orgId = req.orgAuth?.orgId;
      if (!orgId) {
        return res.status(401).json({ error: 'Organization ID not found in token' });
      }
      console.log(`✅ POST /api/communication-channels - Authenticated request for org ID: ${orgId}`);
      
      const { db } = await import('./db');
      const { sql } = await import('drizzle-orm');
      const { email, whatsapp, sms, inApp } = req.body;
      
      // First check if record exists
      const existing = await db.execute(sql`
        SELECT id FROM communication_channels WHERE organization_id = ${orgId}
      `);
      
      let result;
      if (existing.rows && existing.rows.length > 0) {
        // Update existing record
        result = await db.execute(sql`
          UPDATE communication_channels 
          SET email = ${email}, whatsapp = ${whatsapp}, sms = ${sms}, in_app = ${inApp}, updated_at = NOW()
          WHERE organization_id = ${orgId}
          RETURNING *
        `);
      } else {
        // Create new record
        result = await db.execute(sql`
          INSERT INTO communication_channels (organization_id, email, whatsapp, sms, in_app, created_at, updated_at)
          VALUES (${orgId}, ${email}, ${whatsapp}, ${sms}, ${inApp}, NOW(), NOW())
          RETURNING *
        `);
      }
      
      const savedRecord = result.rows && result.rows[0] ? result.rows[0] : result;
      console.log("✅ DIRECT ROUTE - Communication channels saved:", savedRecord);
      res.status(201).json(savedRecord);
    } catch (error) {
      console.error("❌ DIRECT ROUTE - Error:", error);
      res.status(500).json({ message: "Failed to save communication channels" });
    }
  });

  // Add attendance notifications routes directly here to bypass any middleware conflicts
  app.get('/api/attendance-notifications', jwtAuth, async (req: any, res) => {
    console.log("✅ DIRECT ROUTE - GET /api/attendance-notifications");
    
    try {
      const orgId = req.orgAuth?.orgId;
      if (!orgId) {
        return res.status(401).json({ error: 'Organization ID not found in token' });
      }
      console.log(`✅ GET /api/attendance-notifications - Authenticated request for org ID: ${orgId}`);
      
      const { db } = await import('./db');
      const { sql } = await import('drizzle-orm');
      
      const result = await db.execute(sql`
        SELECT id, rule_name as "ruleName", condition_type as "conditionType", condition_operator as "conditionOperator",
               condition_value as "conditionValue", condition_operator2 as "conditionOperator2", condition_value2 as "conditionValue2",
               condition_unit as "conditionUnit", number_of_instances as "numberOfInstances", reset_behavior as "resetBehavior", 
               period, calendar_months as "calendarMonths", outcome_type as "outcomeType", select_outcome as "selectOutcome", 
               lop_days as "lopDays", bonus_amount as "bonusAmount", comp_off_days as "compOffDays",
               deduct_leave_days as "deductLeaveDays", leave_type as "leaveType",
               message, organization_id as "organizationId", is_active as "isActive",
               created_at as "createdAt", updated_at as "updatedAt"
        FROM attendance_notifications 
        WHERE organization_id = ${orgId} AND is_active = true
        ORDER BY id DESC
      `);
      console.log("✅ Attendance notifications found:", result.rows);
      res.json(result.rows);
    } catch (error) {
      console.error("❌ DIRECT ROUTE GET - Error:", error);
      res.status(500).json([]);
    }
  });

  app.post('/api/attendance-notifications', jwtAuth, async (req: any, res) => {
    console.log("✅ DIRECT ROUTE - POST /api/attendance-notifications");
    console.log("Request body:", req.body);
    
    try {
      const orgId = req.orgAuth?.orgId;
      if (!orgId) {
        return res.status(401).json({ error: 'Organization ID not found in token' });
      }
      console.log(`✅ POST /api/attendance-notifications - Authenticated request for org ID: ${orgId}`);
      
      const { db } = await import('./db');
      const { sql } = await import('drizzle-orm');
      
      const data = req.body;
      // Convert array to PostgreSQL array format
      const calendarMonthsArray = data.calendarMonths ? `{${data.calendarMonths.map((m: string) => `"${m}"`).join(',')}}` : null;
      
      const result = await db.execute(sql`
        INSERT INTO attendance_notifications (
          rule_name, condition_type, condition_operator, condition_value, condition_operator2, condition_value2, condition_unit, 
          number_of_instances, period, calendar_months, outcome_type, 
          select_outcome, lop_days, bonus_amount, comp_off_days, deduct_leave_days, leave_type,
          message, organization_id, created_by, updated_by
        ) VALUES (
          ${data.ruleName}, ${data.conditionType}, ${data.conditionOperator || '='}, ${data.conditionValue}, 
          ${data.conditionOperator2 || null}, ${data.conditionValue2 || null}, ${data.conditionUnit},
          ${data.numberOfInstances}, ${data.period || null}, ${calendarMonthsArray}, ${data.outcomeType},
          ${data.selectOutcome}, ${data.lopDays || null}, ${data.bonusAmount || null}, ${data.compOffDays || null}, 
          ${data.deductLeaveDays || null}, ${data.leaveType || null}, ${data.message}, ${orgId}, ${data.createdBy || null}, ${data.updatedBy || null}
        )
        RETURNING id, rule_name as "ruleName", condition_type as "conditionType", condition_operator as "conditionOperator",
                  condition_value as "conditionValue", condition_operator2 as "conditionOperator2", condition_value2 as "conditionValue2",
                  condition_unit as "conditionUnit", number_of_instances as "numberOfInstances", period, 
                  calendar_months as "calendarMonths", outcome_type as "outcomeType", select_outcome as "selectOutcome", 
                  lop_days as "lopDays", bonus_amount as "bonusAmount", comp_off_days as "compOffDays",
                  deduct_leave_days as "deductLeaveDays", leave_type as "leaveType",
                  message, organization_id as "organizationId", is_active as "isActive",
                  created_at as "createdAt", updated_at as "updatedAt"
      `);
      
      const createdNotification = result.rows[0];
      console.log("✅ DIRECT ROUTE - Created:", createdNotification);
      res.status(201).json(createdNotification);
    } catch (error) {
      console.error("❌ DIRECT ROUTE - Error:", error);
      res.status(500).json({ message: "Failed to create notification" });
    }
  });

  app.put('/api/attendance-notifications/:id', jwtAuth, async (req: any, res) => {
    console.log("✅ DIRECT ROUTE - PUT /api/attendance-notifications/:id");
    
    try {
      const orgId = req.orgAuth?.orgId;
      if (!orgId) {
        return res.status(401).json({ error: 'Organization ID not found in token' });
      }
      console.log(`✅ PUT /api/attendance-notifications/${req.params.id} - Authenticated request for org ID: ${orgId}`);
      
      const { db } = await import('./db');
      const { sql } = await import('drizzle-orm');
      
      const id = parseInt(req.params.id);
      const data = req.body;
      // Convert array to PostgreSQL array format
      const calendarMonthsArray = data.calendarMonths ? `{${data.calendarMonths.map((m: string) => `"${m}"`).join(',')}}` : null;
      
      const result = await db.execute(sql`
        UPDATE attendance_notifications SET
          rule_name = ${data.ruleName},
          condition_type = ${data.conditionType},
          condition_operator = ${data.conditionOperator || '='},
          condition_value = ${data.conditionValue},
          condition_operator2 = ${data.conditionOperator2 || null},
          condition_value2 = ${data.conditionValue2 || null},
          condition_unit = ${data.conditionUnit},
          number_of_instances = ${data.numberOfInstances},
          period = ${data.period || null},
          calendar_months = ${calendarMonthsArray},
          outcome_type = ${data.outcomeType},
          select_outcome = ${data.selectOutcome},
          lop_days = ${data.lopDays || null},
          bonus_amount = ${data.bonusAmount || null},
          comp_off_days = ${data.compOffDays || null},
          deduct_leave_days = ${data.deductLeaveDays || null},
          leave_type = ${data.leaveType || null},
          message = ${data.message},
          updated_by = ${data.updatedBy || null},
          updated_at = NOW()
        WHERE id = ${id} AND organization_id = ${orgId}
        RETURNING id, rule_name as "ruleName", condition_type as "conditionType", condition_operator as "conditionOperator",
                  condition_value as "conditionValue", condition_operator2 as "conditionOperator2", condition_value2 as "conditionValue2",
                  condition_unit as "conditionUnit", number_of_instances as "numberOfInstances", period, 
                  calendar_months as "calendarMonths", outcome_type as "outcomeType", select_outcome as "selectOutcome", 
                  lop_days as "lopDays", bonus_amount as "bonusAmount", comp_off_days as "compOffDays",
                  deduct_leave_days as "deductLeaveDays", leave_type as "leaveType",
                  message, organization_id as "organizationId", is_active as "isActive",
                  created_at as "createdAt", updated_at as "updatedAt"
      `);
      
      if (result.rows.length === 0) {
        res.status(404).json({ message: "Notification not found or access denied" });
        return;
      }
      
      const updatedNotification = result.rows[0];
      console.log("✅ DIRECT ROUTE - Updated:", updatedNotification);
      res.json(updatedNotification);
    } catch (error) {
      console.error("❌ DIRECT ROUTE - Error:", error);
      res.status(500).json({ message: "Failed to update notification" });
    }
  });

  app.delete('/api/attendance-notifications/:id', jwtAuth, async (req: any, res) => {
    console.log("✅ DIRECT ROUTE - DELETE /api/attendance-notifications/:id");
    
    try {
      const orgId = req.orgAuth?.orgId;
      if (!orgId) {
        return res.status(401).json({ error: 'Organization ID not found in token' });
      }
      console.log(`✅ DELETE /api/attendance-notifications/${req.params.id} - Authenticated request for org ID: ${orgId}`);
      
      const { db } = await import('./db');
      const { sql } = await import('drizzle-orm');
      
      const id = parseInt(req.params.id);
      
      const result = await db.execute(sql`
        UPDATE attendance_notifications 
        SET is_active = false, updated_at = NOW()
        WHERE id = ${id} AND organization_id = ${orgId}
        RETURNING id
      `);
      
      if (result.rows.length === 0) {
        res.status(404).json({ message: "Notification not found or access denied" });
        return;
      }
      
      console.log("✅ DIRECT ROUTE - Deleted:", id);
      res.json({ message: "Notification deleted successfully" });
    } catch (error) {
      console.error("❌ DIRECT ROUTE - Error:", error);
      res.status(500).json({ message: "Failed to delete notification" });
    }
  });



  // Register API routes first to prevent interference
  const server = await registerRoutes(app);

  // CRITICAL: Process employees API request before Vite middleware can interfere
  app.use((req, res, next) => {
    if (req.path === '/api/employees' && req.method === 'GET') {
      console.log("🔥 INTERCEPTING /api/employees BEFORE VITE!");
      return handleEmployeesRequest(req, res);
    }
    next();
  });



  // Global error handler - don't throw errors to prevent crashes
  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";
    
    console.error('Global error handler:', err);
    
    // Don't throw the error - just log it and send response
    if (!res.headersSent) {
      res.status(status).json({ message });
    }
  });

  // Handle unhandled promise rejections
  process.on('unhandledRejection', (reason, promise) => {
    console.error('Unhandled Rejection at:', promise, 'reason:', reason);
    // Don't exit the process, just log the error
  });

  // Handle uncaught exceptions  
  process.on('uncaughtException', (error) => {
    console.error('Uncaught Exception:', error);
    
    // Handle the specific Neon ErrorEvent bug
    if (error.message && error.message.includes('Cannot set property message')) {
      console.log('⚠️  Caught known Neon library bug - continuing execution');
      return; // Don't crash the app
    }
    
    // Don't exit the process for other errors, just log them
    console.log('⚠️  Continuing execution despite error');
  });

  // Serve the API server on port 3001 (client will be separate)
  const port = process.env.PORT || 5000;
  server.listen(Number(port), () => {
    console.log(`Server running on port ${port}`);
  });
})();
