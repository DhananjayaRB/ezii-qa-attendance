import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";

// Break Management validation schema based on your requirements
const breakSchema = z.object({
  name: z
    .string()
    .min(1, "Name is required")
    .max(100, "Name must not exceed 100 characters")
    .regex(/^[a-zA-Z0-9\s\-_]+$/, "Name can only contain letters, numbers, spaces, hyphens and underscores"),
  type: z.enum(["fixed", "flexible"], {
    required_error: "Type is required",
  }),
  startTime: z.string().optional(),
  endTime: z.string().optional(),
  duration: z.string().optional(),
}).refine((data) => {
  // Conditional validation based on type
  if (data.type === "fixed") {
    if (!data.startTime || !data.endTime) return false;
    
    // Validate that end time is after start time
    const parseTime = (timeStr: string) => {
      try {
        const [time, period] = timeStr.split(' ');
        if (!time || !period) return 0;
        const [hours, minutes] = time.split(':').map(Number);
        const adjustedHours = period === 'PM' && hours !== 12 ? hours + 12 : 
                             period === 'AM' && hours === 12 ? 0 : hours;
        return adjustedHours * 60 + minutes;
      } catch (e) {
        return 0;
      }
    };
    
    const startMinutes = parseTime(data.startTime);
    const endMinutes = parseTime(data.endTime);
    
    // Allow equal times temporarily to help with form state
    if (endMinutes < startMinutes) return false;
  }
  
  if (data.type === "flexible") {
    if (!data.duration) return false;
    const durationNum = parseInt(data.duration);
    if (isNaN(durationNum) || durationNum <= 0 || !Number.isInteger(durationNum)) return false;
  }
  
  return true;
}, {
  message: "For fixed breaks: start and end times are required, and end time must be after start time. For flexible breaks: duration is required and must be a positive number.",
});

type BreakFormData = z.infer<typeof breakSchema>;

interface BreakItem {
  id: number;
  name: string;
  type: string;
  startTime?: string;
  endTime?: string;
  duration: string;
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  editingItem?: BreakItem | null;
}

// Convert 24-hour time to 12-hour format
const formatTimeTo12Hour = (time: string): string => {
  if (!time) return "";
  const [hours, minutes] = time.split(':');
  const hour = parseInt(hours);
  const ampm = hour >= 12 ? 'PM' : 'AM';
  const hour12 = hour % 12 || 12;
  return `${hour12}:${minutes} ${ampm}`;
};

// Convert 12-hour time to 24-hour format
const formatTimeTo24Hour = (time: string): string => {
  if (!time) return "";
  const [timePart, period] = time.split(' ');
  const [hours, minutes] = timePart.split(':');
  let hour = parseInt(hours);
  if (period === 'PM' && hour !== 12) hour += 12;
  if (period === 'AM' && hour === 12) hour = 0;
  return `${hour.toString().padStart(2, '0')}:${minutes}`;
};

// Function to calculate duration from start and end time
const calculateDuration = (startTime: string, endTime: string): number => {
  if (!startTime || !endTime) return 0;
  
  const parseTime = (timeStr: string) => {
    const [time, period] = timeStr.split(' ');
    const [hours, minutes] = time.split(':').map(Number);
    const adjustedHours = period === 'PM' && hours !== 12 ? hours + 12 : 
                         period === 'AM' && hours === 12 ? 0 : hours;
    return adjustedHours * 60 + minutes;
  };
  
  const startMinutes = parseTime(startTime);
  const endMinutes = parseTime(endTime);
  
  return endMinutes > startMinutes ? endMinutes - startMinutes : 
         (24 * 60) - startMinutes + endMinutes; // Handle overnight breaks
};

