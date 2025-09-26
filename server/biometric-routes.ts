import { Router } from "express";
import { z } from "zod";
import jwt from "jsonwebtoken";
import { 
  biometricIntegrations, 
  biometricSyncLogs,
  biometricAlertConfigs,
  biometricSyncData,
  insertBiometricIntegrationSchema,
  insertBiometricSyncLogSchema,
  insertBiometricAlertConfigSchema,
  insertBiometricSyncDataSchema,
  type BiometricIntegration,
  type BiometricSyncLog,
  type BiometricAlertConfig,
  type BiometricSyncData
} from "./shared/biometric-schema";
import { db } from "./db";
import { eq, and, desc, gte, lte, inArray } from "drizzle-orm";


// Middleware for JWT token authentication
const jwtAuth = async (req: any, res: any, next: any) => {
  try {
    // Check authorization header for JWT token
    const authHeader = req.headers.authorization;
    if (authHeader?.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      
      // Only handle real JWT tokens - strict verification required
      try {
        // In development, allow unsigned JWT for testing (but still validate structure)
        let decoded: any;
        if (process.env.NODE_ENV === 'development') {
          // For development only - decode and validate structure
          decoded = jwt.decode(token) as any;
          if (!decoded || !decoded.org_id) {
            throw new Error('Invalid JWT structure');
          }
        } else {
          // Production: strict JWT verification with secret
          const JWT_SECRET = process.env.JWT_SECRET;
          if (!JWT_SECRET) {
            throw new Error('JWT_SECRET environment variable is required in production');
          }
          decoded = jwt.verify(token, JWT_SECRET) as any;
        }
        
        if (decoded && decoded.org_id) {
          req.orgAuth = {
            orgId: decoded.org_id,
            userId: decoded.user_id,
            roleId: decoded.role_id,
            userTypeId: decoded.user_type_id,
            roleName: decoded.role_name,
            token: token
          };
          return next();
        }
      } catch (error) {
        console.error('JWT verification failed:', (error as Error).message);
        return res.status(401).json({ message: 'Invalid or expired token' });
      }
    }

    return res.status(401).json({ message: 'Authorization token required' });
  } catch (error) {
    console.error('❌ JWT Auth middleware error:', error);
    return res.status(500).json({ message: 'Authentication error' });
  }
};

const router = Router();

// GET /api/biometric/integrations - List all biometric integrations
router.get("/integrations", jwtAuth, async (req: any, res) => {
  try {
    const orgId = parseInt(req.orgAuth?.orgId); // Convert string to integer
    if (!orgId) {
      return res.status(401).json({ error: 'Organization ID not found in token' });
    }
    console.log(`✅ GET /api/biometric/integrations - Authenticated request for org ID: ${orgId}`);
    
    const integrations = await db
      .select({
        id: biometricIntegrations.id,
        organizationId: biometricIntegrations.organizationId,
        name: biometricIntegrations.name,
        integrationType: biometricIntegrations.integrationType,
        provider: biometricIntegrations.provider,
        modelName: biometricIntegrations.modelName,
        serialNumber: biometricIntegrations.serialNumber,
        description: biometricIntegrations.description,
        // location field excluded
        status: biometricIntegrations.status,
        lastSync: biometricIntegrations.lastSync,
        totalRecords: biometricIntegrations.totalRecords,
        configuration: biometricIntegrations.configuration,
        syncSettings: biometricIntegrations.syncSettings,
        createdAt: biometricIntegrations.createdAt,
        updatedAt: biometricIntegrations.updatedAt,
        isActive: biometricIntegrations.isActive
      })
      .from(biometricIntegrations)
      .where(and(
        eq(biometricIntegrations.organizationId, orgId),
        eq(biometricIntegrations.isActive, true)
      ))
      .orderBy(desc(biometricIntegrations.createdAt));

    // Remove databasePath from configuration for each integration
    const filteredIntegrations = integrations.map(integration => ({
      ...integration,
      configuration: integration.configuration && typeof integration.configuration === 'object' 
        ? (() => {
            const { databasePath, ...configWithoutDatabasePath } = integration.configuration as any;
            return configWithoutDatabasePath;
          })()
        : integration.configuration
    }));

    console.log(`✅ Found ${filteredIntegrations.length} integrations for org ${orgId}`);
    res.json(filteredIntegrations);
  } catch (error) {
    console.error("Error fetching biometric integrations:", error);
    res.status(500).json({ error: "Failed to fetch biometric integrations" });
  }
});

