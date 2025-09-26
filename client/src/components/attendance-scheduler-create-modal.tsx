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
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { Trash2 } from "lucide-react";

// Time options
const hourOptions = Array.from({ length: 12 }, (_, i) => i + 1);
const minuteOptions = ["00", "30"];
const ampmOptions = ["AM", "PM"];

// Validation schema
const attendanceSchedulerSchema = z.object({
  name: z
    .string()
    .min(5, "Name must be at least 5 characters")
    .max(30, "Name must not exceed 30 characters")
    .regex(/^[a-zA-Z0-9\s]+$/, "Name cannot contain special characters"),
  type: z.enum(["Daily", "Weekly"], {
    required_error: "Type is required",
  }),
  frequency: z.string().min(1, "Frequency is required"),
  timeSlots: z.array(z.object({
    hour: z.number().min(1).max(12),
    minute: z.string(),
    ampm: z.string(),
  })),
  enableProvisionalAttendance: z.boolean(),
}).refine((data) => {
  // Validate frequency is between 1-48
  const freq = parseInt(data.frequency);
  if (isNaN(freq) || freq < 1 || freq > 48 || !Number.isInteger(freq)) return false;
  
  // Validate time slots match frequency
  if (data.timeSlots.length !== freq) return false;
  
  return true;
}, {
  message: "Frequency must be a whole number between 1-48, and time slots must match frequency",
});

type AttendanceSchedulerFormData = z.infer<typeof attendanceSchedulerSchema>;

interface AttendanceScheduler {
  id: number;
  name: string;
  type: string;
  frequency: number;
  timeSlots: Array<{
    hour: number;
    minute: string;
    ampm: string;
  }>;
  enableProvisionalAttendance: boolean;
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  editingItem?: AttendanceScheduler | null;
}

