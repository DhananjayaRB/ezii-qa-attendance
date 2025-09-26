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

// Validation schema based on requirements
const businessHoursSchema = z.object({
  name: z.string()
    .min(1, "Name is required")
    .max(50, "Name must not exceed 50 characters")
    .regex(/^[a-zA-Z0-9\s\-_]+$/, "Name can only contain letters, numbers, spaces, hyphens, and underscores")
    .transform(val => val.trim()),
  type: z.enum(["Business Hours", "Quantity", "Custom"], {
    required_error: "Type is required",
  }),
  unitsOfMeasure: z.string().optional(),
  quantity: z.string().optional(),
  startTime: z.string().optional(),
  endTime: z.string().optional(),
}).superRefine((data, ctx) => {
  // Validation based on type
  if (data.type === "Business Hours") {
    if (!data.startTime) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Start time is required for Business Hours type",
        path: ["startTime"],
      });
    }
    if (!data.endTime) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "End time is required for Business Hours type",
        path: ["endTime"],
      });
    }
  }
  
  if (data.type === "Quantity") {
    if (!data.unitsOfMeasure) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Unit of measure is required for Quantity type",
        path: ["unitsOfMeasure"],
      });
    }
    if (!data.quantity) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Quantity is required for Quantity type",
        path: ["quantity"],
      });
    }
  }
  
  if (data.type === "Custom") {
    if (!data.startTime) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Start time is required for Custom type",
        path: ["startTime"],
      });
    }
    if (!data.endTime) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "End time is required for Custom type",
        path: ["endTime"],
      });
    }
    if (!data.unitsOfMeasure) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Unit of measure is required for Custom type",
        path: ["unitsOfMeasure"],
      });
    }
    if (!data.quantity) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Quantity is required for Custom type",
        path: ["quantity"],
      });
    }
  }
});

type BusinessHoursFormData = z.infer<typeof businessHoursSchema>;

interface BusinessHoursItem {
  id: number;
  name: string;
  type: string;
  unitsOfMeasure?: string;
  quantity?: number;
  startTime?: string;
  endTime?: string;
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  editingItem?: BusinessHoursItem | null;
}

const unitsOfMeasureOptions = [
  { value: "kg", label: "kg" },
  { value: "litres", label: "litres" },
  { value: "pieces", label: "pieces" },
  { value: "units", label: "units" },
  { value: "barrels", label: "barrels" },
  { value: "phone calls", label: "phone calls" },
];

// Time options in 12-hour format
const generateTimeOptions = () => {
  const times = [];
  for (let hour = 1; hour <= 12; hour++) {
    for (let minute = 0; minute < 60; minute += 30) {
      const formattedMinute = minute.toString().padStart(2, '0');
      times.push(`${hour}:${formattedMinute} AM`);
    }
  }
  for (let hour = 1; hour <= 12; hour++) {
    for (let minute = 0; minute < 60; minute += 30) {
      const formattedMinute = minute.toString().padStart(2, '0');
      times.push(`${hour}:${formattedMinute} PM`);
    }
  }
  return times;
};

const timeOptions = generateTimeOptions();

