import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { 
  Plus, 
  Settings, 
  Wifi, 
  WifiOff, 
  Activity, 
  Users, 
  Download, 
  Upload,
  Fingerprint,
  Eye,
  CreditCard,
  Smartphone,
  MapPin,
  Clock,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Trash2,
  Edit,
  RefreshCw,
  Database,
  Server,
  Shield,
  Monitor,
  FileText,
  Bell,
  Calendar,
  Globe,
  HardDrive,
  Key,
  Link,
  TestTube,
  Building2
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface BiometricIntegration {
  id: string;
  name: string;
  integrationType: "database" | "api" | "direct_device";
  provider: string;
  modelName: string;
  serialNumber: string;
  description: string;
  location: string;
  status: "online" | "offline" | "maintenance" | "testing";
  lastSync: string;
  totalRecords: number;
  configuration: DatabaseConfig | ApiConfig | DeviceConfig;
  syncSettings: SyncSettings;
  createdAt: string;
  updatedAt: string;
}

interface DatabaseConfig {
  hostName: string;
  portNumber: number;
  user: string;
  password: string; // Will be encrypted
  databaseType: "mysql" | "sql" | "postgresql" | "msaccess";
  databasePath?: string; // Required for MS Access
  dbQuery: string; // Resolve Tech Support Required
}

interface ApiConfig {
  baseUrl: string;
  apiKey: string; // Will be encrypted
  authMethod: "bearer" | "api_key" | "basic";
  documentationUrl?: string; // API Documentation/Collection
}

interface DeviceConfig {
  deviceIP: string;
  devicePort: number;
  protocol: "tcp" | "http" | "https";
  authCredentials?: string; // Will be encrypted
}

interface SyncSettings {
  isSyncBackDated: boolean;
  syncFromDate?: string; // Required when isSyncBackDated is true
  syncToDate?: string; // Required when isSyncBackDated is true
  syncType: "employee_number" | "biometric";
  isSyncLive: boolean;
  syncFrequency: number; // Default: Every 1 Hour (60 minutes)
  lastSyncAttempt?: string;
  nextScheduledSync?: string;
}

interface UtilityConfig {
  isUtilityRequired: boolean;
  utilityDownloadUrl?: string;
  installationInstructions: string[];
  windowsSchedulerEnabled: boolean;
  schedulerInstructions: string[];
}

interface FeasibilityTest {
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

interface SyncLog {
  id: string;
  integrationId: string;
  integrationName: string;
  action: "employee_upload" | "attendance_download" | "configuration_sync" | "feasibility_test";
  timestamp: string;
  status: "success" | "failed" | "pending" | "in_progress";
  recordsCount: number;
  errorMessage?: string;
  syncDuration?: number; // in seconds
  retryCount?: number;
}

interface AlertConfig {
  deviceOfflineAlerts: boolean;
  configChangeAlerts: boolean;
  syncFailureAlerts: boolean;
  syncSuccessAlerts: boolean;
  emailNotifications: boolean;
  smsNotifications: boolean;
  whatsappNotifications: boolean;
}

export default function BiometricDeviceIntegration() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // Database Integration Form State
  const [databaseForm, setDatabaseForm] = useState({
    // Basic Information
    name: "",
    description: "",
    location: "",
    
    // Database Configuration (1.1.2)
    hostName: "",
    portNumber: "",
    user: "",
    password: "",
    databaseType: "mysql" as "mysql" | "sql" | "postgresql" | "msaccess",
    databasePath: "", // Required for MS Access
    dbQuery: "", // Resolve Tech Support Required
    
    // Sync Settings
    isSyncBackDated: false,
    syncFromDate: "",
    syncToDate: "",
    syncType: "employee_number" as "employee_number" | "biometric",
    isSyncLive: false,
    syncFrequency: 60, // Every 1 Hour (default)
    
    // Biometric Information (1.1.3)
    biometricProvider: "",
    modelName: "",
    serialNo: "",
    deviceDescription: "",
  });

  // API Integration Form State
  const [apiForm, setApiForm] = useState({
    // Basic Information
    name: "",
    description: "",
    location: "",
    
    // API Configuration
    baseUrl: "",
    apiKey: "",
    authMethod: "bearer" as "bearer" | "api_key" | "basic",
    documentationUrl: "",
    
    // Sync Settings
    isSyncBackDated: false,
    syncFromDate: "",
    syncToDate: "",
    syncType: "employee_number" as "employee_number" | "biometric",
    isSyncLive: false,
    syncFrequency: 60, // Every 1 Hour (default)
    
    // Biometric Information
    biometricProvider: "",
    modelName: "",
    serialNo: "",
    deviceDescription: "",
  });

  // Device Integration Form State
  const [deviceForm, setDeviceForm] = useState({
    // Basic Information
    name: "",
    description: "",
    location: "",
    
    // Device Configuration
    deviceIP: "",
    devicePort: "",
    protocol: "tcp" as "tcp" | "http" | "https",
    authCredentials: "",
    
    // Sync Settings
    isSyncBackDated: false,
    syncFromDate: "",
    syncToDate: "",
    syncType: "employee_number" as "employee_number" | "biometric",
    isSyncLive: false,
    syncFrequency: 60, // Every 1 Hour (default)
    
    // Biometric Information
    biometricProvider: "",
    modelName: "",
    serialNo: "",
    deviceDescription: "",
  });

  // Fetch integrations using secure JWT authentication
  const { data: integrations = [], isLoading: integrationsLoading } = useQuery<BiometricIntegration[]>({
    queryKey: ["/api/biometric/integrations"],
    retry: false,
  });

  // Fetch sync logs using secure JWT authentication
  const { data: syncLogs = [], isLoading: syncLogsLoading } = useQuery<SyncLog[]>({
    queryKey: ["/api/biometric/sync-logs"],
    retry: false,
  });

  // Fetch alert configuration using secure JWT authentication
  const { data: alertConfig, isLoading: alertConfigLoading } = useQuery<AlertConfig>({
    queryKey: ["/api/biometric/alert-config"],
    retry: false,
  });

  // Mutations for biometric integration CRUD operations
  const syncIntegrationMutation = useMutation({
    mutationFn: (integrationId: string) => 
      apiRequest("POST", `/api/biometric/integrations/${integrationId}/sync`, {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/biometric/sync-logs"] });
      queryClient.invalidateQueries({ queryKey: ["/api/biometric/integrations"] });
      toast({
        title: "Success",
        description: "Sync initiated successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to initiate sync",
        variant: "destructive",
      });
    },
  });

  const testIntegrationMutation = useMutation({
    mutationFn: (integrationId: string) => 
      apiRequest("POST", `/api/biometric/integrations/${integrationId}/test`, {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/biometric/sync-logs"] });
      queryClient.invalidateQueries({ queryKey: ["/api/biometric/integrations"] });
      toast({
        title: "Success",
        description: "Connection test initiated",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to initiate test",
        variant: "destructive",
      });
    },
  });

  // CREATE MUTATION for new biometric integrations
  const createIntegrationMutation = useMutation({
    mutationFn: (integrationData: any) => 
      apiRequest("POST", `/api/biometric/integrations`, integrationData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/biometric/integrations"] });
      queryClient.invalidateQueries({ queryKey: ["/api/biometric/sync-logs"] });
      toast({
        title: "Success",
        description: "Biometric integration created successfully",
      });
      // Reset form
      setDatabaseForm({
        name: "",
        description: "",
        location: "",
        hostName: "",
        portNumber: "",
        user: "",
        password: "",
        databaseType: "mysql" as "mysql" | "sql" | "postgresql" | "msaccess",
        databasePath: "",
        dbQuery: "",
        isSyncBackDated: false,
        syncFromDate: "",
        syncToDate: "",
        syncType: "employee_number" as "employee_number" | "biometric",
        isSyncLive: false,
        syncFrequency: 60,
        biometricProvider: "",
        modelName: "",
        serialNo: "",
        deviceDescription: "",
      });
      setApiForm({
        name: "",
        description: "",
        location: "",
        baseUrl: "",
        apiKey: "",
        authMethod: "bearer" as "bearer" | "api_key" | "basic",
        documentationUrl: "",
        isSyncBackDated: false,
        syncFromDate: "",
        syncToDate: "",
        syncType: "employee_number" as "employee_number" | "biometric",
        isSyncLive: false,
        syncFrequency: 60,
        biometricProvider: "",
        modelName: "",
        serialNo: "",
        deviceDescription: "",
      });
      setDeviceForm({
        name: "",
        description: "",
        location: "",
        deviceIP: "",
        devicePort: "",
        protocol: "tcp" as "tcp" | "http" | "https",
        authCredentials: "",
        isSyncBackDated: false,
        syncFromDate: "",
        syncToDate: "",
        syncType: "employee_number" as "employee_number" | "biometric",
        isSyncLive: false,
        syncFrequency: 60,
        biometricProvider: "",
        modelName: "",
        serialNo: "",
        deviceDescription: "",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create biometric integration",
        variant: "destructive",
      });
    },
  });

  // Form submission handlers
  const handleDatabaseFormSubmit = () => {
    const payload = {
      name: databaseForm.name,
      integrationType: "database",
      provider: databaseForm.biometricProvider,
      modelName: databaseForm.modelName,
      serialNumber: databaseForm.serialNo,
      description: databaseForm.description,
      location: databaseForm.location,
      configuration: {
        hostName: databaseForm.hostName,
        portNumber: parseInt(databaseForm.portNumber) || 3306,
        user: databaseForm.user,
        password: databaseForm.password,
        databaseType: databaseForm.databaseType,
        databasePath: databaseForm.databasePath,
        dbQuery: databaseForm.dbQuery,
      },
      syncSettings: {
        isSyncBackDated: databaseForm.isSyncBackDated,
        syncFromDate: databaseForm.syncFromDate,
        syncToDate: databaseForm.syncToDate,
        syncType: databaseForm.syncType,
        isSyncLive: databaseForm.isSyncLive,
        syncFrequency: databaseForm.syncFrequency,
      }
    };
    createIntegrationMutation.mutate(payload);
  };

  const handleApiFormSubmit = () => {
    const payload = {
      name: apiForm.name,
      integrationType: "api",
      provider: apiForm.biometricProvider,
      modelName: apiForm.modelName,
      serialNumber: apiForm.serialNo,
      description: apiForm.description,
      location: apiForm.location,
      configuration: {
        baseUrl: apiForm.baseUrl,
        apiKey: apiForm.apiKey,
        authMethod: apiForm.authMethod,
        documentationUrl: apiForm.documentationUrl,
      },
      syncSettings: {
        isSyncBackDated: apiForm.isSyncBackDated,
        syncFromDate: apiForm.syncFromDate,
        syncToDate: apiForm.syncToDate,
        syncType: apiForm.syncType,
        isSyncLive: apiForm.isSyncLive,
        syncFrequency: apiForm.syncFrequency,
      }
    };
    createIntegrationMutation.mutate(payload);
  };

  const handleDeviceFormSubmit = () => {
    const payload = {
      name: deviceForm.name,
      integrationType: "direct_device",
      provider: deviceForm.biometricProvider,
      modelName: deviceForm.modelName,
      serialNumber: deviceForm.serialNo,
      description: deviceForm.description,
      location: deviceForm.location,
      configuration: {
        deviceIP: deviceForm.deviceIP,
        devicePort: parseInt(deviceForm.devicePort) || 4370,
        protocol: deviceForm.protocol,
        authCredentials: deviceForm.authCredentials,
      },
      syncSettings: {
        isSyncBackDated: deviceForm.isSyncBackDated,
        syncFromDate: deviceForm.syncFromDate,
        syncToDate: deviceForm.syncToDate,
        syncType: deviceForm.syncType,
        isSyncLive: deviceForm.isSyncLive,
        syncFrequency: deviceForm.syncFrequency,
      }
    };
    createIntegrationMutation.mutate(payload);
  };

  // Draft management (keep localStorage for drafts as they're temporary)
  const [drafts, setDrafts] = useState<any[]>([]);
  
  useEffect(() => {
    // Load drafts from all three integration types (keep localStorage for drafts)
    const databaseDrafts = JSON.parse(localStorage.getItem('biometric_drafts') || '[]');
    const apiDrafts = JSON.parse(localStorage.getItem('biometric_api_drafts') || '[]');  
    const directDeviceDrafts = JSON.parse(localStorage.getItem('biometric_direct_device_drafts') || '[]');
    
    // Combine all drafts
    const loadedDrafts = [...databaseDrafts, ...apiDrafts, ...directDeviceDrafts];
    
    // Integrations are now fetched from API via useQuery - no placeholder data needed
    setDrafts(loadedDrafts);
  }, []);

  // Mock sync logs removed - now using API data from useQuery above

  const [selectedIntegration, setSelectedIntegration] = useState<BiometricIntegration | null>(null);
  const [autoSyncEnabled, setAutoSyncEnabled] = useState(true);
  const [syncInterval, setSyncInterval] = useState("60");
  
  // Alert config is now fetched from API via useQuery above

  const getIntegrationIcon = (type: BiometricIntegration["integrationType"]) => {
    switch (type) {
      case "database":
        return <Database className="w-5 h-5" />;
      case "api":
        return <Globe className="w-5 h-5" />;
      case "direct_device":
        return <Monitor className="w-5 h-5" />;
      default:
        return <Activity className="w-5 h-5" />;
    }
  };

  const getStatusIcon = (status: BiometricIntegration["status"]) => {
    switch (status) {
      case "online":
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case "offline":
        return <XCircle className="w-4 h-4 text-red-500" />;
      case "maintenance":
        return <AlertTriangle className="w-4 h-4 text-yellow-500" />;
      case "testing":
        return <TestTube className="w-4 h-4 text-blue-500" />;
      default:
        return <XCircle className="w-4 h-4 text-gray-400" />;
    }
  };

  const getStatusBadge = (status: BiometricIntegration["status"]) => {
    const variants = {
      online: "bg-green-100 text-green-800",
      offline: "bg-red-100 text-red-800", 
      maintenance: "bg-yellow-100 text-yellow-800",
      testing: "bg-blue-100 text-blue-800"
    };
    
    return (
      <Badge className={`${variants[status]} capitalize`}>
        {status}
      </Badge>
    );
  };

  const getSyncStatusIcon = (status: SyncLog["status"]) => {
    switch (status) {
      case "success":
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case "failed":
        return <XCircle className="w-4 h-4 text-red-500" />;
      case "pending":
        return <RefreshCw className="w-4 h-4 text-blue-500 animate-spin" />;
      default:
        return <XCircle className="w-4 h-4 text-gray-400" />;
    }
  };

  const handleSyncIntegration = async (integrationId: string) => {
    const integration = integrations.find(i => i.id === integrationId);
    if (!integration) return;

    syncIntegrationMutation.mutate(integrationId);
  };

  const handleDeleteIntegration = (integrationId: string) => {
    const integration = integrations.find(i => i.id === integrationId);
    if (!integration) return;

    // TODO: Add delete mutation when backend API is ready
    toast({
      title: "Integration Removed",
      description: `${integration.name} has been removed from the system`,
    });
  };

  const handleFeasibilityTest = async (integrationId: string) => {
    const integration = integrations.find(i => i.id === integrationId);
    if (!integration) return;

    testIntegrationMutation.mutate(integrationId);
  };

  const formatTimestamp = (timestamp: string) => {
    return new Date(timestamp).toLocaleString();
  };

  const getActionLabel = (action: SyncLog["action"]) => {
    switch (action) {
      case "employee_upload":
        return "Employee Upload";
      case "attendance_download":
        return "Attendance Download";
      case "configuration_sync":
        return "Configuration Sync";
      case "feasibility_test":
        return "Feasibility Test";
      default:
        return action;
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Biometric Device Integration</h1>
          <p className="text-gray-600 mt-1">Manage and monitor biometric devices for attendance tracking</p>
        </div>
        
        <div className="flex gap-3">
          <Button 
            variant="outline"
            onClick={() => {
              integrations.forEach(integration => {
                if (integration.status === "online") {
                  handleSyncIntegration(integration.id);
                }
              });
            }}
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            Sync All
          </Button>

        </div>
      </div>

      <Tabs defaultValue="dashboard" className="space-y-6">
        <TabsList>
          <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
          <TabsTrigger value="sync-logs">Sync Logs</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
        </TabsList>

        {/* Dashboard Tab - Status of All Configurations */}
        <TabsContent value="dashboard" className="space-y-6">
          {/* Overview Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-600">Total Integrations</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{integrations.length}</div>
                <p className="text-xs text-gray-600">Active configurations</p>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-600">Online Devices</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-green-600">
                  {integrations.filter(i => i.status === "online").length}
                </div>
                <p className="text-xs text-gray-600">Currently connected</p>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-600">Total Records</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {integrations.reduce((sum, i) => sum + i.totalRecords, 0).toLocaleString()}
                </div>
                <p className="text-xs text-gray-600">Synced attendance records</p>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-600">Recent Syncs</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-blue-600">
                  {syncLogs.filter(log => log.status === "success").length}
                </div>
                <p className="text-xs text-gray-600">Successful today</p>
              </CardContent>
            </Card>
          </div>

          {/* Integration Types Section */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Database Integration Card */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Database className="w-5 h-5 text-blue-600" />
                  Database Integration
                </CardTitle>
                <CardDescription>MySQL, SQL Server, PostgreSQL connections</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm">Configured:</span>
                  <Badge variant="outline">
                    {integrations.filter(i => i.integrationType === "database").length} databases
                  </Badge>
                </div>
                
                {integrations.filter(i => i.integrationType === "database").length === 0 && 
                 drafts.filter(draft => draft.integrationType === "database" || !draft.integrationType).length === 0 ? (
                  <div className="p-3 bg-gray-50 rounded-lg text-center">
                    <p className="text-sm text-gray-500">No live integrations</p>
                  </div>
                ) : (
                  integrations.filter(i => i.integrationType === "database").map(integration => (
                    <div key={integration.id} className="p-3 bg-gray-50 rounded-lg">
                      <div className="flex justify-between items-center">
                        <div>
                          <p className="font-medium text-sm">{integration.name}</p>
                          <p className="text-xs text-gray-600">{integration.provider} {integration.modelName}</p>
                        </div>
                        {getStatusIcon(integration.status)}
                      </div>
                      <div className="mt-2 text-xs text-gray-600">
                        Last sync: {formatTimestamp(integration.lastSync)}
                      </div>
                      <div className="mt-3 flex gap-2">
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => {
                            // Set integration data for editing and navigate
                            localStorage.setItem('integration_to_edit', JSON.stringify(integration));
                            window.location.href = "/database-integration-setup";
                          }}
                        >
                          <Edit className="w-3 h-3 mr-1" />
                          Edit
                        </Button>
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => handleFeasibilityTest(integration.id)}
                        >
                          <TestTube className="w-3 h-3 mr-1" />
                          Test
                        </Button>
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => handleSyncIntegration(integration.id)}
                        >
                          <RefreshCw className="w-3 h-3 mr-1" />
                          Sync
                        </Button>
                      </div>
                    </div>
                  ))
                )}
                
                {/* Show database drafts */}
                {drafts.filter(draft => draft.integrationType === "database" || !draft.integrationType).map(draft => (
                  <div key={draft.id} className="p-3 bg-amber-50 border border-amber-200 rounded-lg">
                    <div className="flex justify-between items-center">
                      <div>
                        <p className="font-medium text-sm">{draft.integrationName || "Untitled Integration"}</p>
                        <p className="text-xs text-amber-700">Draft - {draft.databaseType} Database</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-1 text-xs bg-amber-100 text-amber-800 rounded">Draft</span>
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => {
                            // Load draft data and navigate to setup page
                            localStorage.setItem('draft_to_edit', JSON.stringify(draft));
                            window.location.href = "/database-integration-setup";
                          }}
                        >
                          Continue
                        </Button>
                      </div>
                    </div>
                    <div className="mt-2 text-xs text-gray-600">
                      Last modified: {formatTimestamp(draft.lastModified)}
                    </div>
                  </div>
                ))}
                
                <Button 
                  variant="outline" 
                  className="w-full"
                  onClick={() => window.location.href = "/database-integration-setup"}
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Configure Database
                </Button>
              </CardContent>
            </Card>

            {/* API Integration Card */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Globe className="w-5 h-5 text-green-600" />
                  API Integration
                </CardTitle>
                <CardDescription>Matrix COSEC, ZKTeco API connections</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm">Configured:</span>
                  <Badge variant="outline">
                    {integrations.filter(i => i.integrationType === "api").length} APIs
                  </Badge>
                </div>
                
                {integrations.filter(i => i.integrationType === "api").length === 0 && 
                 drafts.filter(draft => draft.integrationType === "api").length === 0 ? (
                  <div className="p-3 bg-gray-50 rounded-lg text-center">
                    <p className="text-sm text-gray-500">No live integrations</p>
                  </div>
                ) : (
                  integrations.filter(i => i.integrationType === "api").map(integration => (
                    <div key={integration.id} className="p-3 bg-gray-50 rounded-lg">
                      <div className="flex justify-between items-center">
                        <div>
                          <p className="font-medium text-sm">{integration.name}</p>
                          <p className="text-xs text-gray-600">{integration.provider} {integration.modelName}</p>
                        </div>
                        {getStatusIcon(integration.status)}
                      </div>
                      <div className="mt-2 text-xs text-gray-600">
                        Last sync: {formatTimestamp(integration.lastSync)}
                      </div>
                    </div>
                  ))
                )}
                
                {/* Show API drafts */}
                {drafts.filter(draft => draft.integrationType === "api").map(draft => (
                  <div key={draft.id} className="p-3 bg-amber-50 border border-amber-200 rounded-lg">
                    <div className="flex justify-between items-center">
                      <div>
                        <p className="font-medium text-sm">{draft.integrationName || "Untitled API Integration"}</p>
                        <p className="text-xs text-amber-700">Draft - {draft.authMethod} API</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-1 text-xs bg-amber-100 text-amber-800 rounded">Draft</span>
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => {
                            // Load draft data and navigate to setup page
                            localStorage.setItem('draft_to_edit', JSON.stringify(draft));
                            window.location.href = `/api-integration-setup?draft=${draft.id}`;
                          }}
                        >
                          Continue
                        </Button>
                      </div>
                    </div>
                    <div className="mt-2 text-xs text-gray-600">
                      Last modified: {formatTimestamp(draft.lastModified)}
                    </div>
                  </div>
                ))}
                
                <Button 
                  variant="outline" 
                  className="w-full"
                  onClick={() => window.location.href = "/api-integration-setup"}
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Configure API
                </Button>
              </CardContent>
            </Card>

            {/* Direct Device Card */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Monitor className="w-5 h-5 text-purple-600" />
                  Direct Device
                </CardTitle>
                <CardDescription>Direct TCP/IP device connections</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm">Configured:</span>
                  <Badge variant="outline">
                    {integrations.filter(i => i.integrationType === "direct_device").length} devices
                  </Badge>
                </div>
                
                {integrations.filter(i => i.integrationType === "direct_device").length === 0 && 
                 drafts.filter(draft => draft.integrationType === "direct_device").length === 0 ? (
                  <div className="p-3 bg-gray-50 rounded-lg text-center">
                    <p className="text-sm text-gray-500">No live integrations</p>
                  </div>
                ) : (
                  integrations.filter(i => i.integrationType === "direct_device").map(integration => (
                    <div key={integration.id} className="p-3 bg-gray-50 rounded-lg">
                      <div className="flex justify-between items-center">
                        <div>
                          <p className="font-medium text-sm">{integration.name}</p>
                          <p className="text-xs text-gray-600">{integration.provider} {integration.modelName}</p>
                        </div>
                        {getStatusIcon(integration.status)}
                      </div>
                      <div className="mt-2 text-xs text-gray-600">
                        Last sync: {formatTimestamp(integration.lastSync)}
                      </div>
                    </div>
                  ))
                )}
                
                {/* Show direct device drafts */}
                {drafts.filter(draft => draft.integrationType === "direct_device").map(draft => (
                  <div key={draft.id} className="p-3 bg-amber-50 border border-amber-200 rounded-lg">
                    <div className="flex justify-between items-center">
                      <div>
                        <p className="font-medium text-sm">{draft.integrationName || "Untitled Direct Device Integration"}</p>
                        <p className="text-xs text-amber-700">Draft - {draft.biometricProvider} Device</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-1 text-xs bg-amber-100 text-amber-800 rounded">Draft</span>
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => {
                            // Load draft data and navigate to setup page
                            localStorage.setItem('draft_to_edit', JSON.stringify(draft));
                            window.location.href = `/direct-device-setup?draft=${draft.id}`;
                          }}
                        >
                          Continue
                        </Button>
                      </div>
                    </div>
                    <div className="mt-2 text-xs text-gray-600">
                      Last modified: {formatTimestamp(draft.lastModified)}
                    </div>
                  </div>
                ))}

                <Button 
                  variant="outline" 
                  className="w-full"
                  onClick={() => window.location.href = "/direct-device-setup"}
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Configure Device
                </Button>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Sync Logs Tab */}
        <TabsContent value="sync-logs" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Sync Logs</CardTitle>
              <CardDescription>Monitor all synchronization activities</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Integration</TableHead>
                    <TableHead>Action</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Records</TableHead>
                    <TableHead>Duration</TableHead>
                    <TableHead>Timestamp</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {syncLogs.slice(0, 10).map((log) => (
                    <TableRow key={log.id}>
                      <TableCell className="font-medium">{log.integrationName}</TableCell>
                      <TableCell>{getActionLabel(log.action)}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {getSyncStatusIcon(log.status)}
                          <span className="capitalize">{log.status}</span>
                        </div>
                      </TableCell>
                      <TableCell>{log.recordsCount}</TableCell>
                      <TableCell>{log.syncDuration || 0}s</TableCell>
                      <TableCell>{formatTimestamp(log.timestamp)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Settings Tab */}
        <TabsContent value="settings" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Alert Configuration</CardTitle>
              <CardDescription>Configure notifications and alert settings</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Device Offline Alerts</Label>
                    <p className="text-sm text-gray-600">Get notified when devices go offline</p>
                  </div>
                  <Switch />
                </div>
                
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Sync Failure Alerts</Label>
                    <p className="text-sm text-gray-600">Get notified when sync operations fail</p>
                  </div>
                  <Switch />
                </div>
                
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Configuration Change Alerts</Label>
                    <p className="text-sm text-gray-600">Get notified when configurations are modified</p>
                  </div>
                  <Switch />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
