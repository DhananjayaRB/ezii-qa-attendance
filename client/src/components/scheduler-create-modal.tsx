import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "@/hooks/use-toast";

interface TimeSlot {
  hour: number;
  minute: number;
  period: string;
}

interface Scheduler {
  id: number;
  name: string;  
  type: string;
  frequency: number;
  dayOfWeek?: string[];
  slots: TimeSlot[];
  optionalCheckbox: boolean;
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  editingItem?: Scheduler | null;
}

const schedulerFormSchema = z.object({
  name: z.string()
    .min(5, "Name must be at least 5 characters")
    .max(30, "Name must not exceed 30 characters")
    .regex(/^[a-zA-Z0-9\s-_]+$/, "Name can only contain letters, numbers, spaces, hyphens, and underscores"),
  type: z.enum(["Daily", "Weekly"], { required_error: "Type is required" }),
  frequency: z.number()
    .min(1, "Frequency must be at least 1")
    .max(48, "Frequency must not exceed 48"),
  dayOfWeek: z.array(z.string()).optional(),
  slots: z.array(z.object({
    hour: z.number().min(1).max(12),
    minute: z.number(),
    period: z.enum(["AM", "PM"]),
  })).min(1, "At least one time slot is required"),
  optionalCheckbox: z.boolean().default(false),
}).refine((data) => {
  if (data.type === "Weekly" && (!data.dayOfWeek || data.dayOfWeek.length === 0)) {
    return false;
  }
  return true;
}, {
  message: "At least one day of week is required for Weekly type",
  path: ["dayOfWeek"],
}).refine((data) => {
  // Check for duplicate time slots
  const timeStrings = data.slots.map(slot => `${slot.hour}:${slot.minute.toString().padStart(2, '0')} ${slot.period}`);
  const uniqueTimeStrings = new Set(timeStrings);
  
  if (timeStrings.length !== uniqueTimeStrings.size) {
    // Find which times are duplicated
    const duplicates = timeStrings.filter((time, index) => timeStrings.indexOf(time) !== index);
    const uniqueDuplicates = [...new Set(duplicates)];
    return false;
  }
  return true;
}, {
  message: "Duplicate time slots found. Each time slot must be unique.",
  path: ["slots"],
});

type SchedulerFormData = z.infer<typeof schedulerFormSchema>;

