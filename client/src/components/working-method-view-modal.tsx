import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";

interface WorkingMethod {
  id: number;
  name: string;
  type: string;
  description: string;
  requiresApproval?: boolean;
  requires_approval?: boolean; // Backend field name
  isActive?: boolean;
  is_active?: boolean; // Backend field name
  hybridConfig?: {
    allowEmployeeChoice: boolean;
    minimumOfficeDays?: number;
    monthlyConfig?: Array<{
      days: string[];
      instances: string[];
      workingType: string;
      comment: string;
    }>;
  };
  hybrid_config?: { // Backend field name
    allowEmployeeChoice: boolean;
    minimumOfficeDays?: number;
    monthlyConfig?: Array<{
      days: string[];
      instances: string[];
      workingType: string;
      comment: string;
    }>;
  };
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  workingMethod: WorkingMethod | null;
}

export default function ViewWorkingMethodModal({ isOpen, onClose, workingMethod }: Props) {
  if (!workingMethod) return null;

  // Handle both camelCase (frontend) and snake_case (backend) field names
  const hybridConfig = workingMethod.hybridConfig || (workingMethod as any).hybrid_config;
  const requiresApproval = (workingMethod as any).requires_approval ?? workingMethod.requiresApproval ?? false;

  // Generate improved comment for display (same logic as in create modal)
  const generateComment = (days: string[], instances: string[], workingType: string) => {
    if (days.length === 0 || instances.length === 0 || !workingType) return "";
    
    let dayText = "";
    if (days.length === 7) {
      dayText = "every day";
    } else if (days.length === 1) {
      dayText = `${days[0]}s`;
    } else {
      const lastDay = days[days.length - 1];
      const otherDays = days.slice(0, -1);
      dayText = `${otherDays.join(", ")} and ${lastDay}`;
    }
    
    let instanceText = "";
    if (instances.includes("All")) {
      instanceText = "All ";
    } else {
      if (instances.length === 1) {
        instanceText = `The ${instances[0].toLowerCase()} `;
      } else {
        const lastInstance = instances[instances.length - 1];
        const otherInstances = instances.slice(0, -1);
        instanceText = `The ${otherInstances.join(", ").toLowerCase()} and ${lastInstance.toLowerCase()} `;
      }
    }
    
    const workingTypeText = workingType === "In Office" ? "in office" : "work from home";
    
    if (instances.includes("All")) {
      return `All ${dayText} of the month are ${workingTypeText}.`;
    } else {
      return `${instanceText}${dayText} of the month are ${workingTypeText}.`;
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold">
            View Working Method Details
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Basic Information */}
          <div className="space-y-4">
            <h3 className="text-lg font-medium text-gray-900 border-b pb-2">Basic Information</h3>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-gray-700">Name</label>
                <p className="text-sm text-gray-900 mt-1">{workingMethod.name}</p>
              </div>
              
              <div>
                <label className="text-sm font-medium text-gray-700">Type</label>
                <p className="text-sm text-gray-900 mt-1">
                  <Badge variant="secondary">{workingMethod.type}</Badge>
                </p>
              </div>
            </div>
            
            <div>
              <label className="text-sm font-medium text-gray-700">Description</label>
              <p className="text-sm text-gray-900 mt-1">
                {workingMethod.description || "No description provided"}
              </p>
            </div>
            
            <div>
              <label className="text-sm font-medium text-gray-700">Requires Approval</label>
              <p className="text-sm text-gray-900 mt-1">
                <Badge variant={requiresApproval ? "default" : "secondary"}>
                  {requiresApproval ? "Yes" : "No"}
                </Badge>
              </p>
            </div>
          </div>

          {/* Hybrid Configuration */}
          {workingMethod.type === "Hybrid" && hybridConfig && (
            <div className="space-y-4">
              <h3 className="text-lg font-medium text-gray-900 border-b pb-2">Hybrid Configuration</h3>
              
              <div>
                <label className="text-sm font-medium text-gray-700">Allow employees to choose their office days</label>
                <p className="text-sm text-gray-900 mt-1">
                  <Badge variant={hybridConfig.allowEmployeeChoice ? "default" : "secondary"}>
                    {hybridConfig.allowEmployeeChoice ? "Yes" : "No"}
                  </Badge>
                </p>
              </div>

              {/* If employees can choose - show minimum office days */}
              {hybridConfig.allowEmployeeChoice && hybridConfig.minimumOfficeDays && (
                <div>
                  <label className="text-sm font-medium text-gray-700">Minimum office days (weekly)</label>
                  <p className="text-sm text-gray-900 mt-1">
                    <Badge variant="outline">{hybridConfig.minimumOfficeDays} days</Badge>
                  </p>
                </div>
              )}

              {/* If employees cannot choose - show monthly configuration */}
              {!hybridConfig.allowEmployeeChoice && hybridConfig.monthlyConfig && (
                <div>
                  <label className="text-sm font-medium text-gray-700">Monthly Configuration Rules</label>
                  <div className="mt-2 space-y-3">
                    {hybridConfig.monthlyConfig.map((config: any, index: number) => (
                      <div key={index} className="p-3 border border-gray-200 rounded-lg bg-gray-50">
                        <div className="grid grid-cols-2 gap-4 text-sm">
                          <div>
                            <span className="font-medium text-gray-700">Days:</span>
                            <div className="mt-1 flex flex-wrap gap-1">
                              {config.days.map((day: string, dayIndex: number) => (
                                <Badge key={dayIndex} variant="outline" className="text-xs">
                                  {day}
                                </Badge>
                              ))}
                            </div>
                          </div>
                          
                          <div>
                            <span className="font-medium text-gray-700">Instances:</span>
                            <div className="mt-1 flex flex-wrap gap-1">
                              {config.instances.map((instance: string, instanceIndex: number) => (
                                <Badge key={instanceIndex} variant="outline" className="text-xs">
                                  {instance}
                                </Badge>
                              ))}
                            </div>
                          </div>
                          
                          <div>
                            <span className="font-medium text-gray-700">Working Type:</span>
                            <p className="mt-1">
                              <Badge variant={config.workingType === "In Office" ? "default" : "secondary"} className="text-xs">
                                {config.workingType}
                              </Badge>
                            </p>
                          </div>
                          
                          <div>
                            <span className="font-medium text-gray-700">Comment:</span>
                            <p className="mt-1 text-gray-600 text-xs">
                              {generateComment(config.days, config.instances, config.workingType) || config.comment || "No comment"}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Information note */}
              {!hybridConfig.allowEmployeeChoice && (
                <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                  <p className="text-sm text-blue-800">
                    <strong>Note:</strong> Office days are configured above. All other working days will be work from home by default.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}