// GET /api/biometric/integrations/:id - Get specific integration
router.get("/integrations/:id", jwtAuth, async (req: any, res) => {
  try {
    const id = parseInt(req.params.id);
    const orgId = req.orgAuth?.orgId;
    if (!orgId) {
      return res.status(401).json({ error: 'Organization ID not found in token' });
    }
    
    const [integration] = await db
      .select()
      .from(biometricIntegrations)
      .where(and(
        eq(biometricIntegrations.id, id),
        eq(biometricIntegrations.organizationId, orgId),
        eq(biometricIntegrations.isActive, true)
      ));

    if (!integration) {
      return res.status(404).json({ error: "Integration not found" });
    }

    res.json(integration);
  } catch (error) {
    console.error("Error fetching biometric integration:", error);
    res.status(500).json({ error: "Failed to fetch biometric integration" });
  }
});

// POST /api/biometric/integrations - Create new integration
router.post("/integrations", jwtAuth, async (req: any, res) => {
  console.log("🔥 POST /api/biometric/integrations - Route handler reached!");
  console.log("📝 Request received for biometric integration");
  console.log("🔑 Auth info: orgId =", req.orgAuth?.orgId, "userId =", req.orgAuth?.userId);
  
  try {
    const orgId = req.orgAuth?.orgId;
    if (!orgId) {
      console.log("❌ No orgId found in token");
      return res.status(401).json({ error: 'Organization ID not found in token' });
    }
    console.log(`✅ POST /api/biometric/integrations - Authenticated request for org ID: ${orgId}`);
    
    console.log("🔍 Validating payload with schema...");
    const validatedData = insertBiometricIntegrationSchema.parse(req.body);
    console.log("✅ Payload validation successful");
    
    console.log("💾 Inserting into database...");
    const [integration] = await db
      .insert(biometricIntegrations)
      .values({
        ...validatedData,
        organizationId: orgId,
        updatedAt: new Date()
      })
      .returning();

    console.log("✅ Integration created:", integration);

    // Log the creation
    console.log("📝 Creating sync log entry...");
    await db.insert(biometricSyncLogs).values({
      integrationId: integration.id,
      integrationName: integration.name,
      action: "configuration_sync",
      status: "success",
      recordsCount: 0
    });

    console.log("🎉 All done! Returning integration data");
    res.status(201).json(integration);
  } catch (error) {
    console.error("❌ Error creating biometric integration:", error);
    if (error instanceof z.ZodError) {
      console.log("🚨 Zod validation errors:", error.errors);
      return res.status(400).json({ error: "Validation error", details: error.errors });
    }
    res.status(500).json({ error: "Failed to create biometric integration" });
  }
});

