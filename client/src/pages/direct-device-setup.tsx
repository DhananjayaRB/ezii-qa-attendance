import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { ArrowLeft, Download, FileText, AlertTriangle, Monitor, CheckCircle, CalendarIcon } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { getOrgIdFromToken, apiRequest } from "@/lib/queryClient";

interface DirectDeviceFormData {
  // Biometric Information
  biometricProvider: string;
  modelName: string;
  serialNo: string;
  deviceDescription: string;
  deviceIP: string;
  devicePort: string;
}

export default function DirectDeviceSetup() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  
  // Check if editing existing draft
  const urlParams = new URLSearchParams(window.location.search);
  const draftId = urlParams.get('draft');
  const isEditingDraft = !!draftId;
  
  const [currentStep, setCurrentStep] = useState(1);
  const [directDeviceForm, setDirectDeviceForm] = useState<DirectDeviceFormData>({
    // Biometric Information
    biometricProvider: "",
    modelName: "",
    serialNo: "",
    deviceDescription: "",
    deviceIP: "",
    devicePort: "",
  });

  // Load draft data if editing
  useEffect(() => {
    if (isEditingDraft && draftId) {
      const drafts = JSON.parse(localStorage.getItem('biometric_direct_device_drafts') || '[]');
      const draft = drafts.find((d: any) => d.id === draftId);
      if (draft) {
        setDirectDeviceForm(draft);
      }
    }
  }, [isEditingDraft, draftId]);

  const steps = [
    { number: 1, title: "Biometric Information", description: "Device and provider details" },
    { number: 2, title: "Feasibility Test", description: "Test device connectivity" },
    { number: 3, title: "Utility & Scheduler", description: "Download app and setup scheduler" }
  ];

  const fieldDisplayNames: { [key: string]: string } = {
    biometricProvider: "Biometric Provider",
    modelName: "Model Name",
    serialNo: "Serial Number",
    deviceIP: "Device IP Address",
    devicePort: "Device Port"
  };

  const validateCurrentStep = () => {
    switch (currentStep) {
      case 1:
        const requiredFields = ['biometricProvider', 'modelName', 'serialNo', 'deviceIP', 'devicePort'];
        const missingFields = requiredFields.filter(field => !directDeviceForm[field as keyof DirectDeviceFormData]);
        
        if (missingFields.length > 0) {
          const displayNames = missingFields.map(field => fieldDisplayNames[field] || field);
          toast({
            title: "Validation Error",
            description: `Please fill in required fields: ${displayNames.join(', ')}`,
            variant: "destructive"
          });
          return false;
        }
        
        // Validate IP address format
        const ipRegex = /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
        if (!ipRegex.test(directDeviceForm.deviceIP)) {
          toast({
            title: "Validation Error",
            description: "Please enter a valid IP address",
            variant: "destructive"
          });
          return false;
        }
        
        // Validate port number
        const port = parseInt(directDeviceForm.devicePort);
        if (isNaN(port) || port < 1 || port > 65535) {
          toast({
            title: "Validation Error",
            description: "Please enter a valid port number (1-65535)",
            variant: "destructive"
          });
          return false;
        }
        
        return true;
      case 2:
      case 3:
        return true;
      default:
        return false;
    }
  };

  const handleNext = () => {
    if (validateCurrentStep()) {
      if (currentStep < 3) {
        setCurrentStep(currentStep + 1);
      }
    }
  };

  const handlePrevious = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleStepClick = (step: number) => {
    if (step <= currentStep || currentStep > step) {
      setCurrentStep(step);
    } else {
      // Validate all previous steps before jumping forward
      let canProceed = true;
      const originalStep = currentStep;
      
      for (let i = currentStep; i < step; i++) {
        setCurrentStep(i);
        if (!validateCurrentStep()) {
          canProceed = false;
          break;
        }
      }
      
      if (canProceed) {
        setCurrentStep(step);
      } else {
        setCurrentStep(originalStep);
      }
    }
  };

  const generateDraftId = () => {
    return Date.now().toString() + Math.random().toString(36).substr(2, 9);
  };

  const handleSaveDraft = () => {
    const existingDrafts = JSON.parse(localStorage.getItem('biometric_direct_device_drafts') || '[]');
    
    const draftData = {
      ...directDeviceForm,
      id: isEditingDraft ? draftId : generateDraftId(),
      lastModified: new Date().toISOString(),
      integrationType: "direct_device",
      integrationName: `${directDeviceForm.biometricProvider} ${directDeviceForm.modelName}`.trim() || "Direct Device Integration"
    };

    let updatedDrafts;
    if (isEditingDraft) {
      updatedDrafts = existingDrafts.map((draft: any) => 
        draft.id === draftId ? draftData : draft
      );
    } else {
      updatedDrafts = [...existingDrafts, draftData];
    }
    
    localStorage.setItem('biometric_direct_device_drafts', JSON.stringify(updatedDrafts));
    
    toast({
      title: "Draft Saved",
      description: "Your direct device integration draft has been saved successfully.",
    });
  };

  const handleSave = async () => {
    if (!validateCurrentStep()) return;

    try {
      console.log("🚀 Saving Direct Device integration configuration...");
      
      // Build API payload matching the schema requirements
      const payload = {
        name: `${directDeviceForm.biometricProvider} ${directDeviceForm.modelName}`.trim() || "Direct Device Integration",
        integrationType: 'direct_device' as const,
        provider: directDeviceForm.biometricProvider,
        modelName: directDeviceForm.modelName,
        serialNumber: directDeviceForm.serialNo,
        description: directDeviceForm.deviceDescription,
        location: "Office", // Default location - could be made configurable
        configuration: {
          deviceIP: directDeviceForm.deviceIP,
          devicePort: parseInt(directDeviceForm.devicePort) || 4370,
          protocol: "tcp" as const, // Default protocol
          authCredentialsKeyId: "", // Can be configured later
        },
        syncSettings: {
          isSyncBackDated: false, // Default sync settings
          syncFromDate: "",
          syncToDate: "",
          syncType: "employee_number",
          isSyncLive: false,
          syncFrequency: 60,
        }
      };

      console.log("📤 Direct Device Payload:", payload);

      // Make API call to save the integration
      let result;
      if (isEditingDraft) {
        console.log("📝 Creating integration from draft");
        result = await apiRequest('POST', '/api/biometric/integrations', payload);
        
        // Remove from drafts after successful save
        const existingDrafts = JSON.parse(localStorage.getItem('biometric_direct_device_drafts') || '[]');
        const updatedDrafts = existingDrafts.filter((draft: any) => draft.id !== draftId);
        localStorage.setItem('biometric_direct_device_drafts', JSON.stringify(updatedDrafts));
      } else {
        console.log("✨ Creating new integration");
        result = await apiRequest('POST', '/api/biometric/integrations', payload);
      }
      
      console.log("✅ Integration saved successfully:", result);

      toast({
        title: "Configuration Saved",
        description: "Your direct device integration has been configured successfully.",
      });

      // Navigate back to main page
      setTimeout(() => {
        setLocation("/biometric-device-integration");
      }, 1500);
      
    } catch (error) {
      console.error("❌ Error saving Direct Device integration:", error);
      toast({
        title: "Error",
        description: "Failed to save direct device integration. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleDownloadTemplate = async () => {
    try {
      // Get base template structure from API
      const response = await fetch('/api/direct-device-integration/template');
      
      if (!response.ok) {
        throw new Error('Failed to fetch template');
      }
      
      const baseTemplate = await response.json();
      
      // Debug: Log current form data
      console.log('Current directDeviceForm:', directDeviceForm);
      
      // Populate template with current form data
      const populatedTemplate = {
        ...baseTemplate,
        section1_biometric_information: {
          ...baseTemplate.section1_biometric_information,
          biometricProvider: directDeviceForm.biometricProvider || baseTemplate.section1_biometric_information?.biometricProvider || "",
          modelName: directDeviceForm.modelName || baseTemplate.section1_biometric_information?.modelName || "",
          serialNo: directDeviceForm.serialNo || baseTemplate.section1_biometric_information?.serialNo || "",
          deviceDescription: directDeviceForm.deviceDescription || baseTemplate.section1_biometric_information?.deviceDescription || "",
          deviceIP: directDeviceForm.deviceIP || baseTemplate.section1_biometric_information?.deviceIP || "",
          devicePort: directDeviceForm.devicePort || baseTemplate.section1_biometric_information?.devicePort || ""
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
      link.download = `direct_device_integration_config_${directDeviceForm.biometricProvider || 'template'}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      
      toast({
        title: "Template Downloaded",
        description: "Direct device integration template downloaded successfully with your configuration.",
      });
    } catch (error) {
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
            {isEditingDraft ? "Edit Direct Device Integration Draft" : "Direct Device Integration Setup"}
          </h1>
          <p className="text-sm lg:text-base text-gray-600 mt-1">Configure direct TCP/IP connection for biometric device</p>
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
            <Monitor className="w-5 h-5" />
            {steps[currentStep - 1].title}
          </CardTitle>
          <CardDescription>{steps[currentStep - 1].description}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          
          {/* Step 1: Biometric Information */}
          {currentStep === 1 && (
            <div className="space-y-6">
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900">Device Configuration</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="biometric-provider">Biometric Provider *</Label>
                    <Select 
                      value={directDeviceForm.biometricProvider} 
                      onValueChange={(value) => 
                        setDirectDeviceForm(prev => ({ ...prev, biometricProvider: value }))
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select provider" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="zkteco">ZKTeco</SelectItem>
                        <SelectItem value="matrix">Matrix COSEC</SelectItem>
                        <SelectItem value="suprema">Suprema</SelectItem>
                        <SelectItem value="anviz">Anviz</SelectItem>
                        <SelectItem value="hikvision">Hikvision</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="model-name">Model Name *</Label>
                    <Input 
                      id="model-name" 
                      value={directDeviceForm.modelName}
                      onChange={(e) => setDirectDeviceForm(prev => ({ ...prev, modelName: e.target.value }))}
                      placeholder="e.g., ZK-F18, Matrix COSEC DOOR FMX" 
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="serial-no">Serial No *</Label>
                    <Input 
                      id="serial-no" 
                      value={directDeviceForm.serialNo}
                      onChange={(e) => setDirectDeviceForm(prev => ({ ...prev, serialNo: e.target.value }))}
                      placeholder="Device serial number" 
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="device-ip">Device IP *</Label>
                    <Input 
                      id="device-ip" 
                      value={directDeviceForm.deviceIP}
                      onChange={(e) => setDirectDeviceForm(prev => ({ ...prev, deviceIP: e.target.value }))}
                      placeholder="192.168.1.100" 
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="device-port">Device Port *</Label>
                    <Input 
                      id="device-port" 
                      type="number"
                      value={directDeviceForm.devicePort}
                      onChange={(e) => setDirectDeviceForm(prev => ({ ...prev, devicePort: e.target.value }))}
                      placeholder="4370" 
                    />
                  </div>
                  
                  <div className="space-y-2 md:col-span-2">
                    <Label htmlFor="device-description">Device Description</Label>
                    <Textarea 
                      id="device-description" 
                      value={directDeviceForm.deviceDescription}
                      onChange={(e) => setDirectDeviceForm(prev => ({ ...prev, deviceDescription: e.target.value }))}
                      placeholder="Optional description of device location or purpose"
                      rows={3}
                    />
                  </div>
                </div>
                
                <Alert>
                  <AlertTriangle className="w-4 h-4" />
                  <AlertDescription>
                    Ensure the device is connected to the same network and the IP address is accessible from this system. Default ports: ZKTeco (4370), Matrix COSEC (80/443).
                  </AlertDescription>
                </Alert>
              </div>
            </div>
          )}

          {/* Step 2: Feasibility Test */}
          {currentStep === 2 && (
            <div className="space-y-6">
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900">Device Connection Test</h3>
                
                <Alert>
                  <Monitor className="w-4 h-4" />
                  <AlertTitle>Resolve Tech Support Required</AlertTitle>
                  <AlertDescription className="space-y-2">
                    <p>A feasibility test will be conducted by our technical team to verify:</p>
                    <ul className="list-disc list-inside space-y-1 text-sm ml-4">
                      <li>Device network connectivity and accessibility</li>
                      <li>Protocol compatibility and communication</li>
                      <li>Data extraction and format verification</li>
                      <li>Performance and reliability assessment</li>
                      <li>Security and authentication validation</li>
                    </ul>
                  </AlertDescription>
                </Alert>
                
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <h4 className="font-medium text-blue-900 mb-2">Test Configuration Summary</h4>
                  <div className="space-y-2 text-sm text-blue-800">
                    <div><span className="font-medium">Provider:</span> {directDeviceForm.biometricProvider || "Not specified"}</div>
                    <div><span className="font-medium">Model:</span> {directDeviceForm.modelName || "Not specified"}</div>
                    <div><span className="font-medium">Device IP:</span> {directDeviceForm.deviceIP || "Not specified"}</div>
                    <div><span className="font-medium">Port:</span> {directDeviceForm.devicePort || "Not specified"}</div>
                    <div><span className="font-medium">Serial:</span> {directDeviceForm.serialNo || "Not specified"}</div>
                  </div>
                </div>
                
                <Alert>
                  <AlertTriangle className="w-4 h-4" />
                  <AlertDescription>
                    Please contact Resolve Tech Support at support@resolve.in or call +91-XXXX-XXXX to schedule your feasibility test. Our team will coordinate with you to test the device connectivity and data extraction.
                  </AlertDescription>
                </Alert>
              </div>
            </div>
          )}

          {/* Step 3: Utility & Scheduler */}
          {currentStep === 3 && (
            <div className="space-y-6">
              {/* Download Utility */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900">Biometric Utility Application</h3>
                
                <Alert>
                  <FileText className="w-4 h-4" />
                  <AlertTitle>Installation Instructions</AlertTitle>
                  <AlertDescription className="space-y-2">
                    <ol className="list-decimal list-inside space-y-1 text-sm">
                      <li>Download the Biometric Utility application from the link below</li>
                      <li>Extract the ZIP file to a folder (e.g., C:\\BiometricUtility\\)</li>
                      <li>Run the executable as Administrator</li>
                      <li>Configure the device connection settings</li>
                      <li>Test the connection to ensure data can be retrieved</li>
                      <li>Set up the sync schedule as per your requirements</li>
                    </ol>
                  </AlertDescription>
                </Alert>
                
                <div className="flex gap-3">
                  <Button variant="outline" className="flex items-center gap-2">
                    <Download className="w-4 h-4" />
                    Download Utility App
                  </Button>
                  <Button variant="outline" className="flex items-center gap-2">
                    <FileText className="w-4 h-4" />
                    User Manual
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
                      <li>Set the task name as "Biometric Sync - {directDeviceForm.biometricProvider} {directDeviceForm.modelName}"</li>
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
                onClick={() => setLocation("/biometric-device-integration")}
              >
                Cancel
              </Button>
              
              <Button 
                variant="outline"
                onClick={handleSaveDraft}
              >
                Save Draft
              </Button>
              
              {currentStep < 3 ? (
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