export default function CreateBreakModal({ isOpen, onClose, editingItem }: Props) {
  const { toast } = useToast();
  const { orgAuth } = useAuth();
  const queryClient = useQueryClient();
  const [calculatedDuration, setCalculatedDuration] = useState<number>(0);

  // Get existing items for uniqueness validation
  const { data: existingItems = [] } = useQuery({
    queryKey: ["/api/break-management"],
    retry: false,
  });

  const form = useForm<BreakFormData>({
    resolver: zodResolver(breakSchema),
    defaultValues: {
      name: "",
      type: "fixed",
      startTime: "",
      endTime: "",
      duration: "",
    },
  });

  const selectedType = form.watch("type");
  const startTime = form.watch("startTime");
  const endTime = form.watch("endTime");

  // Auto-calculate duration for fixed type
  useEffect(() => {
    if (selectedType === "fixed" && startTime && endTime) {
      const duration = calculateDuration(startTime, endTime);
      setCalculatedDuration(duration);
      form.setValue("duration", duration.toString());
      // Trigger validation after auto-calculation
      form.trigger("duration");
    }
  }, [selectedType, startTime, endTime, form]);

  // Handle type switching during editing
  useEffect(() => {
    if (selectedType === "flexible") {
      // When switching to flexible, clear time fields and ensure duration is ready for input
      if (editingItem && editingItem.type === "fixed") {
        // Switching from fixed to flexible during edit
        form.setValue("startTime", "");
        form.setValue("endTime", "");
        form.setValue("duration", editingItem.duration || "");
      } else if (!editingItem) {
        // New flexible break
        setCalculatedDuration(0);
        form.setValue("duration", "");
      }
    } else if (selectedType === "fixed") {
      // When switching to fixed, set default times if empty
      if (editingItem && editingItem.type === "flexible") {
        // Switching from flexible to fixed during edit - set default times
        form.setValue("startTime", "12:00 PM");
        form.setValue("endTime", "01:00 PM");
        form.setValue("duration", "");
        // Force calculate duration and trigger validation
        const duration = calculateDuration("12:00 PM", "01:00 PM");
        setCalculatedDuration(duration);
        form.setValue("duration", duration.toString());
        // Trigger validation after setting values
        setTimeout(() => {
          form.trigger();
        }, 100);
      } else if (!editingItem) {
        // New fixed break - ensure it has default times
        if (!form.getValues("startTime")) {
          form.setValue("startTime", "12:00 PM");
        }
        if (!form.getValues("endTime")) {
          form.setValue("endTime", "01:00 PM");
        }
      }
    }
  }, [selectedType, form, editingItem]);

  // Populate form when editing, reset when creating new
  useEffect(() => {
    if (editingItem) {
      form.reset({
        name: editingItem.name,
        type: editingItem.type as "fixed" | "flexible",
        startTime: editingItem.startTime || "",
        endTime: editingItem.endTime || "",
        duration: editingItem.duration || "",
      });
      
      if (editingItem.type === "fixed" && editingItem.duration) {
        setCalculatedDuration(parseInt(editingItem.duration));
      } else if (editingItem.type === "flexible") {
        // For flexible breaks, ensure duration is properly set and calculated duration is 0
        setCalculatedDuration(0);
      }
    } else if (isOpen) {
      // Only reset when opening modal for new creation
      form.reset({
        name: "",
        type: "fixed",
        startTime: "",
        endTime: "",
        duration: "",
      });
      setCalculatedDuration(0);
    }
  }, [editingItem, isOpen, form]);

  // Create/Update mutation
  const mutation = useMutation({
    mutationFn: async (data: BreakFormData) => {
      // Check name uniqueness (case-insensitive)
      const isDuplicate = (existingItems as BreakItem[]).some((item: BreakItem) => 
        item.name.toLowerCase() === data.name.toLowerCase() && 
        (!editingItem || item.id !== editingItem.id)
      );
      
      if (isDuplicate) {
        throw new Error("Name must be unique. This name already exists.");
      }

      const payload = {
        organizationId: parseInt(orgAuth?.orgId || "1"), // Use authenticated user's organization ID
        name: data.name.trim(),
        type: data.type,
        startTime: data.type === "fixed" ? data.startTime : null,
        endTime: data.type === "fixed" ? data.endTime : null,
        duration: data.type === "fixed" ? calculatedDuration.toString() : data.duration,
      };

      const url = editingItem ? `/api/break-management/${editingItem.id}` : "/api/break-management";
      const method = editingItem ? "PUT" : "POST";

      const response = await apiRequest(method, url, payload);

      if (!response.ok) {
        const error = await response.text();
        throw new Error(error || "Failed to save break configuration");
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/break-management"] });
      toast({
        title: "Success",
        description: `Break ${editingItem ? "updated" : "created"} successfully`,
      });
      // Reset form before closing
      form.reset({
        name: "",
        type: "fixed",
        startTime: "",
        endTime: "",
        duration: "",
      });
      setCalculatedDuration(0);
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

  const onSubmit = (data: BreakFormData) => {
    console.log("Form submitted with data:", data);
    console.log("Form errors:", form.formState.errors);
    mutation.mutate(data);
  };

  const handleClear = () => {
    if (editingItem) {
      // Edit mode: reload last saved data
      form.reset({
        name: editingItem.name,
        type: editingItem.type as "fixed" | "flexible",
        startTime: editingItem.startTime || "",
        endTime: editingItem.endTime || "",
        duration: editingItem.duration || "",
      });
      
      if (editingItem.type === "fixed" && editingItem.duration) {
        setCalculatedDuration(parseInt(editingItem.duration));
      }
    } else {
      // Create mode: reset to defaults
      form.reset({
        name: "",
        type: "fixed",
        startTime: "",
        endTime: "",
        duration: "",
      });
      setCalculatedDuration(0);
    }
  };

  // Check which fields should be visible based on type
  const showTimePickers = selectedType === "fixed";
  const showEditableDuration = selectedType === "flexible";

  const handleClose = () => {
    // Reset form when closing without saving
    form.reset({
      name: "",
      type: "fixed",
      startTime: "",
      endTime: "",
      duration: "",
    });
    setCalculatedDuration(0);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>
            {editingItem ? "Edit Break" : "Create Break"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
          {/* Name Field */}
          <div className="space-y-2">
            <Label htmlFor="name">
              Name <span className="text-red-500">*</span>
            </Label>
            <Input
              id="name"
              {...form.register("name")}
              placeholder="Enter break name (5-30 characters, no special characters)"
            />
            {form.formState.errors.name && (
              <p className="text-sm text-red-500">{form.formState.errors.name.message}</p>
            )}
          </div>

          {/* Type Field */}
          <div className="space-y-2">
            <Label htmlFor="type">
              Type <span className="text-red-500">*</span>
            </Label>
            <Select value={selectedType} onValueChange={(value) => form.setValue("type", value as "fixed" | "flexible")}>
              <SelectTrigger>
                <SelectValue placeholder="Select break type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="fixed">Fixed</SelectItem>
                <SelectItem value="flexible">Flexible</SelectItem>
              </SelectContent>
            </Select>
            {form.formState.errors.type && (
              <p className="text-sm text-red-500">{form.formState.errors.type.message}</p>
            )}
          </div>

          {/* Start Time - Conditional for Fixed type only */}
          {showTimePickers && (
            <div className="space-y-2">
              <Label htmlFor="startTime">
                Start Time <span className="text-red-500">*</span>
              </Label>
              <Input
                id="startTime"
                type="time"
                {...form.register("startTime")}
                className="w-full"
                onChange={(e) => {
                  const time24 = e.target.value;
                  const time12 = formatTimeTo12Hour(time24);
                  form.setValue("startTime", time12);
                }}
                value={formatTimeTo24Hour(form.watch("startTime") || "")}
              />
            </div>
          )}

          {/* End Time - Conditional for Fixed type only */}
          {showTimePickers && (
            <div className="space-y-2">
              <Label htmlFor="endTime">
                End Time <span className="text-red-500">*</span>
              </Label>
              <Input
                id="endTime"
                type="time"
                {...form.register("endTime")}
                className="w-full"
                onChange={(e) => {
                  const time24 = e.target.value;
                  const time12 = formatTimeTo12Hour(time24);
                  form.setValue("endTime", time12);
                }}
                value={formatTimeTo24Hour(form.watch("endTime") || "")}
              />
            </div>
          )}

          {/* Duration Field */}
          <div className="space-y-2">
            <Label htmlFor="duration">
              Duration (minutes) <span className="text-red-500">*</span>
            </Label>
            {selectedType === "fixed" ? (
              <Input
                id="duration"
                value={calculatedDuration > 0 ? `${calculatedDuration} minutes` : ""}
                readOnly
                placeholder="Auto-calculated based on start and end time"
                className="bg-gray-50"
              />
            ) : (
              <Input
                id="duration"
                placeholder="Enter duration in minutes (whole numbers only)"
                type="number"
                min="1"
                step="1"
                value={form.watch("duration") || ""}
                onChange={(e) => form.setValue("duration", e.target.value)}
              />
            )}
            {form.formState.errors.duration && (
              <p className="text-sm text-red-500">{form.formState.errors.duration.message}</p>
            )}
          </div>

          {/* Form Actions */}
          <div className="flex justify-end gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={mutation.isPending || !form.formState.isValid}
              className="bg-blue-600 hover:bg-blue-700"
              onClick={() => {
                console.log("Save button clicked");
                console.log("Form valid:", form.formState.isValid);
                console.log("Form errors:", form.formState.errors);
                console.log("Form values:", form.getValues());
                console.log("Form dirty fields:", form.formState.dirtyFields);
                console.log("Form touched fields:", form.formState.touchedFields);
                console.log("Selected type:", selectedType);
                console.log("Start time:", form.watch("startTime"));
                console.log("End time:", form.watch("endTime"));
                console.log("Duration:", form.watch("duration"));
              }}
            >
              {mutation.isPending ? "Saving..." : "Save"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}