// PUT /api/biometric/integrations/:id - Update integration
router.put("/integrations/:id", jwtAuth, async (req: any, res) => {
  try {
    const id = parseInt(req.params.id);
    const orgId = req.orgAuth?.orgId;
    if (!orgId) {
      return res.status(401).json({ error: 'Organization ID not found in token' });
    }
    
    console.log(`🔄 PUT /api/biometric/integrations/${id} - Update request for org ID: ${orgId}`);
    
    const validatedData = insertBiometricIntegrationSchema.partial().parse(req.body);
    
    // CRITICAL FIX: Remove isActive from update payload to prevent accidental deactivation
    // Only dedicated deactivate routes should modify isActive
    if ('isActive' in validatedData) {
      delete (validatedData as any).isActive;
      console.log(`⚠️  Stripped isActive from update payload for integration ${id}`);
    }
    
    // Also strip organizationId to prevent cross-tenant updates
    if ('organizationId' in validatedData) {
      delete (validatedData as any).organizationId;
      console.log(`⚠️  Stripped organizationId from update payload for integration ${id}`);
    }
    
    console.log(`📝 Updating integration ${id} with fields:`, Object.keys(validatedData));
    
    const [integration] = await db
      .update(biometricIntegrations)
      .set({
        ...validatedData,
        updatedAt: new Date()
      })
      .where(and(
        eq(biometricIntegrations.id, id),
        eq(biometricIntegrations.organizationId, orgId),
        eq(biometricIntegrations.isActive, true)
      ))
      .returning();

    if (!integration) {
      console.log(`❌ Integration ${id} not found or not accessible for org ${orgId}`);
      return res.status(404).json({ error: "Integration not found or not accessible" });
    }

    // Log the update
    await db.insert(biometricSyncLogs).values({
      integrationId: integration.id,
      integrationName: integration.name,
      action: "configuration_sync",
      status: "success",
      recordsCount: 0
    });

    console.log(`✅ Successfully updated integration ${integration.id} for org ${orgId}`);
    res.json(integration);
  } catch (error) {
    console.error(`❌ Biometric integration update error for ${req.params.id}:`, error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: "Validation error", details: error.errors });
    }
    res.status(500).json({ error: "Failed to update biometric integration" });
  }
});

// DELETE /api/biometric/integrations/:id - Soft delete integration
router.delete("/integrations/:id", jwtAuth, async (req: any, res) => {
  try {
    const id = parseInt(req.params.id);
    const orgId = req.orgAuth?.orgId;
    if (!orgId) {
      return res.status(401).json({ error: 'Organization ID not found in token' });
    }
    
    const [integration] = await db
      .update(biometricIntegrations)
      .set({
        isActive: false,
        updatedAt: new Date()
      })
      .where(and(
        eq(biometricIntegrations.id, id),
        eq(biometricIntegrations.organizationId, orgId),
        eq(biometricIntegrations.isActive, true)
      ))
      .returning();

    if (!integration) {
      return res.status(404).json({ error: "Integration not found" });
    }

    res.json({ message: "Integration deleted successfully" });
  } catch (error) {
    console.error("Error deleting biometric integration:", error);
    res.status(500).json({ error: "Failed to delete biometric integration" });
  }
});

// POST /api/biometric/integrations/:id/sync - Trigger manual sync
router.post("/integrations/:id/sync", jwtAuth, async (req: any, res) => {
  try {
    const id = parseInt(req.params.id);
    const orgId = req.orgAuth?.orgId;
    if (!orgId) {
      return res.status(401).json({ error: 'Organization ID not found in token' });
    }
    
    const { action } = req.body;
    
    const [integration] = await db
      .select()
      .from(biometricIntegrations)
      .where(and(
        eq(biometricIntegrations.id, id),
        eq(biometricIntegrations.organizationId, orgId),
        eq(biometricIntegrations.isActive, true)
      ));

    if (!integration) {
      return res.status(404).json({ error: "Integration not found" });
    }

    if (integration.status !== "online") {
      return res.status(400).json({ error: "Integration is not online" });
    }

    // Create sync log entry
    const [syncLog] = await db
      .insert(biometricSyncLogs)
      .values({
        integrationId: integration.id,
        integrationName: integration.name,
        action: action || "attendance_download",
        status: "pending",
        recordsCount: 0
      })
      .returning();

    // TODO: Trigger actual sync process here
    // This would typically involve:
    // 1. Connecting to the data source
    // 2. Fetching/uploading data
    // 3. Updating the sync log with results
    
    // For now, simulate async processing
    setTimeout(async () => {
      try {
        // Simulate sync success
        const recordsCount = Math.floor(Math.random() * 100) + 10;
        const syncDuration = Math.floor(Math.random() * 60) + 15;
        
        await db
          .update(biometricSyncLogs)
          .set({
            status: "success",
            recordsCount,
            syncDuration,
            retryCount: 0
          })
          .where(eq(biometricSyncLogs.id, syncLog.id));

        // Update integration last sync
        await db
          .update(biometricIntegrations)
          .set({
            lastSync: new Date(),
            totalRecords: (integration.totalRecords || 0) + recordsCount,
            updatedAt: new Date()
          })
          .where(eq(biometricIntegrations.id, id));

      } catch (error) {
        // Handle sync failure
        await db
          .update(biometricSyncLogs)
          .set({
            status: "failed",
            errorMessage: "Sync failed due to connection timeout",
            retryCount: 1
          })
          .where(eq(biometricSyncLogs.id, syncLog.id));
      }
    }, 2000);

    res.json({ 
      message: "Sync initiated", 
      syncLogId: syncLog.id,
      status: "pending"
    });
  } catch (error) {
    console.error("Error initiating sync:", error);
    res.status(500).json({ error: "Failed to initiate sync" });
  }
});

