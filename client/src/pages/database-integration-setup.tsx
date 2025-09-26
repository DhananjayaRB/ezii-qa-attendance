import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import { Database, AlertTriangle, Download, FileText, Calendar as CalendarIcon, ArrowLeft, CheckCircle, Eye, EyeOff } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { getOrgIdFromToken, apiRequest, queryClient } from "@/lib/queryClient";
import { format } from "date-fns";

interface DatabaseFormData {
  integrationName: string;
  hostName: string;
  ipType: "public" | "private" | "";
  portNumber: string;
  databaseName: string;
  user: string;
  password: string;
  databaseType: "mysql" | "sql" | "postgresql" | "msaccess";
  databasePath: string;
  dbQuery: string;
  isSyncBackDated: boolean;
  syncFromDate: string;
  syncToDate: string;
  syncType: "employee_number" | "biometric";
  isSyncLive: boolean;
  liveSyncCommencementDate: Date | undefined;
  syncFrequency: number;
  biometricProvider: string;
  modelName: string;
  serialNo: string;
  deviceDescription: string;
}

export default function DatabaseIntegrationSetup() {
  const [location, navigate] = useLocation();
  const { toast } = useToast();
  
  const [currentStep, setCurrentStep] = useState(1);
  const [isEditingDraft, setIsEditingDraft] = useState(false);
  const [draftId, setDraftId] = useState<string>("");
  const [editingIntegrationId, setEditingIntegrationId] = useState<number | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  // Fetch calendar year data for date picker constraints
  const calendarYear = useQuery<any>({
    queryKey: ['/api/config/calendar-year']
  });

  // Get attendance year date constraints for date pickers
  const getDateConstraints = () => {
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];
    
    if (calendarYear.data?.data) {
      const startDate = new Date(calendarYear.data.data.startDate);
      const endDate = new Date(calendarYear.data.data.endDate);
      // Ensure end date is not on or after current date
      const maxEndDate = endDate < today ? endDate : new Date(today.getTime() - 24 * 60 * 60 * 1000); // Yesterday
      return {
        min: startDate.toISOString().split('T')[0],
        max: maxEndDate.toISOString().split('T')[0],
        today: todayStr
      };
    }
    // Fallback to current calendar year
    const currentYear = new Date().getFullYear();
    const startDate = new Date(currentYear, 0, 1);
    const endDate = new Date(currentYear, 11, 31);
    // Ensure end date is not on or after current date
    const maxEndDate = endDate < today ? endDate : new Date(today.getTime() - 24 * 60 * 60 * 1000); // Yesterday
    return {
      min: startDate.toISOString().split('T')[0],
      max: maxEndDate.toISOString().split('T')[0],
      today: todayStr
    };
  };

  const dateConstraints = getDateConstraints();
  
  const [databaseForm, setDatabaseForm] = useState<DatabaseFormData>({
    integrationName: "",
    hostName: "",
    ipType: "",
    portNumber: "",
    databaseName: "",
    user: "",
    password: "",
    databaseType: "mysql",
    databasePath: "",
    dbQuery: "",
    isSyncBackDated: false,
    syncFromDate: "",
    syncToDate: "",
    syncType: "employee_number",
    isSyncLive: false,
    liveSyncCommencementDate: undefined,
    syncFrequency: 60,
    biometricProvider: "",
    modelName: "",
    serialNo: "",
    deviceDescription: ""
  });

  // Load draft data if editing
  useEffect(() => {
    const draftToEdit = localStorage.getItem('draft_to_edit');
    const integrationToEdit = localStorage.getItem('integration_to_edit');
    
    if (draftToEdit) {
      const draft = JSON.parse(draftToEdit);
      setDatabaseForm(draft);
      setIsEditingDraft(true);
      setDraftId(draft.id);
      localStorage.removeItem('draft_to_edit'); // Clean up
    } else if (integrationToEdit) {
      const integration = JSON.parse(integrationToEdit);
      console.log("🔧 Loading integration for editing:", integration);
      
      // Map integration data back to form
      setDatabaseForm({
        integrationName: integration.name || "",
        hostName: integration.configuration?.hostName || "",
        ipType: integration.configuration?.ipType || "",
        portNumber: integration.configuration?.portNumber?.toString() || "",
        databaseName: integration.configuration?.databaseName || "",
        user: integration.configuration?.user || "",
        password: integration.configuration?.password || "",
        databaseType: integration.configuration?.databaseType || "mysql",
        databasePath: integration.configuration?.databasePath || "",
        dbQuery: integration.configuration?.dbQuery || "",
        isSyncBackDated: integration.syncSettings?.isSyncBackDated || false,
        syncFromDate: integration.syncSettings?.syncFromDate || "",
        syncToDate: integration.syncSettings?.syncToDate || "",
        syncType: integration.syncSettings?.syncType || "employee_number",
        isSyncLive: integration.syncSettings?.isSyncLive || false,
        liveSyncCommencementDate: integration.syncSettings?.liveSyncCommencementDate ? new Date(integration.syncSettings.liveSyncCommencementDate) : undefined,
        syncFrequency: integration.syncSettings?.syncFrequency || 60,
        biometricProvider: integration.provider || "",
        modelName: integration.modelName || "",
        serialNo: integration.serialNumber || "",
        deviceDescription: integration.description || ""
      });
      
      setEditingIntegrationId(integration.id);
      localStorage.removeItem('integration_to_edit'); // Clean up
    }
  }, []);

  const steps = [
    { number: 1, title: "Database Connection", description: "Configure database connection details" },
    { number: 2, title: "Sync Settings", description: "Configure synchronization preferences" },
    { number: 3, title: "Biometric Information", description: "Device and provider details" },
    { number: 4, title: "Utility & Scheduler", description: "Download tools and setup automation" }
  ];

  const validateCurrentStep = () => {
    // Field name mappings for user-friendly error messages
    const fieldDisplayNames: { [key: string]: string } = {
      integrationName: 'Integration Name',
      hostName: 'Host Name / Server',
      ipType: 'IP Address Type',
      portNumber: 'Port Number',
      databaseName: 'Database Name',
      user: 'User',
      password: 'Password',
      dbQuery: 'DB Query',
      databasePath: 'Database Path',
      biometricProvider: 'Biometric Provider',
      modelName: 'Model Name',
      serialNo: 'Serial No'
    };

    switch (currentStep) {
      case 1:
        const requiredFields = ['integrationName', 'hostName', 'ipType', 'databaseName', 'user', 'password', 'dbQuery'];
        const missingFields = requiredFields.filter(field => !databaseForm[field as keyof DatabaseFormData]);
        
        if (databaseForm.databaseType === 'msaccess' && !databaseForm.databasePath) {
          missingFields.push('databasePath');
        }
        
        if (missingFields.length > 0) {
          const displayNames = missingFields.map(field => fieldDisplayNames[field] || field);
          toast({
            title: "Validation Error",
            description: `Please fill in required fields: ${displayNames.join(', ')}`,
            variant: "destructive"
          });
          return false;
        }
        break;
      case 2:
        // Validate back-dated sync requirements
        if (databaseForm.isSyncBackDated) {
          if (!databaseForm.syncFromDate || !databaseForm.syncToDate) {
            toast({
              title: "Validation Error",
              description: "Sync From Date and Sync To Date are required when back-dated sync is enabled",
              variant: "destructive"
            });
            return false;
          }
        }
        
        // Validate live sync requirements
        if (databaseForm.isSyncLive) {
          if (!databaseForm.liveSyncCommencementDate) {
            toast({
              title: "Validation Error",
              description: "Live Sync Commencement Date is required when live sync is enabled",
              variant: "destructive"
            });
            return false;
          }
          if (!databaseForm.syncFrequency || databaseForm.syncFrequency <= 0) {
            toast({
              title: "Validation Error",
              description: "Sync Frequency is required and must be greater than 0 when live sync is enabled",
              variant: "destructive"
            });
            return false;
          }
        }
        
        // Validate sync type selection
        if (!databaseForm.syncType) {
          toast({
            title: "Validation Error",
            description: "Please select a Sync Type before proceeding",
            variant: "destructive"
          });
          return false;
        }
        break;
      case 3:
        const biometricFields = ['biometricProvider', 'modelName', 'serialNo'];
        const missingBiometricFields = biometricFields.filter(field => !databaseForm[field as keyof DatabaseFormData]);
        
        if (missingBiometricFields.length > 0) {
          const displayNames = missingBiometricFields.map(field => fieldDisplayNames[field] || field);
          toast({
            title: "Validation Error", 
            description: `Please fill in required biometric fields: ${displayNames.join(', ')}`,
            variant: "destructive"
          });
          return false;
        }
        break;
    }
    return true;
  };

  const handleNext = () => {
    if (validateCurrentStep() && currentStep < 4) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handlePrevious = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleSaveDraft = () => {
    const draftData = {
      ...databaseForm,
      id: isEditingDraft ? draftId : Date.now().toString(),
      status: 'draft',
      createdAt: isEditingDraft ? (databaseForm as any).createdAt || new Date().toISOString() : new Date().toISOString(),
      lastModified: new Date().toISOString()
    };
    
    const existingDrafts = JSON.parse(localStorage.getItem('biometric_drafts') || '[]');
    let updatedDrafts;
    
    if (isEditingDraft) {
      // Update existing draft
      updatedDrafts = existingDrafts.map((draft: any) => 
        draft.id === draftId ? draftData : draft
      );
    } else {
      // Add new draft
      updatedDrafts = [...existingDrafts, draftData];
    }
    
    localStorage.setItem('biometric_drafts', JSON.stringify(updatedDrafts));
    
    toast({
      title: "Draft Saved",
      description: "Your database integration draft has been saved. You can continue later from the dashboard.",
    });
    navigate("/biometric-device-integration");
  };

  const handleSave = async () => {
    if (!validateCurrentStep()) {
      return;
    }
    
    try {
      console.log("🚀 Saving database integration configuration...");
      
      // Build API payload matching the schema requirements
      const payload = {
        name: databaseForm.integrationName,
        integrationType: 'database' as const, // Use correct field name
        provider: databaseForm.biometricProvider,
        modelName: databaseForm.modelName,
        serialNumber: databaseForm.serialNo,
        description: databaseForm.deviceDescription,
        location: `${databaseForm.hostName || 'Database Server'}`, // Required field - use hostname as location
        configuration: {
          hostName: databaseForm.hostName,
          ipType: databaseForm.ipType,
          portNumber: databaseForm.portNumber ? parseInt(databaseForm.portNumber) : null,
          databaseName: databaseForm.databaseName,
          user: databaseForm.user,
          password: databaseForm.password,
          databaseType: databaseForm.databaseType,
          databasePath: databaseForm.databasePath,
          dbQuery: databaseForm.dbQuery
        },
        syncSettings: {
          isSyncBackDated: databaseForm.isSyncBackDated,
          syncFromDate: databaseForm.syncFromDate,
          syncToDate: databaseForm.syncToDate,
          syncType: databaseForm.syncType,
          isSyncLive: databaseForm.isSyncLive,
          liveSyncCommencementDate: databaseForm.liveSyncCommencementDate?.toISOString(),
          syncFrequency: databaseForm.syncFrequency
        }
      };
      
      console.log("📤 API payload:", payload);
      
      let result;
      if (editingIntegrationId) {
        // Update existing integration
        console.log(`🔄 Updating integration ID: ${editingIntegrationId}`);
        result = await apiRequest('PUT', `/api/biometric/integrations/${editingIntegrationId}`, payload);
      } else if (isEditingDraft) {
        // Create new integration from draft
        console.log("📝 Creating integration from draft");
        result = await apiRequest('POST', '/api/biometric/integrations', payload);
        
        // Remove from drafts
        const existingDrafts = JSON.parse(localStorage.getItem('biometric_drafts') || '[]');
        const updatedDrafts = existingDrafts.filter((draft: any) => draft.id !== draftId);
        localStorage.setItem('biometric_drafts', JSON.stringify(updatedDrafts));
      } else {
        // Create new integration
        console.log("✨ Creating new integration");
        result = await apiRequest('POST', '/api/biometric/integrations', payload);
      }
      
      console.log("✅ Integration saved successfully:", result);
      
      // Invalidate cache to refresh the integrations list
      await queryClient.invalidateQueries({ queryKey: ['/api/biometric/integrations'] });
      
      toast({
        title: "Database Integration Configured",
        description: "Your database integration has been successfully configured and is ready for sync.",
      });
      
      navigate("/biometric-device-integration");
      
    } catch (error) {
      console.error("❌ Error saving integration:", error);
      toast({
        title: "Configuration Error",
        description: "Failed to save the database integration. Please check your configuration and try again.",
        variant: "destructive"
      });
    }
  };

  const handleDownloadUtilityApp = async () => {
    try {
      // Download the ResolveBiometricSync.zip file
      const zipUrl = "https://resolvepay.blob.core.windows.net/devresolvepay/ResolveBiometricSync.zip";
      
      // Create a temporary link to download the zip file
      const zipLink = document.createElement('a');
      zipLink.href = zipUrl;
      zipLink.download = 'ResolveBiometricSync.zip';
      document.body.appendChild(zipLink);
      zipLink.click();
      document.body.removeChild(zipLink);
      
      // Create and download activation_key.txt with Serial No value
      const activationKey = databaseForm.serialNo || '';
      const blob = new Blob([activationKey], { type: 'text/plain' });
      const txtUrl = window.URL.createObjectURL(blob);
      
      const txtLink = document.createElement('a');
      txtLink.href = txtUrl;
      txtLink.download = 'activation_key.txt';
      document.body.appendChild(txtLink);
      txtLink.click();
      document.body.removeChild(txtLink);
      
      // Clean up the blob URL
      window.URL.revokeObjectURL(txtUrl);
      
      toast({
        title: "Download Started",
        description: "Utility app and activation key files are being downloaded.",
      });
    } catch (error) {
      toast({
        title: "Download Error",
        description: "Failed to download utility files. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleDownloadTemplate = async () => {
    try {
      // First, send sample biometric sync data to the new API
      const syncData = {
        deviceId: databaseForm.serialNo || "DEMO_DATABASE_DEVICE_001",
        organizationId: getOrgIdFromToken(),
        employeeId: "EMP001", // Demo employee ID
        recordedDate: new Date().toISOString().split('T')[0], // Current date in YYYY-MM-DD format
        punchTimes: ["09:00:00", "12:30:00", "13:30:00", "18:00:00"] // Sample punch times
      };

      console.log('Sending biometric sync data from database integration:', syncData);

      // Call the biometric sync-data API
      const syncResponse = await apiRequest("POST", "/api/biometric/sync-data", syncData);
      
      if (syncResponse.ok) {
        const syncResult = await syncResponse.json();
        console.log('Biometric sync data submitted successfully:', syncResult);
        
        toast({
          title: "Sync Data Submitted",
          description: "Sample biometric data has been sent successfully.",
        });
      } else {
        console.error('Failed to submit sync data:', syncResponse.status);
      }

      // Then get base template structure from API using proper authentication
      const response = await apiRequest("GET", "/api/database-integration/template");
      
      if (!response.ok) {
        throw new Error('Failed to fetch template');
      }
      
      const baseTemplate = await response.json();
      
      // Debug: Log current form data
      console.log('Current databaseForm:', databaseForm);
      
      // Populate template with current form data
      const populatedTemplate = {
        ...baseTemplate,
        section1_database_connection: {
          ...baseTemplate.section1_database_connection,
          integrationName: databaseForm.integrationName || baseTemplate.section1_database_connection?.integrationName || "",
          hostName: databaseForm.hostName || baseTemplate.section1_database_connection?.hostName || "",
          ipType: databaseForm.ipType || baseTemplate.section1_database_connection?.ipType || "",
          portNumber: databaseForm.portNumber || baseTemplate.section1_database_connection?.portNumber || "",
          databaseName: databaseForm.databaseName || baseTemplate.section1_database_connection?.databaseName || "",
          user: databaseForm.user || baseTemplate.section1_database_connection?.user || "",
          password: databaseForm.password ? "***MASKED***" : (baseTemplate.section1_database_connection?.password || ""),
          databaseType: databaseForm.databaseType || baseTemplate.section1_database_connection?.databaseType || "",
          databasePath: databaseForm.databasePath || baseTemplate.section1_database_connection?.databasePath || "",
          dbQuery: databaseForm.dbQuery || baseTemplate.section1_database_connection?.dbQuery || ""
        },
        section2_sync_settings: {
          ...baseTemplate.section2_sync_settings,
          isSyncBackDated: databaseForm.isSyncBackDated !== undefined ? databaseForm.isSyncBackDated : (baseTemplate.section2_sync_settings?.isSyncBackDated || false),
          syncFromDate: databaseForm.syncFromDate || baseTemplate.section2_sync_settings?.syncFromDate || "",
          syncToDate: databaseForm.syncToDate || baseTemplate.section2_sync_settings?.syncToDate || "",
          syncType: databaseForm.syncType || baseTemplate.section2_sync_settings?.syncType || "",
          isSyncLive: databaseForm.isSyncLive !== undefined ? databaseForm.isSyncLive : (baseTemplate.section2_sync_settings?.isSyncLive || false),
          liveSyncCommencementDate: databaseForm.liveSyncCommencementDate ? 
            (typeof databaseForm.liveSyncCommencementDate === 'string' ? 
              databaseForm.liveSyncCommencementDate : 
              databaseForm.liveSyncCommencementDate.toISOString()) : 
            (baseTemplate.section2_sync_settings?.liveSyncCommencementDate || ""),
          syncFrequency: databaseForm.syncFrequency || baseTemplate.section2_sync_settings?.syncFrequency || 0
        },
        section3_biometric_information: {
          ...baseTemplate.section3_biometric_information,
          biometricProvider: databaseForm.biometricProvider || baseTemplate.section3_biometric_information?.biometricProvider || "",
          modelName: databaseForm.modelName || baseTemplate.section3_biometric_information?.modelName || "",
          serialNo: databaseForm.serialNo || baseTemplate.section3_biometric_information?.serialNo || "",
          deviceDescription: databaseForm.deviceDescription || baseTemplate.section3_biometric_information?.deviceDescription || ""
        },
        metadata: {
          ...baseTemplate.metadata,
          created_at: new Date().toISOString(),
          organization_id: getOrgIdFromToken() // Dynamic org ID from JWT token
        }
      };
      
      console.log('Populated template:', populatedTemplate);
      
      // Create and download the file
      const blob = new Blob([JSON.stringify(populatedTemplate, null, 2)], {
        type: 'application/json'
      });
      
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `database_integration_config_${databaseForm.integrationName || 'template'}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      
      toast({
        title: "Template Downloaded",
        description: "Database integration template has been downloaded successfully.",
      });
      
    } catch (error) {
      console.error('Error downloading template:', error);
      toast({
        title: "Download Failed",
        description: "Failed to download template. Please try again.",
        variant: "destructive"
      });
    }
  };

  return (
    <div className="p-4 lg:p-6 space-y-4 lg:space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button 
          variant="ghost" 
          size="sm"
          onClick={() => navigate("/biometric-device-integration")}
          className="flex items-center gap-2"
        >
          <ArrowLeft className="w-4 h-4" />
          <span className="hidden sm:inline">Back to Biometric Integration</span>
          <span className="sm:hidden">Back</span>
        </Button>
      </div>

      <div className="space-y-2">
        <div>
          <h1 className="text-xl lg:text-2xl font-bold text-gray-900">
            {isEditingDraft ? "Edit Database Integration Draft" : "Database Integration Setup"}
          </h1>
          <p className="text-sm lg:text-base text-gray-600 mt-1">Configure database connection for biometric attendance synchronization</p>
        </div>
      </div>

      {/* Progress Steps - Mobile responsive */}
      <div className="mb-6 lg:mb-8">
        {/* Desktop Progress Steps */}
        <div className="hidden lg:flex items-center justify-between">
          {steps.map((step, index) => (
            <div key={step.number} className="flex items-center">
              <div className="flex flex-col items-center">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-medium ${
                  currentStep >= step.number 
                    ? "bg-blue-600 text-white" 
                    : "bg-gray-200 text-gray-600"
                }`}>
                  {currentStep > step.number ? (
                    <CheckCircle className="w-5 h-5" />
                  ) : (
                    step.number
                  )}
                </div>
                <div className="mt-2 text-center">
                  <p className="text-sm font-medium text-gray-900">{step.title}</p>
                  <p className="text-xs text-gray-600">{step.description}</p>
                </div>
              </div>
              {index < steps.length - 1 && (
                <div className={`flex-1 h-1 mx-4 ${
                  currentStep > step.number ? "bg-blue-600" : "bg-gray-200"
                }`} />
              )}
            </div>
          ))}
        </div>

        {/* Mobile Progress Steps */}
        <div className="lg:hidden">
          <div className="flex items-center justify-center mb-4">
            <div className="text-sm font-medium text-gray-600">
              Step {currentStep} of {steps.length}
            </div>
          </div>
          <div className="bg-gray-200 rounded-full h-2 mb-4">
            <div 
              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${(currentStep / steps.length) * 100}%` }}
            />
          </div>
          <div className="text-center">
            <h3 className="text-lg font-semibold text-gray-900">{steps[currentStep - 1].title}</h3>
            <p className="text-sm text-gray-600">{steps[currentStep - 1].description}</p>
          </div>
        </div>
      </div>

      {/* Step Content */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="w-5 h-5" />
            {steps[currentStep - 1].title}
          </CardTitle>
          <CardDescription>{steps[currentStep - 1].description}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          
          {/* Step 1: Database Connection */}
          {currentStep === 1 && (
            <div className="space-y-6">
              {/* Integration Name */}
              <div className="space-y-2">
                <Label htmlFor="integration-name">Integration Name *</Label>
                <Input 
                  id="integration-name" 
                  value={databaseForm.integrationName}
                  onChange={(e) => setDatabaseForm(prev => ({ ...prev, integrationName: e.target.value }))}
                  placeholder="e.g., MySQL Main Attendance Database" 
                />
              </div>

              {/* Supported Databases */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900">Supported Databases</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4">
                  <div className="p-3 lg:p-4 bg-green-50 border border-green-200 rounded-lg">
                    <div className="flex items-center gap-2 text-green-700">
                      <Database className="w-4 h-4" />
                      <span className="font-medium text-sm lg:text-base">MySQL</span>
                    </div>
                  </div>
                  <div className="p-3 lg:p-4 bg-green-50 border border-green-200 rounded-lg">
                    <div className="flex items-center gap-2 text-green-700">
                      <Database className="w-4 h-4" />
                      <span className="font-medium text-sm lg:text-base">SQL Server</span>
                    </div>
                  </div>
                  <div className="p-3 lg:p-4 bg-green-50 border border-green-200 rounded-lg">
                    <div className="flex items-center gap-2 text-green-700">
                      <Database className="w-4 h-4" />
                      <span className="font-medium text-sm lg:text-base">PostgreSQL</span>
                    </div>
                  </div>
                  <div className="p-3 lg:p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                    <div className="flex items-center gap-2 text-yellow-700">
                      <AlertTriangle className="w-4 h-4" />
                      <span className="font-medium text-xs">MS Access (Deprecated)</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Connection Details */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900">Connection Information</h3>
                
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="db-hostname">Host Name / Server *</Label>
                    <Input 
                      id="db-hostname" 
                      value={databaseForm.hostName}
                      onChange={(e) => setDatabaseForm(prev => ({ ...prev, hostName: e.target.value }))}
                      placeholder="e.g., 192.168.1.100 or localhost or server-name\\instance" 
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label>IP Address Type *</Label>
                    <RadioGroup 
                      value={databaseForm.ipType} 
                      onValueChange={(value: "public" | "private") => 
                        setDatabaseForm(prev => ({ ...prev, ipType: value }))
                      }
                      className="flex gap-6"
                    >
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="public" id="public-ip" />
                        <Label htmlFor="public-ip" className="font-normal">Public IP</Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="private" id="private-ip" />
                        <Label htmlFor="private-ip" className="font-normal">Private IP</Label>
                      </div>
                    </RadioGroup>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="db-port">Port Number</Label>
                    <Input 
                      id="db-port" 
                      type="number"
                      value={databaseForm.portNumber}
                      onChange={(e) => setDatabaseForm(prev => ({ ...prev, portNumber: e.target.value }))}
                      placeholder="e.g., 3306 (MySQL), 1433 (SQL Server)" 
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="db-name">Database Name *</Label>
                    <Input 
                      id="db-name" 
                      value={databaseForm.databaseName}
                      onChange={(e) => setDatabaseForm(prev => ({ ...prev, databaseName: e.target.value }))}
                      placeholder="e.g., etimetracklite1, attendance_db" 
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="db-user">User *</Label>
                    <Input 
                      id="db-user" 
                      value={databaseForm.user}
                      onChange={(e) => setDatabaseForm(prev => ({ ...prev, user: e.target.value }))}
                      placeholder="Database username" 
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="db-password">Password *</Label>
                    <div className="relative">
                      <Input 
                        id="db-password" 
                        type={showPassword ? "text" : "password"}
                        value={databaseForm.password}
                        onChange={(e) => setDatabaseForm(prev => ({ ...prev, password: e.target.value }))}
                        placeholder="Database password (will be encrypted)" 
                        className="pr-10"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                        onClick={() => setShowPassword(!showPassword)}
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4 text-gray-400" />
                        ) : (
                          <Eye className="h-4 w-4 text-gray-400" />
                        )}
                      </Button>
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="db-type">Database Type *</Label>
                    <Select 
                      value={databaseForm.databaseType} 
                      onValueChange={(value: "mysql" | "sql" | "postgresql" | "msaccess") => 
                        setDatabaseForm(prev => ({ ...prev, databaseType: value }))
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select database type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="mysql">MySQL</SelectItem>
                        <SelectItem value="sql">SQL Server</SelectItem>
                        <SelectItem value="postgresql">PostgreSQL</SelectItem>
                        <SelectItem value="msaccess">MS Access (Deprecated)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  {databaseForm.databaseType === "msaccess" && (
                    <div className="space-y-2">
                      <Label htmlFor="db-path">Database Path *</Label>
                      <Input 
                        id="db-path" 
                        value={databaseForm.databasePath}
                        onChange={(e) => setDatabaseForm(prev => ({ ...prev, databasePath: e.target.value }))}
                        placeholder="C:\\path\\to\\database.accdb" 
                      />
                    </div>
                  )}
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="db-query">DBQuery (Resolve Tech Support Required) *</Label>
                  <Textarea 
                    id="db-query" 
                    value={databaseForm.dbQuery}
                    onChange={(e) => setDatabaseForm(prev => ({ ...prev, dbQuery: e.target.value }))}
                    placeholder="SELECT emp_id, punch_time, punch_type FROM attendance_log WHERE punch_time >= ? AND punch_time <= ?"
                    rows={3}
                  />
                  <p className="text-xs text-amber-600">
                    <AlertTriangle className="w-3 h-3 inline mr-1" />
                    Custom query configuration requires Resolve Tech Support assistance
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Step 2: Sync Settings */}
          {currentStep === 2 && (
            <div className="space-y-6">
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900">Synchronization Configuration</h3>
                
                <div className="flex items-center space-x-2">
                  <Switch 
                    id="sync-backdated"
                    checked={databaseForm.isSyncBackDated}
                    onCheckedChange={(checked) => setDatabaseForm(prev => ({ ...prev, isSyncBackDated: checked }))}
                  />
                  <Label htmlFor="sync-backdated">Is Sync Back Dated</Label>
                </div>
                
                {databaseForm.isSyncBackDated && (
                  <div className="grid grid-cols-2 gap-4 ml-6">
                    <div className="space-y-2">
                      <Label htmlFor="sync-from">Sync From Date *</Label>
                      <Input 
                        id="sync-from" 
                        type="date"
                        value={databaseForm.syncFromDate}
                        min={dateConstraints.min}
                        max={databaseForm.syncToDate || dateConstraints.max}
                        onChange={(e) => setDatabaseForm(prev => ({ ...prev, syncFromDate: e.target.value }))}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="sync-to">Sync To Date *</Label>
                      <Input 
                        id="sync-to" 
                        type="date"
                        value={databaseForm.syncToDate}
                        min={databaseForm.syncFromDate || dateConstraints.min}
                        max={dateConstraints.max}
                        onChange={(e) => setDatabaseForm(prev => ({ ...prev, syncToDate: e.target.value }))}
                      />
                      <p className="text-xs text-gray-600">
                        Sync To Date must be before today's date
                      </p>
                    </div>
                  </div>
                )}
                
                <div className="space-y-2">
                  <div className="flex items-center space-x-2">
                    <Switch 
                      id="sync-live"
                      checked={databaseForm.isSyncLive}
                      onCheckedChange={(checked) => setDatabaseForm(prev => ({ ...prev, isSyncLive: checked }))}
                    />
                    <Label htmlFor="sync-live">Is Sync Live</Label>
                  </div>
                  {databaseForm.isSyncLive && (
                    <p className="text-xs text-blue-600 ml-6">
                      If back-dated sync is enabled and fails, live sync will automatically turn off and will not trigger from the commencement date.
                    </p>
                  )}
                </div>

                {databaseForm.isSyncLive && (
                  <div className="space-y-2">
                    <Label htmlFor="live-sync-commencement">Live Sync Commencement Date</Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button variant="outline" className="w-full justify-start text-left font-normal">
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {databaseForm.liveSyncCommencementDate ? format(databaseForm.liveSyncCommencementDate, "PPP") : "Select date"}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <CalendarComponent
                          mode="single"
                          selected={databaseForm.liveSyncCommencementDate}
                          onSelect={(date) => setDatabaseForm(prev => ({ ...prev, liveSyncCommencementDate: date }))}
                          disabled={(date) => {
                            const today = new Date();
                            today.setHours(0, 0, 0, 0);
                            return date < today || 
                                   (calendarYear.data?.data && date > new Date(calendarYear.data.data.endDate));
                          }}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                    <p className="text-xs text-gray-600">Date when live synchronization should begin</p>
                  </div>
                )}
                
                {databaseForm.isSyncLive && (
                  <div className="space-y-2">
                    <Label htmlFor="sync-frequency">Sync Frequency (minutes)</Label>
                    <Input 
                      id="sync-frequency" 
                      type="number"
                      value={databaseForm.syncFrequency}
                      onChange={(e) => setDatabaseForm(prev => ({ ...prev, syncFrequency: parseInt(e.target.value) || 60 }))}
                      placeholder="60 (Every 1 Hour - Default)" 
                    />
                    <p className="text-xs text-gray-600">Default: Every 1 Hour (60 minutes)</p>
                  </div>
                )}
                
                <div className="space-y-2">
                  <Label htmlFor="sync-type">Sync Type</Label>
                  <Select 
                    value={databaseForm.syncType} 
                    onValueChange={(value: "employee_number" | "biometric") => 
                      setDatabaseForm(prev => ({ ...prev, syncType: value }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="employee_number">Worker ID (As configured in Core Module)</SelectItem>
                      <SelectItem value="biometric">Attendance ID (Mapping to Worker ID will happen in further steps)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
          )}

          {/* Step 3: Biometric Information */}
          {currentStep === 3 && (
            <div className="space-y-6">
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900">Biometric Device Information</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="biometric-provider">Biometric Provider *</Label>
                    <Input 
                      id="biometric-provider" 
                      value={databaseForm.biometricProvider}
                      onChange={(e) => setDatabaseForm(prev => ({ ...prev, biometricProvider: e.target.value }))}
                      placeholder="e.g., ZKTeco, Matrix, Suprema" 
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="model-name">Model Name *</Label>
                    <Input 
                      id="model-name" 
                      value={databaseForm.modelName}
                      onChange={(e) => setDatabaseForm(prev => ({ ...prev, modelName: e.target.value }))}
                      placeholder="e.g., ZK-H5, COSEC ARGO FACE" 
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="serial-no">Serial No *</Label>
                    <Input 
                      id="serial-no" 
                      value={databaseForm.serialNo}
                      onChange={(e) => setDatabaseForm(prev => ({ ...prev, serialNo: e.target.value }))}
                      placeholder="Device serial number" 
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="device-description">Device Description</Label>
                    <Input 
                      id="device-description" 
                      value={databaseForm.deviceDescription}
                      onChange={(e) => setDatabaseForm(prev => ({ ...prev, deviceDescription: e.target.value }))}
                      placeholder="Brief description of the device" 
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Step 4: Utility & Scheduler */}
          {currentStep === 4 && (
            <div className="space-y-6">
              {/* Download Utility App */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900">Download Biometric Utility App</h3>
                
                <Alert>
                  <Download className="h-4 w-4" />
                  <AlertTitle>Installation Instructions</AlertTitle>
                  <AlertDescription className="space-y-2">
                    <ol className="list-decimal list-inside space-y-1 text-sm">
                      <li>Download the Biometric Utility App from the provided link</li>
                      <li>Run the installer as Administrator</li>
                      <li>Follow the installation wizard steps</li>
                      <li>Configure database connection settings using the information above</li>
                      <li>Test the connection before enabling automatic sync</li>
                    </ol>
                  </AlertDescription>
                </Alert>
                
                <div className="flex gap-3">
                  <Button 
                    variant="outline" 
                    className="flex items-center gap-2"
                    onClick={handleDownloadUtilityApp}
                  >
                    <Download className="w-4 h-4" />
                    Download Utility App
                  </Button>
                  <Button variant="outline" className="flex items-center gap-2">
                    <FileText className="w-4 h-4" />
                    Installation Guide
                  </Button>
                </div>
              </div>

              {/* Windows Scheduler */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900">Enable Windows Scheduler</h3>
                
                <Alert>
                  <CalendarIcon className="h-4 w-4" />
                  <AlertTitle>Windows Scheduler Instructions</AlertTitle>
                  <AlertDescription className="space-y-2">
                    <ol className="list-decimal list-inside space-y-1 text-sm">
                      <li>Open Windows Task Scheduler (search "Task Scheduler" in Start menu)</li>
                      <li>Click "Create Basic Task" in the Actions panel</li>
                      <li>Set the task name as "Biometric Sync - {databaseForm.integrationName || '[Your Organization]'}"</li>
                      <li>Choose "Daily" and set the start time (e.g., 9:00 AM)</li>
                      <li>Set the action to "Start a program"</li>
                      <li>Browse and select the Biometric Utility executable</li>
                      <li>Add arguments for automatic sync mode</li>
                      <li>Enable "Run with highest privileges" in the task properties</li>
                    </ol>
                  </AlertDescription>
                </Alert>
              </div>
            </div>
          )}

          {/* Navigation Buttons */}
          <div className="flex justify-between pt-6 border-t">
            <Button 
              variant="outline" 
              onClick={handlePrevious}
              disabled={currentStep === 1}
            >
              Previous
            </Button>
            
            <div className="flex gap-3">
              <Button 
                variant="outline"
                onClick={() => navigate("/biometric-device-integration")}
              >
                Cancel
              </Button>
              
              <Button 
                variant="outline"
                onClick={handleSaveDraft}
              >
                Save Draft
              </Button>
              
              {currentStep < 4 ? (
                <Button onClick={handleNext}>
                  Next
                </Button>
              ) : (
                <Button onClick={handleSave}>
                  {editingIntegrationId ? "Update Configuration" : (isEditingDraft ? "Save Configuration" : "Save Configuration")}
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}