import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { Mail, MessageSquare, Phone, Bell, CheckCircle, ArrowLeft } from "lucide-react";
import { SiWhatsapp } from "react-icons/si";
import { useLocation } from "wouter";

interface CommunicationChannel {
  id: number;
  organizationId: number;
  email: boolean;
  whatsapp: boolean;
  sms: boolean;
  inApp: boolean;
  isActive: boolean;
}

interface CommunicationToggleState {
  email: boolean;
  whatsapp: boolean;
  sms: boolean;
  inApp: boolean;
}

interface BackendIntegrations {
  whatsappConfigured: boolean;
  smsConfigured: boolean;
}

export default function CommunicationPage() {
  const { toast } = useToast();
  const { orgAuth } = useAuth();
  const queryClient = useQueryClient();
  const [, navigate] = useLocation();

  // State for current toggle values
  const [toggleStates, setToggleStates] = useState<CommunicationToggleState>({
    email: false,
    whatsapp: false,
    sms: false,
    inApp: false,
  });

  // State for last saved values (for Clear functionality)
  const [savedStates, setSavedStates] = useState<CommunicationToggleState>({
    email: false,
    whatsapp: false,
    sms: false,
    inApp: false,
  });

  // Track if changes have been made
  const [hasChanges, setHasChanges] = useState(false);

  // Fetch communication channels data
  const { data: communicationData, isLoading } = useQuery({
    queryKey: ["/api/communication-channels"],
    retry: false,
  });

  // Mock backend integrations check (in real implementation, this would come from backend)
  const backendIntegrations: BackendIntegrations = {
    whatsappConfigured: true, // This would be from backend integration status
    smsConfigured: false,     // This would be from backend integration status
  };

  // Update states when data is fetched
  useEffect(() => {
    if (communicationData && typeof communicationData === 'object' && 'id' in communicationData) {
      const channel = communicationData as CommunicationChannel;
      const newStates = {
        email: channel.email,
        whatsapp: channel.whatsapp,
        sms: channel.sms,
        inApp: (channel as any).in_app, // API returns in_app, convert to camelCase
      };
      console.log("🔍 Loading communication data:", channel, "-> states:", newStates);
      setToggleStates(newStates);
      setSavedStates(newStates);
      setHasChanges(false);
    } else {
      console.log("🔍 No communication data found, using defaults");
      // Set default values when no data exists
      const defaultStates = {
        email: false,
        whatsapp: false,
        sms: false,
        inApp: false,
      };
      setToggleStates(defaultStates);
      setSavedStates(defaultStates);
      setHasChanges(false);
    }
  }, [communicationData]);

  // Check for changes whenever toggle states change
  useEffect(() => {
    const changed = 
      toggleStates.email !== savedStates.email ||
      toggleStates.whatsapp !== savedStates.whatsapp ||
      toggleStates.sms !== savedStates.sms ||
      toggleStates.inApp !== savedStates.inApp;
    setHasChanges(changed);
  }, [toggleStates, savedStates]);

  // Save mutation
  const saveMutation = useMutation({
    mutationFn: async (states: CommunicationToggleState) => {
      const payload = {
        organizationId: parseInt(orgAuth?.orgId || "0"),
        email: states.email,
        whatsapp: states.whatsapp,
        sms: states.sms,
        inApp: states.inApp,
      };

      const { apiRequest } = await import("@/lib/queryClient");
      const response = await apiRequest("PUT", "/api/communication-channels", payload);

      if (!response.ok) {
        const error = await response.text();
        throw new Error(error || "Failed to save communication settings");
      }

      return response.json();
    },
    onSuccess: (data) => {
      // Update saved states to current toggle states
      setSavedStates({ ...toggleStates });
      setHasChanges(false);
      
      queryClient.invalidateQueries({ queryKey: ["/api/communication-channels"] });
      
      toast({
        title: "Success",
        description: "Communication settings saved successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Handle toggle change
  const handleToggleChange = (type: keyof CommunicationToggleState, value: boolean) => {
    setToggleStates(prev => ({
      ...prev,
      [type]: value
    }));
  };

  // Handle Save button click
  const handleSave = () => {
    if (!hasChanges) return;
    saveMutation.mutate(toggleStates);
  };

  // Handle Clear button click
  const handleClear = () => {
    setToggleStates({ ...savedStates });
    setHasChanges(false);
  };

  // Communication type configurations
  const communicationTypes = [
    {
      id: "email",
      title: "Email",
      description: "Send notifications via email",
      icon: Mail,
      enabled: toggleStates.email,
      visible: true,
      color: "bg-blue-500",
    },
    {
      id: "inApp",
      title: "In-App",
      description: "Show notifications within the application",
      icon: Bell,
      enabled: toggleStates.inApp,
      visible: true,
      color: "bg-purple-500",
    },
    {
      id: "whatsapp",
      title: "WhatsApp",
      description: "Send notifications via WhatsApp",
      icon: SiWhatsapp,
      enabled: toggleStates.whatsapp,
      visible: backendIntegrations.whatsappConfigured, // Hidden unless backend integration complete
      color: "bg-green-500",
    },
    {
      id: "sms",
      title: "SMS",
      description: "Send notifications via text message",
      icon: Phone,
      enabled: toggleStates.sms,
      visible: backendIntegrations.smsConfigured, // Hidden unless backend integration complete
      color: "bg-orange-500",
    },
  ];

  // Filter visible communication types
  const visibleCommunicationTypes = communicationTypes.filter(type => type.visible);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-300 rounded w-1/4 mb-4"></div>
          <div className="h-4 bg-gray-300 rounded w-1/2 mb-6"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-48 bg-gray-300 rounded-lg"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6 px-4 sm:px-0">
      {/* Header */}
      <div className="flex flex-col space-y-4">
        <div className="flex items-center gap-4">
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={() => navigate("/configuration")}
            className="text-gray-600 hover:text-gray-900"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            <span className="hidden sm:inline">Back to Configuration</span>
            <span className="sm:hidden">Back</span>
          </Button>
        </div>
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold text-gray-900">Communication</h1>
          <p className="text-sm text-gray-600 mt-1">
            Configure notification channels for your organization
          </p>
        </div>

        {/* Status indicator */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle className="h-5 w-5 text-green-500" />
            <span className="text-sm text-gray-600">
              {visibleCommunicationTypes.length} communication types available
            </span>
          </div>
          {hasChanges && (
            <Badge variant="outline" className="border-orange-200 text-orange-800 bg-orange-50">
              Unsaved Changes
            </Badge>
          )}
        </div>
      </div>

      {/* Communication Type Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {visibleCommunicationTypes.map((type) => {
          const IconComponent = type.icon;
          return (
            <Card key={type.id} className={`transition-all duration-200 ${
              type.enabled 
                ? 'border-blue-200 bg-blue-50 shadow-md' 
                : 'border-gray-200 bg-white hover:shadow-sm'
            }`}>
              <CardHeader className="pb-4">
                <div className="flex items-center justify-between">
                  <div className={`p-3 rounded-lg ${type.color} text-white`}>
                    <IconComponent className="h-6 w-6" />
                  </div>
                  <Switch
                    checked={type.enabled}
                    onCheckedChange={(checked) => 
                      handleToggleChange(type.id as keyof CommunicationToggleState, checked)
                    }
                    disabled={saveMutation.isPending}
                  />
                </div>
                <CardTitle className="text-lg font-semibold text-gray-900">
                  {type.title}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-gray-600 mb-4">
                  {type.description}
                </p>
                <div className="flex items-center gap-2">
                  <div className={`w-2 h-2 rounded-full ${
                    type.enabled ? 'bg-green-500' : 'bg-gray-300'
                  }`}></div>
                  <span className={`text-xs font-medium ${
                    type.enabled ? 'text-green-700' : 'text-gray-500'
                  }`}>
                    {type.enabled ? 'Enabled' : 'Disabled'}
                  </span>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Action Buttons */}
      <div className="flex flex-col sm:flex-row justify-end gap-3 pt-4 border-t border-gray-200">
        <Button
          variant="outline"
          onClick={handleClear}
          disabled={!hasChanges || saveMutation.isPending}
          className="text-gray-600 border-gray-300 order-2 sm:order-1"
        >
          Clear
        </Button>
        <Button
          onClick={handleSave}
          disabled={!hasChanges || saveMutation.isPending}
          className="bg-blue-600 hover:bg-blue-700 text-white order-1 sm:order-2"
        >
          {saveMutation.isPending ? "Saving..." : "Save"}
        </Button>
      </div>


    </div>
  );
}