// POST /api/biometric/integrations/:id/test - Test connection/feasibility
router.post("/integrations/:id/test", jwtAuth, async (req: any, res) => {
  try {
    const id = parseInt(req.params.id);
    const orgId = req.orgAuth?.orgId;
    if (!orgId) {
      return res.status(401).json({ error: 'Organization ID not found in token' });
    }
    
    const [integration] = await db
      .select()
      .from(biometricIntegrations)
      .where(and(
        eq(biometricIntegrations.id, id),
        eq(biometricIntegrations.organizationId, orgId),
        eq(biometricIntegrations.isActive, true)
      ));

    if (!integration) {
      return res.status(404).json({ error: "Integration not found" });
    }

    // Create test log entry
    const [testLog] = await db
      .insert(biometricSyncLogs)
      .values({
        integrationId: integration.id,
        integrationName: integration.name,
        action: "feasibility_test",
        status: "pending",
        recordsCount: 0
      })
      .returning();

    // TODO: Implement actual connection testing based on integration type
    // This would test database connections, API endpoints, or device connectivity
    
    // Simulate test process
    setTimeout(async () => {
      try {
        const isSuccess = Math.random() > 0.3; // 70% success rate for demo
        const testDuration = Math.floor(Math.random() * 30) + 5;
        
        await db
          .update(biometricSyncLogs)
          .set({
            status: isSuccess ? "success" : "failed",
            syncDuration: testDuration,
            retryCount: isSuccess ? 0 : 1,
            errorMessage: isSuccess ? undefined : "Connection timeout or authentication failed"
          })
          .where(eq(biometricSyncLogs.id, testLog.id));

        // Update integration status based on test result
        await db
          .update(biometricIntegrations)
          .set({
            status: isSuccess ? "online" : "offline",
            updatedAt: new Date()
          })
          .where(eq(biometricIntegrations.id, id));

      } catch (error) {
        await db
          .update(biometricSyncLogs)
          .set({
            status: "failed",
            errorMessage: "Test failed due to system error",
            retryCount: 1
          })
          .where(eq(biometricSyncLogs.id, testLog.id));
      }
    }, 3000);

    res.json({ 
      message: "Connection test initiated", 
      testLogId: testLog.id,
      status: "pending"
    });
  } catch (error) {
    console.error("Error initiating connection test:", error);
    res.status(500).json({ error: "Failed to initiate connection test" });
  }
});