export default function CreateBusinessHoursModal({ isOpen, onClose, editingItem }: Props) {
  const { toast } = useToast();
  const { orgAuth } = useAuth();
  const queryClient = useQueryClient();

  // Get existing items for uniqueness validation
  const { data: existingItems = [] } = useQuery({
    queryKey: ["/api/business-hours"],
    retry: false,
  });

  const form = useForm<BusinessHoursFormData>({
    resolver: zodResolver(businessHoursSchema),
    defaultValues: {
      name: "",
      type: "Business Hours",
      unitsOfMeasure: "",
      quantity: "",
      startTime: "",
      endTime: "",
    },
  });

  const selectedType = form.watch("type");

  // Helper function to transform backend type to frontend type
  const transformTypeForForm = (backendType: string): "Business Hours" | "Quantity" | "Custom" => {
    switch (backendType) {
      case "business-hours":
        return "Business Hours";
      case "quantity":
        return "Quantity";
      case "custom":
      case "timing-hours":
        return "Custom";
      default:
        return "Business Hours"; // fallback
    }
  };

  // Populate form when editing or reset when opening for creation
  useEffect(() => {
    if (isOpen) {
      if (editingItem) {
        form.reset({
          name: editingItem.name,
          type: transformTypeForForm(editingItem.type),
          unitsOfMeasure: editingItem.unitsOfMeasure || "",
          quantity: editingItem.quantity?.toString() || "",
          startTime: editingItem.startTime || "",
          endTime: editingItem.endTime || "",
        });
      } else {
        form.reset({
          name: "",
          type: "Business Hours",
          unitsOfMeasure: "",
          quantity: "",
          startTime: "",
          endTime: "",
        });
      }
    }
  }, [editingItem, form, isOpen]);

  // Create/Update mutation
  const mutation = useMutation({
    mutationFn: async (data: BusinessHoursFormData) => {
      // Check name uniqueness (case-insensitive)
      const isDuplicate = (existingItems as BusinessHoursItem[]).some((item: BusinessHoursItem) => 
        item.name.toLowerCase() === data.name.toLowerCase() && 
        (!editingItem || item.id !== editingItem.id)
      );
      
      if (isDuplicate) {
        throw new Error("Name must be unique. This name already exists.");
      }

      const payload = {
        organizationId: parseInt(orgAuth?.orgId),
        name: data.name.trim(),
        type: data.type.toLowerCase().replace(" ", "-"),
        unitsOfMeasure: data.unitsOfMeasure || null,
        quantity: data.quantity ? parseFloat(data.quantity) : null,
        startTime: data.startTime || null,
        endTime: data.endTime || null,
      };

      const url = editingItem ? `/api/business-hours/${editingItem.id}` : "/api/business-hours";
      const method = editingItem ? "PUT" : "POST";

      const response = await apiRequest(method, url, payload);

      if (!response.ok) {
        const error = await response.text();
        throw new Error(error || "Failed to save business hours");
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/business-hours"] });
      toast({
        title: "Success",
        description: `Business hours ${editingItem ? "updated" : "created"} successfully`,
      });
      // Reset form to defaults after successful submission
      form.reset({
        name: "",
        type: "Business Hours",
        unitsOfMeasure: "",
        quantity: "",
        startTime: "",
        endTime: "",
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

  const onSubmit = (data: BusinessHoursFormData) => {
    mutation.mutate(data);
  };

  const handleClose = () => {
    // Always reset form to defaults when closing modal
    if (!editingItem) {
      form.reset({
        name: "",
        type: "Business Hours",
        unitsOfMeasure: "",
        quantity: "",
        startTime: "",
        endTime: "",
      });
    }
    onClose();
  };

  const handleClear = () => {
    if (editingItem) {
      // Edit mode: reload last saved data
      form.reset({
        name: editingItem.name,
        type: transformTypeForForm(editingItem.type),
        unitsOfMeasure: editingItem.unitsOfMeasure || "",
        quantity: editingItem.quantity?.toString() || "",
        startTime: editingItem.startTime || "",
        endTime: editingItem.endTime || "",
      });
    } else {
      // Create mode: reset to defaults
      form.reset({
        name: "",
        type: "Business Hours",
        unitsOfMeasure: "",
        quantity: "",
        startTime: "",
        endTime: "",
      });
    }
  };

  // Check which fields should be visible based on type
  const showUnitsAndQuantity = selectedType === "Quantity" || selectedType === "Custom";
  const showTimePickers = selectedType === "Business Hours" || selectedType === "Custom";

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>
            {editingItem ? "Edit Business Hours" : "Create Business Hours"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          {/* Name Field */}
          <div className="space-y-2">
            <Label htmlFor="name">
              Name <span className="text-red-500">*</span>
            </Label>
            <Input
              id="name"
              {...form.register("name")}
              placeholder="Enter name (letters, numbers, spaces, hyphens, underscores only)"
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
            <Select value={selectedType} onValueChange={(value) => {
              // Set the new type
              form.setValue("type", value as any);
              
              // Clear fields that are not relevant to the new type
              if (value === "Business Hours") {
                // Business Hours type: clear quantity and units, keep time fields
                form.setValue("unitsOfMeasure", "");
                form.setValue("quantity", "");
              } else if (value === "Quantity") {
                // Quantity type: clear time fields, keep quantity and units
                form.setValue("startTime", "");
                form.setValue("endTime", "");
              }
              // Custom type: keep all fields (no clearing needed)
            }}>
              <SelectTrigger>
                <SelectValue placeholder="Select type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Business Hours">Business Hours</SelectItem>
                <SelectItem value="Quantity">Quantity</SelectItem>
                <SelectItem value="Custom">Custom</SelectItem>
              </SelectContent>
            </Select>
            {form.formState.errors.type && (
              <p className="text-sm text-red-500">{form.formState.errors.type.message}</p>
            )}
          </div>

          {/* Units of Measure - Conditional */}
          {showUnitsAndQuantity && (
            <div className="space-y-2">
              <Label htmlFor="unitsOfMeasure">
                Units of Measure <span className="text-red-500">*</span>
              </Label>
              <Select 
                value={form.watch("unitsOfMeasure")} 
                onValueChange={(value) => form.setValue("unitsOfMeasure", value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select units" />
                </SelectTrigger>
                <SelectContent>
                  {unitsOfMeasureOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {form.formState.errors.unitsOfMeasure && (
                <p className="text-sm text-red-500">{form.formState.errors.unitsOfMeasure.message}</p>
              )}
            </div>
          )}

          {/* Quantity - Conditional */}
          {showUnitsAndQuantity && (
            <div className="space-y-2">
              <Label htmlFor="quantity">
                Quantity <span className="text-red-500">*</span>
              </Label>
              <Input
                id="quantity"
                {...form.register("quantity")}
                placeholder="Enter positive number (max 2 decimal places)"
                type="text"
                pattern="^\d+(\.\d{1,2})?$"
              />
              {form.formState.errors.quantity && (
                <p className="text-sm text-red-500">{form.formState.errors.quantity.message}</p>
              )}
            </div>
          )}

          {/* Start Time - Conditional */}
          {showTimePickers && (
            <div className="space-y-2">
              <Label htmlFor="startTime">
                Start Time <span className="text-red-500">*</span>
              </Label>
              <Select 
                value={form.watch("startTime")} 
                onValueChange={(value) => form.setValue("startTime", value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select start time" />
                </SelectTrigger>
                <SelectContent className="max-h-48 overflow-y-auto">
                  {timeOptions.map((time) => (
                    <SelectItem key={time} value={time}>
                      {time}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {form.formState.errors.startTime && (
                <p className="text-sm text-red-500">{form.formState.errors.startTime.message}</p>
              )}
            </div>
          )}

          {/* End Time - Conditional */}
          {showTimePickers && (
            <div className="space-y-2">
              <Label htmlFor="endTime">
                End Time <span className="text-red-500">*</span>
              </Label>
              <Select 
                value={form.watch("endTime")} 
                onValueChange={(value) => form.setValue("endTime", value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select end time" />
                </SelectTrigger>
                <SelectContent className="max-h-48 overflow-y-auto">
                  {timeOptions.map((time) => (
                    <SelectItem key={time} value={time}>
                      {time}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {form.formState.errors.endTime && (
                <p className="text-sm text-red-500">{form.formState.errors.endTime.message}</p>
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