export default function SchedulerCreateModal({ isOpen, onClose, editingItem }: Props) {
  const [frequencyInput, setFrequencyInput] = useState("");
  const queryClient = useQueryClient();

  const form = useForm<SchedulerFormData>({
    resolver: zodResolver(schedulerFormSchema),
    defaultValues: {
      name: "",
      type: "Daily",
      frequency: 1,
      dayOfWeek: [],
      slots: [{ hour: 12, minute: 0, period: "AM" }],
      optionalCheckbox: false,
    },
  });

  const watchedFrequency = form.watch("frequency");
  const watchedSlots = form.watch("slots");
  const watchedType = form.watch("type");

  // Update slots when frequency changes
  useEffect(() => {
    if (watchedFrequency && watchedFrequency !== watchedSlots.length) {
      const newSlots: TimeSlot[] = [];
      for (let i = 0; i < watchedFrequency; i++) {
        newSlots.push(
          watchedSlots[i] || { hour: 12, minute: 0, period: "AM" }
        );
      }
      form.setValue("slots", newSlots);
    }
  }, [watchedFrequency, form, watchedSlots]);

  // Reset form when modal opens/closes or editing item changes
  useEffect(() => {
    if (isOpen) {
      if (editingItem) {
        // Edit mode: populate with existing values
        form.reset({
          name: editingItem.name,
          type: editingItem.type as "Daily" | "Weekly",
          frequency: editingItem.frequency,
          dayOfWeek: (editingItem.dayOfWeek || []) as string[],
          slots: editingItem.slots || [{ hour: 12, minute: 0, period: "AM" }],
          optionalCheckbox: editingItem.optionalCheckbox,
        });
        setFrequencyInput(editingItem.frequency.toString());
      } else {
        // Create mode: reset to defaults
        form.reset({
          name: "",
          type: "Daily",
          frequency: 1,
          dayOfWeek: [],
          slots: [{ hour: 12, minute: 0, period: "AM" }],
          optionalCheckbox: false,
        });
        setFrequencyInput("1");
      }
    }
  }, [isOpen, editingItem, form]);

  const mutation = useMutation({
    mutationFn: async (data: SchedulerFormData) => {
      const url = editingItem 
        ? `/api/attendance-process-scheduler/${editingItem.id}`
        : "/api/attendance-process-scheduler";
      const method = editingItem ? "PUT" : "POST";
      
      const payload = {
        name: data.name.trim(),
        type: data.type,
        frequency: data.frequency,
        dayOfWeek: data.dayOfWeek,
        slots: data.slots,
        optionalCheckbox: data.optionalCheckbox,
      };

      const { apiRequest } = await import("@/lib/queryClient");
      const response = await apiRequest(method, url, payload);

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(JSON.stringify(errorData));
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/attendance-process-scheduler"] });
      queryClient.refetchQueries({ queryKey: ["/api/attendance-process-scheduler"] });
      toast({
        title: "Success",
        description: `Scheduler ${editingItem ? "updated" : "created"} successfully`,
      });
      onClose();
    },
    onError: (error: any) => {
      console.error("Scheduler save error:", error);
      let errorMessage = "Failed to save scheduler";
      
      if (error.message) {
        try {
          const errorData = JSON.parse(error.message);
          errorMessage = errorData.message || errorData.error || errorMessage;
        } catch {
          errorMessage = error.message;
        }
      }
      
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: SchedulerFormData) => {
    
    // Check for duplicate time slots manually if form validation passes but we still have duplicates
    const timeStrings = data.slots.map(slot => `${slot.hour}:${slot.minute.toString().padStart(2, '0')} ${slot.period}`);
    const uniqueTimeStrings = new Set(timeStrings);
    
    if (timeStrings.length !== uniqueTimeStrings.size) {
      const duplicates = timeStrings.filter((time, index) => timeStrings.indexOf(time) !== index);
      const uniqueDuplicates = [...new Set(duplicates)];
      
      toast({
        title: "Duplicate Time Slots",
        description: `Please remove duplicate time slots: ${uniqueDuplicates.join(", ")}`,
        variant: "destructive",
      });
      return;
    }
    
    mutation.mutate(data);
  };

  const handleFrequencyChange = (value: string) => {
    setFrequencyInput(value);
    const numValue = parseInt(value);
    if (!isNaN(numValue) && numValue >= 1 && numValue <= 48) {
      form.setValue("frequency", numValue);
    }
  };

  const handleClear = () => {
    if (editingItem) {
      // Edit mode: revert to last saved values
      form.reset({
        name: editingItem.name,
        type: editingItem.type as "Daily" | "Weekly",
        frequency: editingItem.frequency,
        dayOfWeek: (editingItem.dayOfWeek || []) as string[],
        slots: editingItem.slots || [{ hour: 12, minute: 0, period: "AM" }],
        optionalCheckbox: editingItem.optionalCheckbox,
      });
      setFrequencyInput(editingItem.frequency.toString());
    } else {
      // Create mode: reset to defaults
      form.reset({
        name: "",
        type: "Daily",
        frequency: 1,
        dayOfWeek: [],
        slots: [{ hour: 12, minute: 0, period: "AM" }],
        optionalCheckbox: false,
      });
      setFrequencyInput("1");
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {editingItem ? "Edit Scheduler" : "Create Scheduler"}
          </DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name *</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="Enter scheduler name" 
                        {...field}
                        maxLength={30}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Type *</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select type" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="Daily">Daily</SelectItem>
                        <SelectItem value="Weekly">Weekly</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="frequency"
                render={() => (
                  <FormItem>
                    <FormLabel>Frequency *</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        placeholder="Enter frequency (1-48)"
                        value={frequencyInput}
                        onChange={(e) => handleFrequencyChange(e.target.value)}
                        min={1}
                        max={48}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Day of Week field - only shown for Weekly type */}
            {watchedType === "Weekly" && (
              <FormField
                control={form.control}
                name="dayOfWeek"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Days of Week * (Select multiple)</FormLabel>
                    <FormControl>
                      <div className="grid grid-cols-2 gap-3">
                        {["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].map((day) => (
                          <div key={day} className="flex items-center space-x-2">
                            <Checkbox
                              id={day}
                              checked={field.value?.includes(day) || false}
                              onCheckedChange={(checked) => {
                                const current = field.value || [];
                                if (checked) {
                                  field.onChange([...current, day]);
                                } else {
                                  field.onChange(current.filter(d => d !== day));
                                }
                              }}
                            />
                            <label
                              htmlFor={day}
                              className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                            >
                              {day}
                            </label>
                          </div>
                        ))}
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            {/* Time Slots */}
            <div className="space-y-4">
              <h3 className="text-lg font-medium">Time Slots</h3>
              {form.formState.errors.slots && (
                <div className="text-sm text-red-600 font-medium bg-red-50 p-3 rounded-md border border-red-200">
                  ⚠️ {form.formState.errors.slots.message || form.formState.errors.slots.root?.message || "Duplicate time slots found. Each time slot must be unique."}
                </div>
              )}
              <div className="grid gap-3 max-h-60 overflow-y-auto">
                {watchedSlots.map((_, index) => (
                  <div key={index} className="grid grid-cols-4 gap-3 items-end">
                    <div>
                      <label className="text-sm font-medium">Slot {index + 1}</label>
                    </div>
                    
                    <FormField
                      control={form.control}
                      name={`slots.${index}.hour`}
                      render={({ field }) => (
                        <FormItem>
                          <Select 
                            onValueChange={(value) => field.onChange(parseInt(value))} 
                            value={field.value?.toString()}
                          >
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Hour" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {[...Array(12)].map((_, i) => (
                                <SelectItem key={i + 1} value={(i + 1).toString()}>
                                  {i + 1}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name={`slots.${index}.minute`}
                      render={({ field }) => (
                        <FormItem>
                          <Select 
                            onValueChange={(value) => field.onChange(parseInt(value))} 
                            value={field.value?.toString()}
                          >
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Min" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="0">00</SelectItem>
                              <SelectItem value="30">30</SelectItem>
                            </SelectContent>
                          </Select>
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name={`slots.${index}.period`}
                      render={({ field }) => (
                        <FormItem>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="AM/PM" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="AM">AM</SelectItem>
                              <SelectItem value="PM">PM</SelectItem>
                            </SelectContent>
                          </Select>
                        </FormItem>
                      )}
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Optional Checkbox */}
            <FormField
              control={form.control}
              name="optionalCheckbox"
              render={({ field }) => (
                <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                  <div className="space-y-1 leading-none">
                    <FormLabel>
                      Enable provisional attendance
                    </FormLabel>
                  </div>
                </FormItem>
              )}
            />

            {/* Action Buttons */}
            <div className="flex justify-end space-x-3 pt-4 border-t">
              <Button
                type="button"
                variant="outline"
                onClick={handleClear}
                disabled={mutation.isPending}
              >
                Clear
              </Button>
              <Button
                type="submit"
                disabled={mutation.isPending}
              >
                {mutation.isPending ? "Saving..." : "Save"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}