// GET /api/biometric/sync-logs - Get sync logs with filtering
router.get("/sync-logs", jwtAuth, async (req: any, res) => {
  try {
    const orgId = req.orgAuth?.orgId;
    if (!orgId) {
      return res.status(401).json({ error: 'Organization ID not found in token' });
    }
    console.log(`✅ GET /api/biometric/sync-logs - Authenticated request for org ID: ${orgId}`);
    
    const {
      integrationId,
      action,
      status,
      startDate,
      endDate,
      limit = "50",
      offset = "0"
    } = req.query;

    // First get all integration IDs for this organization
    const orgIntegrations = await db
      .select({ id: biometricIntegrations.id })
      .from(biometricIntegrations)
      .where(and(
        eq(biometricIntegrations.organizationId, orgId),
        eq(biometricIntegrations.isActive, true)
      ));

    const orgIntegrationIds = orgIntegrations.map(i => i.id);
    
    if (orgIntegrationIds.length === 0) {
      return res.json([]);
    }

    // Build conditions for filtering
    const conditions = [
      // Only show logs for integrations belonging to this organization
      inArray(biometricSyncLogs.integrationId, orgIntegrationIds)
    ];
    
    if (integrationId) {
      const requestedId = parseInt(integrationId as string);
      // Verify the requested integration belongs to this organization
      if (!orgIntegrationIds.includes(requestedId)) {
        return res.status(403).json({ error: 'Access denied to integration logs' });
      }
      conditions.push(eq(biometricSyncLogs.integrationId, requestedId));
    }
    
    if (action) {
      conditions.push(eq(biometricSyncLogs.action, action as string));
    }
    
    if (status) {
      conditions.push(eq(biometricSyncLogs.status, status as string));
    }
    
    if (startDate) {
      conditions.push(gte(biometricSyncLogs.timestamp, new Date(startDate as string)));
    }
    
    if (endDate) {
      conditions.push(lte(biometricSyncLogs.timestamp, new Date(endDate as string)));
    }

    const logs = await db
      .select()
      .from(biometricSyncLogs)
      .where(and(...conditions))
      .orderBy(desc(biometricSyncLogs.timestamp))
      .limit(parseInt(limit as string))
      .offset(parseInt(offset as string));

    res.json(logs);
  } catch (error) {
    console.error("Error fetching sync logs:", error);
    res.status(500).json({ error: "Failed to fetch sync logs" });
  }
});

// GET /api/biometric/alert-config - Get alert configuration
router.get("/alert-config", jwtAuth, async (req: any, res) => {
  try {
    const orgId = req.orgAuth?.orgId;
    if (!orgId) {
      return res.status(401).json({ error: 'Organization ID not found in token' });
    }
    console.log(`✅ GET /api/biometric/alert-config - Authenticated request for org ID: ${orgId}`);
    
    const [config] = await db
      .select()
      .from(biometricAlertConfigs)
      .where(eq(biometricAlertConfigs.organizationId, orgId));

    if (!config) {
      // Return default configuration
      const defaultConfig = {
        organizationId: orgId,
        deviceOfflineAlerts: true,
        configChangeAlerts: true,
        syncFailureAlerts: true,
        syncSuccessAlerts: false,
        emailNotifications: true,
        smsNotifications: false,
        whatsappNotifications: false,
        autoSyncEnabled: true,
        syncInterval: 60
      };
      
      return res.json(defaultConfig);
    }

    res.json(config);
  } catch (error) {
    console.error("Error fetching alert config:", error);
    res.status(500).json({ error: "Failed to fetch alert configuration" });
  }
});

// PUT /api/biometric/alert-config - Update alert configuration
router.put("/alert-config", jwtAuth, async (req: any, res) => {
  try {
    const orgId = req.orgAuth?.orgId;
    if (!orgId) {
      return res.status(401).json({ error: 'Organization ID not found in token' });
    }
    console.log(`✅ PUT /api/biometric/alert-config - Authenticated request for org ID: ${orgId}`);
    
    // Parse request body but override organizationId with authenticated orgId
    const bodyData = insertBiometricAlertConfigSchema.parse(req.body);
    const validatedData = {
      ...bodyData,
      organizationId: orgId // Always use authenticated org ID, not from request body
    };
    
    // Check if config exists
    const [existingConfig] = await db
      .select()
      .from(biometricAlertConfigs)
      .where(eq(biometricAlertConfigs.organizationId, orgId));

    let config;
    
    if (existingConfig) {
      // Update existing config
      [config] = await db
        .update(biometricAlertConfigs)
        .set({
          ...validatedData,
          updatedAt: new Date()
        })
        .where(eq(biometricAlertConfigs.organizationId, orgId))
        .returning();
    } else {
      // Create new config
      [config] = await db
        .insert(biometricAlertConfigs)
        .values(validatedData)
        .returning();
    }

    res.json(config);
  } catch (error) {
    console.error("Error updating alert config:", error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: "Validation error", details: error.errors });
    }
    res.status(500).json({ error: "Failed to update alert configuration" });
  }
});

