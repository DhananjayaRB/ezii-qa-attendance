import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Download, FileText, AlertTriangle, Globe, CheckCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { getOrgIdFromToken, apiRequest } from "@/lib/queryClient";

interface ApiFormData {
  // Basic Information
  integrationName: string;
  baseUrl: string;
  apiKey: string;
  authMethod: "bearer" | "api_key" | "basic";
  documentationUrl: string;
  
  // Sync Settings
  isSyncBackDated: boolean;
  syncFromDate: string;
  syncToDate: string;
  syncType: "employee_number" | "biometric";
  isSyncLive: boolean;
  liveSyncCommencementDate: Date | null;
  syncFrequency: number;
  
  // Biometric Information
  biometricProvider: string;
  modelName: string;
  serialNo: string;
  deviceDescription: string;
}

export default function ApiIntegrationSetup() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  
  // Check if editing existing draft
  const urlParams = new URLSearchParams(window.location.search);
  const draftId = urlParams.get('draft');
  const isEditingDraft = !!draftId;
  
  const [currentStep, setCurrentStep] = useState(1);
  const [apiForm, setApiForm] = useState<ApiFormData>({
    // Basic Information
    integrationName: "",
    baseUrl: "",
    apiKey: "",
    authMethod: "bearer",
    documentationUrl: "",
    
    // Sync Settings
    isSyncBackDated: false,
    syncFromDate: "",
    syncToDate: "",
    syncType: "employee_number",
    isSyncLive: false,
    liveSyncCommencementDate: null,
    syncFrequency: 60, // Every 1 Hour (default)
    
    // Biometric Information
    biometricProvider: "",
    modelName: "",
    serialNo: "",
    deviceDescription: "",
  });

  // Load draft data if editing
  useEffect(() => {
    if (isEditingDraft && draftId) {
      const drafts = JSON.parse(localStorage.getItem('biometric_drafts') || '[]');
      const draft = drafts.find((d: any) => d.id === draftId);
      if (draft) {
        setApiForm(draft);
        // Convert date string back to Date object if needed
        if (draft.liveSyncCommencementDate) {
          draft.liveSyncCommencementDate = new Date(draft.liveSyncCommencementDate);
        }
      }
    }
  }, [isEditingDraft, draftId]);

  // Date constraints
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  
  const dateConstraints = {
    min: "2020-01-01",
    max: yesterday.toISOString().split('T')[0]
  };

  const steps = [
    { number: 1, title: "API Configuration", description: "Configure API connection details" },
    { number: 2, title: "Sync Settings", description: "Configure synchronization preferences" },
    { number: 3, title: "Biometric Information", description: "Device and provider details" },
    { number: 4, title: "Utility & Documentation", description: "Download templates and utilities" }
  ];

  const fieldDisplayNames: { [key: string]: string } = {
    integrationName: "Integration Name",
    baseUrl: "Base URL",
    apiKey: "API Key",
    authMethod: "Authentication Method",
    biometricProvider: "Biometric Provider",
    modelName: "Model Name",
    serialNo: "Serial Number"
  };

  const validateCurrentStep = () => {
    switch (currentStep) {
      case 1:
        const requiredFields = ['integrationName', 'baseUrl', 'apiKey', 'authMethod'];
        const missingFields = requiredFields.filter(field => !apiForm[field as keyof ApiFormData]);
        
        if (missingFields.length > 0) {
          const displayNames = missingFields.map(field => fieldDisplayNames[field] || field);
          toast({
            title: "Validation Error",
            description: `Please fill in required fields: ${displayNames.join(', ')}`,
            variant: "destructive"
          });
          return false;
        }
        
        // Validate URL format
        try {
          new URL(apiForm.baseUrl);
        } catch {
          toast({
            title: "Validation Error",
            description: "Please enter a valid Base URL (e.g., https://api.example.com)",
            variant: "destructive"
          });
          return false;
        }
        break;
      case 2:
        // Validate back-dated sync requirements
        if (apiForm.isSyncBackDated) {
          if (!apiForm.syncFromDate || !apiForm.syncToDate) {
            toast({
              title: "Validation Error",
              description: "Sync From Date and Sync To Date are required when back-dated sync is enabled",
              variant: "destructive"
            });
            return false;
          }
        }
        
        // Validate live sync requirements
        if (apiForm.isSyncLive) {
          if (!apiForm.liveSyncCommencementDate) {
            toast({
              title: "Validation Error",
              description: "Live Sync Commencement Date is required when live sync is enabled",
              variant: "destructive"
            });
            return false;
          }
          if (!apiForm.syncFrequency || apiForm.syncFrequency <= 0) {
            toast({
              title: "Validation Error",
              description: "Sync Frequency is required and must be greater than 0 when live sync is enabled",
              variant: "destructive"
            });
            return false;
          }
        }
        
        // Validate sync type selection
        if (!apiForm.syncType) {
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
        const missingBiometricFields = biometricFields.filter(field => !apiForm[field as keyof ApiFormData]);
        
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

  const handleStepClick = (step: number) => {
    // Allow navigation to any previous step or the next step if current is valid
    if (step < currentStep || (step === currentStep + 1 && validateCurrentStep())) {
      setCurrentStep(step);
    } else if (step === currentStep + 1) {
      // If trying to go to next step but validation fails, don't navigate
      return;
    } else if (step <= currentStep) {
      // Allow going back to any previous step
      setCurrentStep(step);
    }
  };

  const handleSaveDraft = () => {
    const draftData = {
      ...apiForm,
      id: isEditingDraft ? draftId : Date.now().toString(),
      status: 'draft',
      integrationType: 'api',
      createdAt: isEditingDraft ? (apiForm as any).createdAt || new Date().toISOString() : new Date().toISOString(),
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
      description: "Your API integration draft has been saved. You can continue later from the dashboard.",
    });
    setLocation("/biometric-device-integration");
  };

  const handleSave = async () => {
    if (!validateCurrentStep()) {
      return;
    }
    
    try {
      console.log("🚀 Saving API integration configuration...");
      
      // Build API payload matching the schema requirements
      const payload = {
        name: apiForm.integrationName,
        integrationType: 'api' as const,
        provider: apiForm.biometricProvider,
        modelName: apiForm.modelName,
        serialNumber: apiForm.serialNo,
        description: apiForm.deviceDescription,
        location: "Office", // Default location - could be made configurable
        configuration: {
          baseUrl: apiForm.baseUrl,
          apiKeyId: apiForm.apiKey,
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

      console.log("📤 API Payload:", payload);

      // Make API call to save the integration
      let result;
      if (isEditingDraft) {
        console.log("📝 Creating integration from draft");
        result = await apiRequest('POST', '/api/biometric/integrations', payload);
        
        // Remove from drafts after successful save
        const existingDrafts = JSON.parse(localStorage.getItem('biometric_drafts') || '[]');
        const updatedDrafts = existingDrafts.filter((draft: any) => draft.id !== draftId);
        localStorage.setItem('biometric_drafts', JSON.stringify(updatedDrafts));
      } else {
        console.log("✨ Creating new integration");
        result = await apiRequest('POST', '/api/biometric/integrations', payload);
      }
      
      console.log("✅ Integration saved successfully:", result);

      toast({
        title: "API Integration Configured",
        description: "Your API integration has been successfully configured and is ready for sync.",
      });
      
      setLocation("/biometric-device-integration");
      
    } catch (error) {
      console.error("❌ Error saving API integration:", error);
      toast({
        title: "Error",
        description: "Failed to save API integration. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleDownloadTemplate = async () => {
    try {
      // First, send sample biometric sync data to the new API
      const syncData = {
        deviceId: apiForm.serialNo || "DEMO_DEVICE_001",
        organizationId: getOrgIdFromToken(),
        employeeId: "EMP001", // Demo employee ID
        recordedDate: new Date().toISOString().split('T')[0], // Current date in YYYY-MM-DD format
        punchTimes: ["09:00:00", "12:30:00", "13:30:00", "18:00:00"] // Sample punch times
      };

      console.log('Sending biometric sync data:', syncData);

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

      // Then proceed with original template download functionality
      const response = await fetch('/api/api-integration/template');
      
      if (!response.ok) {
        throw new Error('Failed to fetch template');
      }
      
      const baseTemplate = await response.json();
      
      // Debug: Log current form data
      console.log('Current apiForm:', apiForm);
      
      // Populate template with current form data
      const populatedTemplate = {
        ...baseTemplate,
        section1_api_configuration: {
          ...baseTemplate.section1_api_configuration,
          integrationName: apiForm.integrationName || baseTemplate.section1_api_configuration?.integrationName || "",
          baseUrl: apiForm.baseUrl || baseTemplate.section1_api_configuration?.baseUrl || "",
          apiKey: apiForm.apiKey ? "***MASKED***" : (baseTemplate.section1_api_configuration?.apiKey || ""),
          authMethod: apiForm.authMethod || baseTemplate.section1_api_configuration?.authMethod || "",
          documentationUrl: apiForm.documentationUrl || baseTemplate.section1_api_configuration?.documentationUrl || ""
        },
        section2_sync_settings: {
          ...baseTemplate.section2_sync_settings,
          isSyncBackDated: apiForm.isSyncBackDated !== undefined ? apiForm.isSyncBackDated : (baseTemplate.section2_sync_settings?.isSyncBackDated || false),
          syncFromDate: apiForm.syncFromDate || baseTemplate.section2_sync_settings?.syncFromDate || "",
          syncToDate: apiForm.syncToDate || baseTemplate.section2_sync_settings?.syncToDate || "",
          syncType: apiForm.syncType || baseTemplate.section2_sync_settings?.syncType || "",
          isSyncLive: apiForm.isSyncLive !== undefined ? apiForm.isSyncLive : (baseTemplate.section2_sync_settings?.isSyncLive || false),
          liveSyncCommencementDate: apiForm.liveSyncCommencementDate ? 
            (typeof apiForm.liveSyncCommencementDate === 'string' ? 
              apiForm.liveSyncCommencementDate : 
              apiForm.liveSyncCommencementDate.toISOString()) : 
            (baseTemplate.section2_sync_settings?.liveSyncCommencementDate || ""),
          syncFrequency: apiForm.syncFrequency || baseTemplate.section2_sync_settings?.syncFrequency || 0
        },
        section3_biometric_information: {
          ...baseTemplate.section3_biometric_information,
          biometricProvider: apiForm.biometricProvider || baseTemplate.section3_biometric_information?.biometricProvider || "",
          modelName: apiForm.modelName || baseTemplate.section3_biometric_information?.modelName || "",
          serialNo: apiForm.serialNo || baseTemplate.section3_biometric_information?.serialNo || "",
          deviceDescription: apiForm.deviceDescription || baseTemplate.section3_biometric_information?.deviceDescription || ""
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
      link.download = `api_integration_config_${apiForm.integrationName || 'template'}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      
      toast({
        title: "Template Downloaded",
        description: "API integration template has been downloaded successfully.",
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
          onClick={() => setLocation("/biometric-device-integration")}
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
            {isEditingDraft ? "Edit API Integration Draft" : "API Integration Setup"}
          </h1>
          <p className="text-sm lg:text-base text-gray-600 mt-1">Configure API connection for biometric attendance synchronization</p>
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
            <Globe className="w-5 h-5" />
            {steps[currentStep - 1].title}
          </CardTitle>
          <CardDescription>{steps[currentStep - 1].description}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          
          {/* Step 1: API Configuration */}
          {currentStep === 1 && (
            <div className="space-y-6">
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900">API Connection Settings</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2 md:col-span-2">
                    <Label htmlFor="integration-name">Integration Name *</Label>
                    <Input 
                      id="integration-name" 
                      value={apiForm.integrationName}
                      onChange={(e) => setApiForm(prev => ({ ...prev, integrationName: e.target.value }))}
                      placeholder="e.g., Matrix COSEC API Integration" 
                    />
                  </div>
                  
                  <div className="space-y-2 md:col-span-2">
                    <Label htmlFor="base-url">Base URL *</Label>
                    <Input 
                      id="base-url" 
                      value={apiForm.baseUrl}
                      onChange={(e) => setApiForm(prev => ({ ...prev, baseUrl: e.target.value }))}
                      placeholder="https://api.example.com/v1" 
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="api-key">API Key *</Label>
                    <Input 
                      id="api-key" 
                      type="password"
                      value={apiForm.apiKey}
                      onChange={(e) => setApiForm(prev => ({ ...prev, apiKey: e.target.value }))}
                      placeholder="Your API key" 
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="auth-method">Authentication Method *</Label>
                    <Select 
                      value={apiForm.authMethod} 
                      onValueChange={(value: "bearer" | "api_key" | "basic") => 
                        setApiForm(prev => ({ ...prev, authMethod: value }))
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select authentication method" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="bearer">Bearer Token</SelectItem>
                        <SelectItem value="api_key">API Key</SelectItem>
                        <SelectItem value="basic">Basic Authentication</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="space-y-2 md:col-span-2">
                    <Label htmlFor="documentation-url">API Documentation URL</Label>
                    <Input 
                      id="documentation-url" 
                      value={apiForm.documentationUrl}
                      onChange={(e) => setApiForm(prev => ({ ...prev, documentationUrl: e.target.value }))}
                      placeholder="https://docs.example.com/api" 
                    />
                  </div>
                </div>
                
                <Alert>
                  <AlertTriangle className="w-4 h-4" />
                  <AlertDescription>
                    API credentials will be encrypted for security. Ensure your API key has the necessary permissions for attendance data access.
                  </AlertDescription>
                </Alert>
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
                    checked={apiForm.isSyncBackDated}
                    onCheckedChange={(checked) => setApiForm(prev => ({ ...prev, isSyncBackDated: checked }))}
                  />
                  <Label htmlFor="sync-backdated">Is Sync Back Dated</Label>
                </div>
                
                {apiForm.isSyncBackDated && (
                  <div className="grid grid-cols-2 gap-4 ml-6">
                    <div className="space-y-2">
                      <Label htmlFor="sync-from">Sync From Date *</Label>
                      <Input 
                        id="sync-from" 
                        type="date"
                        value={apiForm.syncFromDate}
                        min={dateConstraints.min}
                        max={apiForm.syncToDate || dateConstraints.max}
                        onChange={(e) => setApiForm(prev => ({ ...prev, syncFromDate: e.target.value }))}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="sync-to">Sync To Date *</Label>
                      <Input 
                        id="sync-to" 
                        type="date"
                        value={apiForm.syncToDate}
                        min={apiForm.syncFromDate || dateConstraints.min}
                        max={dateConstraints.max}
                        onChange={(e) => setApiForm(prev => ({ ...prev, syncToDate: e.target.value }))}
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
                      checked={apiForm.isSyncLive}
                      onCheckedChange={(checked) => setApiForm(prev => ({ ...prev, isSyncLive: checked }))}
                    />
                    <Label htmlFor="sync-live">Is Sync Live</Label>
                  </div>
                  
                  {apiForm.isSyncLive && (
                    <div className="ml-6 space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="live-sync-date">Live Sync Commencement Date *</Label>
                        <Input 
                          id="live-sync-date"
                          type="date"
                          value={apiForm.liveSyncCommencementDate?.toISOString().split('T')[0] || ""}
                          min={dateConstraints.min}
                          onChange={(e) => setApiForm(prev => ({ 
                            ...prev, 
                            liveSyncCommencementDate: e.target.value ? new Date(e.target.value) : null 
                          }))}
                        />
                      </div>
                      
                      <div className="space-y-2">
                        <Label htmlFor="sync-frequency">Sync Frequency (minutes) *</Label>
                        <Input 
                          id="sync-frequency"
                          type="number"
                          min="1"
                          value={apiForm.syncFrequency}
                          onChange={(e) => setApiForm(prev => ({ ...prev, syncFrequency: parseInt(e.target.value) || 0 }))}
                          placeholder="60"
                        />
                        <p className="text-xs text-gray-600">
                          Recommended: 60 minutes (1 hour) for optimal performance
                        </p>
                      </div>
                    </div>
                  )}
                </div>
                
                <div className="space-y-2">
                  <Label>Sync Type *</Label>
                  <div className="flex space-x-4">
                    <div className="flex items-center space-x-2">
                      <input
                        type="radio"
                        id="sync-employee"
                        name="syncType"
                        value="employee_number"
                        checked={apiForm.syncType === "employee_number"}
                        onChange={(e) => setApiForm(prev => ({ ...prev, syncType: e.target.value as "employee_number" | "biometric" }))}
                      />
                      <Label htmlFor="sync-employee">Employee Number</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <input
                        type="radio"
                        id="sync-biometric"
                        name="syncType"
                        value="biometric"
                        checked={apiForm.syncType === "biometric"}
                        onChange={(e) => setApiForm(prev => ({ ...prev, syncType: e.target.value as "employee_number" | "biometric" }))}
                      />
                      <Label htmlFor="sync-biometric">Biometric</Label>
                    </div>
                  </div>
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
                      value={apiForm.biometricProvider}
                      onChange={(e) => setApiForm(prev => ({ ...prev, biometricProvider: e.target.value }))}
                      placeholder="e.g., Matrix, ZKTeco, Suprema" 
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="model-name">Model Name *</Label>
                    <Input 
                      id="model-name" 
                      value={apiForm.modelName}
                      onChange={(e) => setApiForm(prev => ({ ...prev, modelName: e.target.value }))}
                      placeholder="e.g., COSEC ARGO FACE, ZK-H5" 
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="serial-no">Serial No *</Label>
                    <Input 
                      id="serial-no" 
                      value={apiForm.serialNo}
                      onChange={(e) => setApiForm(prev => ({ ...prev, serialNo: e.target.value }))}
                      placeholder="Device serial number" 
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="device-description">Device Description</Label>
                    <Input 
                      id="device-description" 
                      value={apiForm.deviceDescription}
                      onChange={(e) => setApiForm(prev => ({ ...prev, deviceDescription: e.target.value }))}
                      placeholder="Brief description of the device" 
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Step 4: Documentation & Utility */}
          {currentStep === 4 && (
            <div className="space-y-6">
              {/* API Documentation */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900">API Documentation & Resources</h3>
                
                <Alert>
                  <FileText className="w-4 h-4" />
                  <AlertDescription>
                    <div className="space-y-2">
                      <p className="font-medium">API Integration Requirements:</p>
                      <ol className="list-decimal list-inside space-y-1 text-sm">
                        <li>Ensure your API supports RESTful endpoints for attendance data</li>
                        <li>Verify authentication method compatibility</li>
                        <li>Check rate limiting and API quotas</li>
                        <li>Review data format and pagination support</li>
                      </ol>
                    </div>
                  </AlertDescription>
                </Alert>
                
                <div className="flex gap-3">
                  <Button variant="outline" className="flex items-center gap-2">
                    <Download className="w-4 h-4" />
                    Download API Client
                  </Button>
                  <Button variant="outline" className="flex items-center gap-2">
                    <FileText className="w-4 h-4" />
                    Integration Guide
                  </Button>
                  <Button 
                    variant="outline" 
                    className="flex items-center gap-2"
                    onClick={handleDownloadTemplate}
                  >
                    <Download className="w-4 h-4" />
                    Download Template
                  </Button>
                </div>
              </div>

              {/* Test Configuration */}
              <div className="space-y-4">
                <h4 className="font-medium text-gray-900">Test API Connection</h4>
                <Alert>
                  <AlertTriangle className="w-4 h-4" />
                  <AlertDescription>
                    Before finalizing the integration, test your API connection to ensure proper authentication and data access. Contact Resolve Tech Support if you encounter any issues during testing.
                  </AlertDescription>
                </Alert>
                
                <Button variant="outline" className="flex items-center gap-2">
                  <FileText className="w-4 h-4" />
                  Test Connection
                </Button>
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
                onClick={() => setLocation("/biometric-device-integration")}
              >
                Cancel
              </Button>
              
              {isEditingDraft && (
                <Button 
                  variant="outline"
                  onClick={handleSaveDraft}
                >
                  Save Draft
                </Button>
              )}
              
              {currentStep < 4 ? (
                <Button onClick={handleNext}>
                  Next
                </Button>
              ) : (
                <Button onClick={handleSave}>
                  {isEditingDraft ? "Update Configuration" : "Save Configuration"}
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}