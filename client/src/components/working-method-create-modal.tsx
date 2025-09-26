import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { Trash2, Plus } from "lucide-react";

// Working method types
const workingMethodTypes = [
  "WFH",
  "Remote", 
  "Project site",
  "Hybrid",
  "On field",
  "Workplace",
  "Deemed"
];

const dayOptions = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const instanceOptions = ["First", "Second", "Third", "Fourth", "Fifth", "All"];
const workingTypeOptions = ["WFH", "In Office"];

// Validation schema
const workingMethodSchema = z.object({
  name: z
    .string()
    .min(3, "Name must be at least 3 characters")
    .max(30, "Name must not exceed 30 characters")
    .regex(/^[a-zA-Z0-9\s]+$/, "Name cannot contain special characters"),
  type: z.string().min(1, "Type is required"),
  description: z
    .string()
    .max(200, "Description must not exceed 200 characters")
    .optional(),
  requiresApproval: z.boolean(),
  allowEmployeeChoice: z.boolean().optional(),
  minimumOfficeDays: z.string().optional(),
}).refine((data) => {
  // Validate minimum office days for hybrid type
  if (data.type === "Hybrid" && data.allowEmployeeChoice === true && data.minimumOfficeDays) {
    const days = parseInt(data.minimumOfficeDays);
    if (isNaN(days) || days < 1 || days > 6) return false;
  }
  return true;
}, {
  message: "Minimum office days must be a whole number between 1-6",
});

type WorkingMethodFormData = z.infer<typeof workingMethodSchema>;

interface HybridConfigRow {
  id: string;
  days: string[];
  instances: string[];
  workingType: string;
  comment: string;
}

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
  editingItem?: WorkingMethod | null;
}