// GET /api/biometric/dashboard-stats - Get dashboard statistics
router.get("/dashboard-stats", jwtAuth, async (req: any, res) => {
  try {
    const orgId = req.orgAuth?.orgId;
    if (!orgId) {
      return res.status(401).json({ error: 'Organization ID not found in token' });
    }
    console.log(`✅ GET /api/biometric/dashboard-stats - Authenticated request for org ID: ${orgId}`);
    
    // Get integration counts by status
    const integrations = await db
      .select()
      .from(biometricIntegrations)
      .where(and(
        eq(biometricIntegrations.organizationId, orgId),
        eq(biometricIntegrations.isActive, true)
      ));

    const statusCounts = integrations.reduce((acc, integration) => {
      acc[integration.status] = (acc[integration.status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    // Get recent sync statistics - only for this organization's integrations
    const orgIntegrationIds = integrations.map(i => i.id);
    
    let recentLogs: BiometricSyncLog[] = [];
    if (orgIntegrationIds.length > 0) {
      recentLogs = await db
        .select()
        .from(biometricSyncLogs)
        .where(and(
          gte(biometricSyncLogs.timestamp, new Date(Date.now() - 24 * 60 * 60 * 1000)), // Last 24 hours
          inArray(biometricSyncLogs.integrationId, orgIntegrationIds)
        ))
        .orderBy(desc(biometricSyncLogs.timestamp));
    }

    const syncStats = recentLogs.reduce((acc, log) => {
      if (!acc[log.status]) {
        acc[log.status] = 0;
      }
      acc[log.status]++;
      return acc;
    }, {} as Record<string, number>);

    const totalRecords = integrations.reduce((sum, integration) => sum + (integration.totalRecords || 0), 0);

    res.json({
      totalIntegrations: integrations.length,
      statusCounts,
      syncStats,
      totalRecords,
      lastSyncTime: recentLogs[0]?.timestamp || null
    });
  } catch (error) {
    console.error("Error fetching dashboard stats:", error);
    res.status(500).json({ error: "Failed to fetch dashboard statistics" });
  }
});

// POST /api/biometric/sync-data - Receive biometric device sync data (external API)
router.post("/sync-data", async (req: any, res) => {
  try {
    console.log(`🔑 POST /api/biometric/sync-data - External API request`);
    
    // Get activation_key from headers for device authentication
    const activationKey = req.headers['activation_key'];
    if (!activationKey) {
      console.log(`❌ Missing activation_key in headers`);
      return res.status(401).json({ error: 'activation_key header is required' });
    }
    
    console.log(`🔍 Looking up integration with serialNumber: ${activationKey}`);
    
    // Find integration by matching activation_key to serialNumber
    const [integration] = await db
      .select()
      .from(biometricIntegrations)
      .where(and(
        eq(biometricIntegrations.serialNumber, activationKey),
        eq(biometricIntegrations.isActive, true)
      ));

    if (!integration) {
      console.log(`❌ No integration found with serialNumber: ${activationKey}`);
      return res.status(404).json({ error: 'Integration not found for the provided activation key' });
    }

    const orgId = integration.organizationId;
    console.log(`✅ Device authenticated - Integration: ${integration.name} (ID: ${integration.id}) for org ID: ${orgId}`);
    
    // Validate request body
    const validationResult = insertBiometricSyncDataSchema.safeParse(req.body);
    if (!validationResult.success) {
      console.error("❌ Validation failed:", validationResult.error.issues);
      return res.status(400).json({ 
        error: "Invalid data", 
        details: validationResult.error.issues 
      });
    }
    
    const { deviceId, organizationId, employeeId, recordedDate, punchTimes } = validationResult.data;
    
    // Verify organization ID matches the authenticated device's organization
    if (organizationId !== orgId) {
      console.log(`❌ Organization ID mismatch - Request: ${organizationId}, Device: ${orgId}`);
      return res.status(403).json({ 
        error: 'Organization ID in request does not match device organization' 
      });
    }
    
    // Check if record already exists for the same employeeId and recordedDate
    const [existingRecord] = await db
      .select()
      .from(biometricSyncData)
      .where(and(
        eq(biometricSyncData.employeeId, employeeId),
        eq(biometricSyncData.recordedDate, recordedDate),
        eq(biometricSyncData.organizationId, orgId)
      ));

    let syncDataResult;

    if (existingRecord) {
      console.log(`🔄 Updating existing record for employee ${employeeId} on ${recordedDate}`);
      // Update existing record
      syncDataResult = await db
        .update(biometricSyncData)
        .set({
          deviceId,
          punchTimes,
          updatedAt: new Date()
        })
        .where(eq(biometricSyncData.id, existingRecord.id))
        .returning();
    } else {
      console.log(`➕ Creating new record for employee ${employeeId} on ${recordedDate}`);
      // Insert new record
      syncDataResult = await db
        .insert(biometricSyncData)
        .values({
          deviceId,
          organizationId: orgId, // Use the organization ID from the authenticated integration
          employeeId,
          recordedDate,
          punchTimes,
        })
        .returning();
    }

    const newSyncData = syncDataResult;
    
    console.log(`✅ Biometric sync data created successfully:`, {
      id: newSyncData[0].id,
      integrationName: integration.name,
      deviceId,
      employeeId,
      recordedDate,
      punchTimesCount: Array.isArray(punchTimes) ? punchTimes.length : 1,
      orgId
    });
    
    // Remove deviceId from response since it's not required
    const { deviceId: _, ...responseData } = newSyncData[0];
    
    res.status(201).json({ 
      message: "Biometric sync data received successfully",
      data: responseData
    });
  } catch (error) {
    console.error("❌ Error storing biometric sync data:", error);
    res.status(500).json({ error: "Failed to store biometric sync data" });
  }
});

// GET /api/biometric/integrations-list - External API for activation key based access
router.get("/integrations-list", async (req: any, res) => {
  try {
    console.log(`🔑 GET /api/biometric/integrations-list - External API request`);
    
    // Get activation_key from headers
    const activationKey = req.headers['activation_key'];
    if (!activationKey) {
      console.log(`❌ Missing activation_key in headers`);
      return res.status(401).json({ error: 'activation_key header is required' });
    }
    
    console.log(`🔍 Looking up integration with serialNumber: ${activationKey}`);
    
    // Find integration by matching activation_key to serialNumber
    const [integration] = await db
      .select()
      .from(biometricIntegrations)
      .where(and(
        eq(biometricIntegrations.serialNumber, activationKey),
        eq(biometricIntegrations.isActive, true)
      ));

    if (!integration) {
      console.log(`❌ No integration found with serialNumber: ${activationKey}`);
      return res.status(404).json({ error: 'Integration not found for the provided activation key' });
    }

    console.log(`✅ Found integration: ${integration.name} (ID: ${integration.id}) for serialNumber: ${activationKey}`);
    
    // Return all details of the matching record
    res.json(integration);
  } catch (error) {
    console.error("❌ Error in external integrations-list API:", error);
    res.status(500).json({ error: "Failed to fetch integration data" });
  }
});

// GET /api/biometric/attendance-records - Get attendance biometric records
router.get("/attendance-records", jwtAuth, async (req: any, res) => {
  try {
    const orgIdFromAuth = req.orgAuth?.orgId;
    const token = req.orgAuth?.token;
    if (!orgIdFromAuth) {
      return res.status(401).json({ error: 'Organization ID not found in token' });
    }
    
    // Ensure orgId is a number for Drizzle comparisons
    const orgId = typeof orgIdFromAuth === 'number' ? orgIdFromAuth : parseInt(orgIdFromAuth, 10);
    if (isNaN(orgId)) {
      return res.status(400).json({ error: 'Invalid organization ID' });
    }
    
    console.log(`✅ GET /api/biometric/attendance-records - Authenticated request for org ID: ${orgId}`);
    
    const {
      deviceId,
      employeeId,
      startDate,
      endDate
    } = req.query;

    // Build conditions for filtering
    const conditions = [
      eq(biometricSyncData.organizationId, orgId)
    ];
    
    if (deviceId) {
      conditions.push(eq(biometricSyncData.deviceId, deviceId as string));
    }
    
    if (employeeId) {
      conditions.push(eq(biometricSyncData.employeeId, employeeId as string));
    }
    
    if (startDate) {
      conditions.push(gte(biometricSyncData.recordedDate, startDate as string));
    }
    
    if (endDate) {
      conditions.push(lte(biometricSyncData.recordedDate, endDate as string));
    }

    const records = await db
      .select()
      .from(biometricSyncData)
      .where(and(...conditions))
      .orderBy(desc(biometricSyncData.recordedDate), desc(biometricSyncData.createdAt));

    console.log(`✅ Found ${records.length} attendance records for org ${orgId}`);

    // Validate employees and enrich with names from Worker Master API
    if (records.length > 0 && token) {
      try {
        console.log('🔍 [Biometric Records] Enriching records with employee data from Worker Master API');
        
        // Fetch employee data from Worker Master Leave API
        const response = await fetch('https://qa-api.resolveindia.com/reports/worker-master-leave', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            userBlocks: [],
            userWise: 0,
            workerType: 0,
            attribute: 0,
            subAttributeId: 0
          })
        });

        if (response.ok) {
          const apiData = await response.json();
          const apiEmployees = apiData?.data?.data || [];
          
          // Create a map of employee_number to employee data
          const employeeMap = new Map();
          apiEmployees.forEach((emp: any) => {
            const empNum = emp.employee_number?.toString()?.trim();
            if (empNum) {
              employeeMap.set(empNum, {
                employeeName: emp.user_name || 'Unknown',
                department: emp.type_id_1 || emp.department_name || '',
                location: emp.type_id_0 || emp.location_name || ''
              });
            }
          });

          console.log(`📊 [Biometric Records] Employee map created with ${employeeMap.size} employees`);

          // CRITICAL: Filter records to only include valid employees and enrich with names
          const validRecords = records
            .filter(record => employeeMap.has(record.employeeId))
            .map(record => ({
              ...record,
              employeeName: employeeMap.get(record.employeeId)?.employeeName || 'Unknown',
              department: employeeMap.get(record.employeeId)?.department || '',
              location: employeeMap.get(record.employeeId)?.location || ''
            }));

          const filteredCount = records.length - validRecords.length;
          if (filteredCount > 0) {
            console.log(`🚫 [Biometric Records] Filtered out ${filteredCount} records for non-existent employees`);
          }

          console.log(`✅ [Biometric Records] Returning ${validRecords.length} valid employee records`);
          return res.json(validRecords);
        } else {
          console.error('❌ [Biometric Records] Worker Master API error:', response.status);
          // If API fails, return original records without filtering but without employee names
          const recordsWithoutEnrichment = records.map(record => ({
            ...record,
            employeeName: undefined,
            department: undefined,
            location: undefined
          }));
          return res.json(recordsWithoutEnrichment);
        }
      } catch (error) {
        console.error('❌ [Biometric Records] Error enriching with employee data:', error);
        // If validation fails, return original records without filtering but without employee names
        const recordsWithoutEnrichment = records.map(record => ({
          ...record,
          employeeName: undefined,
          department: undefined,
          location: undefined
        }));
        return res.json(recordsWithoutEnrichment);
      }
    } else {
      // No records or no token - return original records without enrichment
      const recordsWithoutEnrichment = records.map(record => ({
        ...record,
        employeeName: undefined,
        department: undefined,
        location: undefined
      }));
      return res.json(recordsWithoutEnrichment);
    }
  } catch (error) {
    console.error("Error fetching attendance records:", error);
    res.status(500).json({ error: "Failed to fetch attendance records" });
  }
});

export default router;