export default function CreateAttendanceSchedulerModal({ isOpen, onClose, editingItem }: Props) {
  const { toast } = useToast();
  const { orgAuth } = useAuth();
  const queryClient = useQueryClient();
  
  const [timeSlots, setTimeSlots] = useState<Array<{
    hour: number;
    minute: string;
    ampm: string;
  }>>([]);

  // Get existing items for uniqueness validation
  const { data: existingItems = [] } = useQuery({
    queryKey: ["/api/attendance-process-scheduler"],
    retry: false,
  });

  const form = useForm<AttendanceSchedulerFormData>({
    resolver: zodResolver(attendanceSchedulerSchema),
    defaultValues: {
      name: "",
      type: "Daily",
      frequency: "",
      timeSlots: [],
      enableProvisionalAttendance: false,
    },
  });

  const selectedFrequency = form.watch("frequency");
  const frequencyNumber = parseInt(selectedFrequency) || 0;

  // Generate time slots based on frequency
  useEffect(() => {
    if (frequencyNumber > 0 && frequencyNumber <= 48) {
      const currentSlots = [...timeSlots];
      
      // Add slots if frequency increased
      while (currentSlots.length < frequencyNumber) {
        currentSlots.push({
          hour: 9,
          minute: "00",
          ampm: "AM"
        });
      }
      
      // Remove slots if frequency decreased
      if (currentSlots.length > frequencyNumber) {
        currentSlots.splice(frequencyNumber);
      }
      
      setTimeSlots(currentSlots);
      form.setValue("timeSlots", currentSlots);
    } else if (frequencyNumber === 0) {
      setTimeSlots([]);
      form.setValue("timeSlots", []);
    }
  }, [frequencyNumber, form]);

  // Update individual time slot
  const updateTimeSlot = (index: number, field: string, value: string | number) => {
    const updatedSlots = [...timeSlots];
    updatedSlots[index] = {
      ...updatedSlots[index],
      [field]: value
    };
    setTimeSlots(updatedSlots);
    form.setValue("timeSlots", updatedSlots);
  };

  // Populate form when editing
  useEffect(() => {
    if (editingItem) {
      form.reset({
        name: editingItem.name,
        type: editingItem.type as "Daily" | "Weekly",
        frequency: editingItem.frequency.toString(),
        timeSlots: editingItem.timeSlots || [],
        enableProvisionalAttendance: editingItem.enableProvisionalAttendance,
      });
      setTimeSlots(editingItem.timeSlots || []);
    } else {
      form.reset({
        name: "",
        type: "Daily",
        frequency: "",
        timeSlots: [],
        enableProvisionalAttendance: false,
      });
      setTimeSlots([]);
    }
  }, [editingItem, form]);

  // Create/Update mutation
  const mutation = useMutation({
    mutationFn: async (data: AttendanceSchedulerFormData) => {
      // Check name uniqueness (case-insensitive)
      const isDuplicate = (existingItems as AttendanceScheduler[]).some((item: AttendanceScheduler) => 
        item.name.toLowerCase() === data.name.toLowerCase() && 
        (!editingItem || item.id !== editingItem.id)
      );
      
      if (isDuplicate) {
        throw new Error("Name must be unique. This name already exists.");
      }

      const payload = {
        organizationId: parseInt(orgAuth?.orgId),
        name: data.name,
        type: data.type,
        frequency: parseInt(data.frequency),
        timeSlots: data.timeSlots,
        enableProvisionalAttendance: data.enableProvisionalAttendance,
      };

      const url = editingItem ? `/api/attendance-process-scheduler/${editingItem.id}` : "/api/attendance-process-scheduler";
      const method = editingItem ? "PUT" : "POST";

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const error = await response.text();
        throw new Error(error || "Failed to save attendance scheduler");
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/attendance-process-scheduler"] });
      toast({
        title: "Success",
        description: `Attendance scheduler ${editingItem ? "updated" : "created"} successfully`,
      });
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

  const onSubmit = (data: AttendanceSchedulerFormData) => {
    mutation.mutate(data);
  };

  const handleClear = () => {
    if (editingItem) {
      // Edit mode: revert to last saved values
      form.reset({
        name: editingItem.name,
        type: editingItem.type as "Daily" | "Weekly",
        frequency: editingItem.frequency.toString(),
        timeSlots: editingItem.timeSlots || [],
        enableProvisionalAttendance: editingItem.enableProvisionalAttendance,
      });
      setTimeSlots(editingItem.timeSlots || []);
    } else {
      // Create mode: reset to default/empty state
      form.reset({
        name: "",
        type: "Daily",
        frequency: "",
        timeSlots: [],
        enableProvisionalAttendance: false,
      });
      setTimeSlots([]);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {editingItem ? "Edit Attendance Scheduler" : "Create Attendance Scheduler"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          {/* Name */}
          <div className="space-y-2">
            <Label htmlFor="name">
              Name <span className="text-red-500">*</span>
            </Label>
            <Input
              id="name"
              {...form.register("name")}
              placeholder="Enter scheduler name (5-30 characters, unique, no special characters)"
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
            <RadioGroup
              value={form.watch("type")}
              onValueChange={(value) => form.setValue("type", value as "Daily" | "Weekly")}
              className="flex space-x-6"
            >
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="Daily" id="daily" />
                <Label htmlFor="daily">Daily</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="Weekly" id="weekly" />
                <Label htmlFor="weekly">Weekly</Label>
              </div>
            </RadioGroup>
            {form.formState.errors.type && (
              <p className="text-sm text-red-500">{form.formState.errors.type.message}</p>
            )}
          </div>

          {/* Frequency */}
          <div className="space-y-2">
            <Label htmlFor="frequency">
              Frequency <span className="text-red-500">*</span>
            </Label>
            <Input
              id="frequency"
              {...form.register("frequency")}
              placeholder="Enter frequency (1-48)"
              type="number"
              min="1"
              max="48"
              step="1"
            />
            {form.formState.errors.frequency && (
              <p className="text-sm text-red-500">{form.formState.errors.frequency.message}</p>
            )}
          </div>

          {/* Time Slots */}
          {frequencyNumber > 0 && frequencyNumber <= 48 && (
            <div className="space-y-2">
              <Label>
                Time Slots ({frequencyNumber} slots) <span className="text-red-500">*</span>
              </Label>
              <div className="space-y-3 max-h-64 overflow-y-auto border border-gray-200 rounded-lg p-4">
                {timeSlots.map((slot, index) => (
                  <div key={index} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                    <span className="text-sm font-medium text-gray-700 w-16">
                      Slot {index + 1}:
                    </span>
                    
                    {/* Hour */}
                    <Select 
                      value={slot.hour.toString()} 
                      onValueChange={(value) => updateTimeSlot(index, "hour", parseInt(value))}
                    >
                      <SelectTrigger className="w-20">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {hourOptions.map((hour) => (
                          <SelectItem key={hour} value={hour.toString()}>
                            {hour}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>

                    <span className="text-gray-500">:</span>

                    {/* Minute */}
                    <Select 
                      value={slot.minute} 
                      onValueChange={(value) => updateTimeSlot(index, "minute", value)}
                    >
                      <SelectTrigger className="w-20">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {minuteOptions.map((minute) => (
                          <SelectItem key={minute} value={minute}>
                            {minute}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>

                    {/* AM/PM */}
                    <Select 
                      value={slot.ampm} 
                      onValueChange={(value) => updateTimeSlot(index, "ampm", value)}
                    >
                      <SelectTrigger className="w-20">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {ampmOptions.map((ampm) => (
                          <SelectItem key={ampm} value={ampm}>
                            {ampm}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>

                    <span className="text-sm text-gray-600 ml-auto">
                      {slot.hour}:{slot.minute} {slot.ampm}
                    </span>
                  </div>
                ))}
              </div>
              {form.formState.errors.timeSlots && (
                <p className="text-sm text-red-500">{form.formState.errors.timeSlots.message}</p>
              )}
            </div>
          )}

          {/* Enable Provisional Attendance */}
          <div className="space-y-2">
            <div className="flex items-center space-x-2">
              <Checkbox
                id="enableProvisionalAttendance"
                checked={form.watch("enableProvisionalAttendance")}
                onCheckedChange={(checked) => form.setValue("enableProvisionalAttendance", !!checked)}
              />
              <Label htmlFor="enableProvisionalAttendance" className="text-sm">
                Enable Provisional Attendance (optional)
              </Label>
            </div>
          </div>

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