export default function CreateWorkingMethodModal({ isOpen, onClose, editingItem }: Props) {
  const { toast } = useToast();
  const { orgAuth } = useAuth();
  const queryClient = useQueryClient();
  
  const [hybridConfigRows, setHybridConfigRows] = useState<HybridConfigRow[]>([]);
  const [currentRow, setCurrentRow] = useState({
    days: [] as string[],
    instances: [] as string[],
    workingType: "",
  });

  // Get existing items for uniqueness validation
  const { data: existingItems = [] } = useQuery({
    queryKey: ["/api/working-methods"],
    retry: false,
  });

  const form = useForm<WorkingMethodFormData>({
    resolver: zodResolver(workingMethodSchema),
    defaultValues: {
      name: "",
      type: "",
      description: "",
      requiresApproval: false,
      allowEmployeeChoice: false,
      minimumOfficeDays: "",
    },
  });

  const selectedType = form.watch("type");
  const allowEmployeeChoice = form.watch("allowEmployeeChoice");

  // Auto-generate comment for hybrid configuration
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

  // Handle adding hybrid configuration row
  const handleAddHybridRow = () => {
    if (currentRow.days.length === 0 || currentRow.instances.length === 0) {
      toast({
        title: "Validation Error",
        description: "Please select day and instance before adding.",
        variant: "destructive",
      });
      return;
    }

    const workingType = "In Office"; // Always "In Office" when employee choice is disabled
    const comment = generateComment(currentRow.days, currentRow.instances, workingType);
    const newRow: HybridConfigRow = {
      id: Date.now().toString(),
      days: [...currentRow.days],
      instances: [...currentRow.instances],
      workingType,
      comment,
    };

    setHybridConfigRows([...hybridConfigRows, newRow]);
    setCurrentRow({ days: [], instances: [], workingType: "" });
  };

  // Handle removing hybrid configuration row
  const handleRemoveHybridRow = (id: string) => {
    setHybridConfigRows(hybridConfigRows.filter(row => row.id !== id));
  };

  // Handle day selection for hybrid config
  const handleDaySelection = (day: string) => {
    const newDays = currentRow.days.includes(day)
      ? currentRow.days.filter(d => d !== day)
      : [...currentRow.days, day];
    setCurrentRow({ ...currentRow, days: newDays });
  };

  // Handle instance selection for hybrid config with mutual exclusion logic
  const handleInstanceSelection = (instance: string) => {
    let newInstances: string[];
    
    if (instance === "All") {
      // If "All" is selected, clear all other selections
      if (currentRow.instances.includes("All")) {
        newInstances = []; // Deselect "All"
      } else {
        newInstances = ["All"]; // Select only "All", clear others
      }
    } else {
      // If any specific instance is selected, remove "All" if it was selected
      const currentWithoutAll = currentRow.instances.filter(i => i !== "All");
      
      if (currentWithoutAll.includes(instance)) {
        newInstances = currentWithoutAll.filter(i => i !== instance); // Remove the instance
      } else {
        newInstances = [...currentWithoutAll, instance]; // Add the instance
      }
    }
    
    setCurrentRow({ ...currentRow, instances: newInstances });
  };

  // Populate form when editing or reset when creating
  useEffect(() => {
    if (isOpen) {
      if (editingItem) {
        // Handle both camelCase (frontend) and snake_case (backend) field names
        const hybridConfig = editingItem.hybridConfig || (editingItem as any).hybrid_config;
        
        form.reset({
          name: editingItem.name,
          type: editingItem.type,
          description: editingItem.description || "",
          requiresApproval: (editingItem as any).requires_approval ?? editingItem.requiresApproval ?? false,
          allowEmployeeChoice: hybridConfig?.allowEmployeeChoice || false,
          minimumOfficeDays: hybridConfig?.minimumOfficeDays?.toString() || "",
        });
        
        if (hybridConfig?.monthlyConfig) {
          const configRows = hybridConfig.monthlyConfig.map((config: any, index: number) => ({
            id: index.toString(),
            days: config.days,
            instances: config.instances,
            workingType: config.workingType,
            comment: config.comment,
          }));
          setHybridConfigRows(configRows);
        } else {
          setHybridConfigRows([]);
        }
        setCurrentRow({ days: [], instances: [], workingType: "" });
      } else {
        // Reset form for new creation
        form.reset({
          name: "",
          type: "",
          description: "",
          requiresApproval: false,
          allowEmployeeChoice: false,
          minimumOfficeDays: "",
        });
        setHybridConfigRows([]);
        setCurrentRow({ days: [], instances: [], workingType: "" });
      }
    }
  }, [editingItem, isOpen, form]);

  // Create/Update mutation
  const mutation = useMutation({
    mutationFn: async (data: WorkingMethodFormData) => {
      // Check name uniqueness (case-insensitive)
      const isDuplicate = (existingItems as WorkingMethod[]).some((item: WorkingMethod) => 
        item.name.toLowerCase() === data.name.toLowerCase() && 
        (!editingItem || item.id !== editingItem.id)
      );
      
      if (isDuplicate) {
        throw new Error("Name must be unique. This name already exists.");
      }

      // Validate hybrid configuration if type is Hybrid and allowEmployeeChoice is false
      if (data.type === "Hybrid" && data.allowEmployeeChoice === false && hybridConfigRows.length === 0) {
        throw new Error("At least one hybrid configuration rule must be added for Hybrid type when employees cannot choose their office days.");
      }

      const payload = {
        organizationId: parseInt(orgAuth?.orgId),
        name: data.name,
        type: data.type,
        description: data.description || "",
        requiresApproval: data.requiresApproval,
        isActive: true,
        hybridConfig: data.type === "Hybrid" ? {
          allowEmployeeChoice: data.allowEmployeeChoice,
          minimumOfficeDays: data.allowEmployeeChoice && data.minimumOfficeDays ? parseInt(data.minimumOfficeDays) : undefined,
          monthlyConfig: !data.allowEmployeeChoice ? hybridConfigRows.map(row => ({
            days: row.days,
            instances: row.instances,
            workingType: row.workingType,
            comment: row.comment,
          })) : undefined,
        } : undefined,
      };

      const url = editingItem ? `/api/working-methods/${editingItem.id}` : "/api/working-methods";
      const method = editingItem ? "PUT" : "POST";

      const { apiRequest } = await import("@/lib/queryClient");
      const response = await apiRequest(method, url, payload);

      if (!response.ok) {
        const error = await response.text();
        throw new Error(error || "Failed to save working method");
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/working-methods"] });
      toast({
        title: "Success",
        description: `Working method ${editingItem ? "updated" : "created"} successfully`,
      });
      
      // Reset form and state after successful creation (not for edit)
      if (!editingItem) {
        form.reset({
          name: "",
          type: "",
          description: "",
          requiresApproval: false,
          allowEmployeeChoice: false,
          minimumOfficeDays: "",
        });
        setHybridConfigRows([]);
        setCurrentRow({ days: [], instances: [], workingType: "" });
      }
      
      onClose();
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: WorkingMethodFormData) => {
    mutation.mutate(data);
  };

  const handleClear = () => {
    if (editingItem) {
      // Edit mode: reload last saved data
      form.reset({
        name: editingItem.name,
        type: editingItem.type,
        description: editingItem.description || "",
        requiresApproval: editingItem.requiresApproval,
        allowEmployeeChoice: editingItem.hybridConfig?.allowEmployeeChoice || false,
        minimumOfficeDays: editingItem.hybridConfig?.minimumOfficeDays?.toString() || "",
      });
      
      if (editingItem.hybridConfig?.monthlyConfig) {
        const configRows = editingItem.hybridConfig.monthlyConfig.map((config, index) => ({
          id: index.toString(),
          days: config.days,
          instances: config.instances,
          workingType: config.workingType,
          comment: config.comment,
        }));
        setHybridConfigRows(configRows);
      }
    } else {
      // Create mode: reset to defaults
      form.reset({
        name: "",
        type: "",
        description: "",
        requiresApproval: false,
        allowEmployeeChoice: false,
        minimumOfficeDays: "",
      });
      setHybridConfigRows([]);
      setCurrentRow({ days: [], instances: [], workingType: "" });
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {editingItem ? "Edit Working Method" : "Create Working Method"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          {/* Name */}
          <div className="space-y-2">
            <Label htmlFor="name">
              Name <span className="text-red-500">*</span>
            </Label>
            <Input
              id="name"
              {...form.register("name")}
              placeholder="Enter working method name (3-30 characters, no special characters)"
            />
            {form.formState.errors.name && (
              <p className="text-sm text-red-500">{form.formState.errors.name.message}</p>
            )}
          </div>

          {/* Type */}
          <div className="space-y-2">
            <Label htmlFor="type">
              Type <span className="text-red-500">*</span>
            </Label>
            <Select 
              value={selectedType} 
              onValueChange={(value) => {
                form.setValue("type", value);
                // Reset hybrid-specific fields when type changes
                if (value !== "Hybrid") {
                  form.setValue("allowEmployeeChoice", false);
                  form.setValue("minimumOfficeDays", "");
                  setHybridConfigRows([]);
                  setCurrentRow({ days: [], instances: [], workingType: "" });
                }
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select working method type" />
              </SelectTrigger>
              <SelectContent>
                {workingMethodTypes.map((type) => (
                  <SelectItem key={type} value={type}>
                    {type}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {form.formState.errors.type && (
              <p className="text-sm text-red-500">{form.formState.errors.type.message}</p>
            )}
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="description">
              Description
            </Label>
            <Textarea
              id="description"
              {...form.register("description")}
              placeholder="Enter description (max 200 characters)"
              rows={3}
            />
            {form.formState.errors.description && (
              <p className="text-sm text-red-500">{form.formState.errors.description.message}</p>
            )}
          </div>

          {/* Requires Approval */}
          <div className="space-y-2">
            <Label>
              Requires Approval? <span className="text-red-500">*</span>
            </Label>
            <RadioGroup
              value={form.watch("requiresApproval") ? "yes" : "no"}
              onValueChange={(value) => form.setValue("requiresApproval", value === "yes")}
              className="flex space-x-6"
            >
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="yes" id="approval-yes" />
                <Label htmlFor="approval-yes">Yes</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="no" id="approval-no" />
                <Label htmlFor="approval-no">No</Label>
              </div>
            </RadioGroup>
          </div>

          {/* Hybrid Configuration */}
          {selectedType === "Hybrid" && (
            <div className="space-y-4 p-4 border border-gray-200 rounded-lg bg-gray-50">
              <h3 className="text-lg font-medium text-gray-900">Hybrid Configuration</h3>
              
              {/* Allow employees to choose their in-office days */}
              <div className="space-y-2">
                <Label>
                  Allow employees to choose their in-office days? <span className="text-red-500">*</span>
                </Label>
                <RadioGroup
                  value={allowEmployeeChoice ? "yes" : "no"}
                  onValueChange={(value) => {
                    form.setValue("allowEmployeeChoice", value === "yes");
                    if (value === "yes") {
                      setHybridConfigRows([]);
                      setCurrentRow({ days: [], instances: [], workingType: "" });
                    } else {
                      form.setValue("minimumOfficeDays", "");
                    }
                  }}
                  className="flex space-x-6"
                >
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="yes" id="choice-yes" />
                    <Label htmlFor="choice-yes">Yes</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="no" id="choice-no" />
                    <Label htmlFor="choice-no">No</Label>
                  </div>
                </RadioGroup>
              </div>

              {/* Minimum in-office days (if allowEmployeeChoice = Yes) */}
              {allowEmployeeChoice && (
                <div className="space-y-2">
                  <Label htmlFor="minimumOfficeDays">
                    Minimum in-office days (weekly) <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="minimumOfficeDays"
                    {...form.register("minimumOfficeDays")}
                    placeholder="Enter number between 1-6"
                    type="number"
                    min="1"
                    max="6"
                  />
                  {form.formState.errors.minimumOfficeDays && (
                    <p className="text-sm text-red-500">{form.formState.errors.minimumOfficeDays.message}</p>
                  )}
                </div>
              )}

              {/* Monthly configuration (if allowEmployeeChoice = No) */}
              {!allowEmployeeChoice && (
                <div className="space-y-4">
                  <Label>Monthly Configuration <span className="text-red-500">*</span></Label>
                  
                  {/* Informational message */}
                  <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                    <p className="text-sm text-blue-800">
                      <strong>Note:</strong> You will be configuring office days only. All other working days will be considered work from home by default.
                    </p>
                  </div>
                  
                  {/* Add configuration form */}
                  <div className="p-4 border border-gray-300 rounded-lg bg-white space-y-4">
                    <h4 className="font-medium text-gray-900">Add Configuration Rule</h4>
                    
                    {/* Select days */}
                    <div className="space-y-2">
                      <Label>Select day <span className="text-red-500">*</span></Label>
                      <div className="grid grid-cols-4 gap-2">
                        {dayOptions.map((day) => (
                          <div key={day} className="flex items-center space-x-2">
                            <Checkbox
                              id={`day-${day}`}
                              checked={currentRow.days.includes(day)}
                              onCheckedChange={() => handleDaySelection(day)}
                            />
                            <Label htmlFor={`day-${day}`} className="text-sm">{day}</Label>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Day instance */}
                    <div className="space-y-2">
                      <Label>Day instance <span className="text-red-500">*</span></Label>
                      <div className="grid grid-cols-3 gap-2">
                        {instanceOptions.map((instance) => (
                          <div key={instance} className="flex items-center space-x-2">
                            <Checkbox
                              id={`instance-${instance}`}
                              checked={currentRow.instances.includes(instance)}
                              onCheckedChange={() => handleInstanceSelection(instance)}
                            />
                            <Label htmlFor={`instance-${instance}`} className="text-sm">{instance}</Label>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Working type - automatically set to "In Office" when employee choice is disabled */}
                    <div className="space-y-2">
                      <Label>Working type</Label>
                      <div className="p-3 bg-gray-50 border border-gray-200 rounded-lg">
                        <p className="text-sm text-gray-700">
                          <span className="font-medium">In Office</span> - Since employees cannot choose their office days, you are configuring office days only.
                        </p>
                      </div>
                    </div>

                    {/* Auto-generated comment preview */}
                    {currentRow.days.length > 0 && currentRow.instances.length > 0 && (
                      <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                        <Label className="text-sm font-medium text-blue-900">Comment Preview:</Label>
                        <p className="text-sm text-blue-700 mt-1">
                          {generateComment(currentRow.days, currentRow.instances, "In Office")}
                        </p>
                      </div>
                    )}

                    <Button
                      type="button"
                      onClick={handleAddHybridRow}
                      className="flex items-center gap-2 bg-green-600 hover:bg-green-700"
                    >
                      <Plus className="h-4 w-4" />
                      Add
                    </Button>
                  </div>

                  {/* Configuration rules table */}
                  {hybridConfigRows.length > 0 && (
                    <div className="space-y-2">
                      <Label>Configuration Rules</Label>
                      <div className="border border-gray-200 rounded-lg overflow-hidden">
                        <table className="w-full">
                          <thead className="bg-gray-50">
                            <tr>
                              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Days</th>
                              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Instances</th>
                              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Working Type</th>
                              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Comment</th>
                              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Action</th>
                            </tr>
                          </thead>
                          <tbody className="bg-white divide-y divide-gray-200">
                            {hybridConfigRows.map((row) => (
                              <tr key={row.id}>
                                <td className="px-4 py-2 text-sm text-gray-900">{row.days.join(", ")}</td>
                                <td className="px-4 py-2 text-sm text-gray-900">{row.instances.join(", ")}</td>
                                <td className="px-4 py-2 text-sm text-gray-900">{row.workingType}</td>
                                <td className="px-4 py-2 text-sm text-gray-900">{row.comment}</td>
                                <td className="px-4 py-2">
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveHybridRow(row.id)}
                                    className="text-red-600 hover:text-red-900"
                                    title="Delete"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Form Actions */}
          <div className="flex justify-end gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={handleClear}
            >
              Clear
            </Button>
            <Button
              type="submit"
              disabled={mutation.isPending}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {mutation.isPending ? "Saving..." : "Save"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}