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
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";

// Condition types with their units
const conditionTypes = [
  { value: "Late by more than", unit: "minutes" },
  { value: "Early by more than", unit: "minutes" },
  { value: "Extended break by more than", unit: "minutes" },
  { value: "Short break by less than", unit: "minutes" },
  { value: "Worked less than", unit: "minutes" },
  { value: "Worked more than", unit: "minutes" },
  { value: "Absence for more than", unit: "days" },
  { value: "Clocked out earlier by more than", unit: "minutes" },
  { value: "Clocked out later by more than", unit: "minutes" },
  { value: "Missed clock-in", unit: "days" },
  { value: "Missed clock-out", unit: "days" },
  { value: "Clock-in before shift start by more than", unit: "days" },
  { value: "Clock-out after shift end by more than", unit: "days" },
  { value: "Break not taken", unit: "days" },
  { value: "Break taken outside scheduled time", unit: "days" },
  { value: "Consecutive clock-ins without clock-out", unit: "days" },
  { value: "Consecutive absences without notice", unit: "days" },
  { value: "Total hours in a week less than", unit: "hours" },
  { value: "Overtime by more than", unit: "hours" },
];

const periods = [
  "Within 30 days",
  "Within 7 days", 
  "Within a calendar year",
  "Within 180 days",
  "Within 90 days"
];

const months = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
];

const penaltyOutcomes = [
  "Send notification",
  "LOP",
  "Deduct leave balance"
];

const rewardOutcomes = [
  "Send notification",
  "Bonus",
  "Award Comp-off"
];

// Validation schema based on your requirements
const notificationSchema = z.object({
  ruleName: z
    .string()
    .min(3, "Rule name must be at least 3 characters")
    .max(30, "Rule name must not exceed 30 characters")
    .regex(/^[a-zA-Z0-9\s]+$/, "Rule name cannot contain special characters"),
  conditionType: z.string().min(1, "Condition type is required"),
  conditionValue: z.string().min(1, "Condition value is required"),
  numberOfInstances: z.string().min(1, "Number of instances is required"),
  period: z.string().min(1, "Period is required"),
  calendarMonth: z.array(z.string()).min(1, "At least one calendar month must be selected"),
  outcomeType: z.enum(["penalty", "reward"], {
    required_error: "Outcome type is required",
  }),
  outcome: z.string().min(1, "Outcome is required"),
  message: z.string().min(1, "Message is required"),
}).refine((data) => {
  // Validate condition value is positive whole number
  const conditionNum = parseInt(data.conditionValue);
  if (isNaN(conditionNum) || conditionNum <= 0 || !Number.isInteger(conditionNum)) return false;
  
  // Validate number of instances is positive whole number
  const instancesNum = parseInt(data.numberOfInstances);
  if (isNaN(instancesNum) || instancesNum <= 0 || !Number.isInteger(instancesNum)) return false;
  
  return true;
}, {
  message: "Condition value and number of instances must be positive whole numbers",
});

type NotificationFormData = z.infer<typeof notificationSchema>;

interface NotificationRule {
  id: number;
  ruleName: string;
  conditionType: string;
  conditionValue: number;
  numberOfInstances: number;
  period: string;
  calendarMonth: string[];
  outcomeType: string;
  outcome: string;
  message: string;
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  editingItem?: NotificationRule | null;
}

export default function CreateNotificationModal({ isOpen, onClose, editingItem }: Props) {
  const { toast } = useToast();
  const { orgAuth } = useAuth();
  const queryClient = useQueryClient();
  const [selectedMonths, setSelectedMonths] = useState<string[]>([]);
  const [allMonthsSelected, setAllMonthsSelected] = useState(false);

  // Get existing items for uniqueness validation
  const { data: existingItems = [] } = useQuery({
    queryKey: ["/api/attendance-notifications"],
    retry: false,
  });

  const form = useForm<NotificationFormData>({
    resolver: zodResolver(notificationSchema),
    defaultValues: {
      ruleName: "",
      conditionType: "",
      conditionValue: "",
      numberOfInstances: "",
      period: "",
      calendarMonth: [],
      outcomeType: "penalty",
      outcome: "",
      message: "",
    },
  });

  const selectedConditionType = form.watch("conditionType");
  const selectedOutcomeType = form.watch("outcomeType");

  // Get the unit for the selected condition type
  const currentUnit = conditionTypes.find(ct => ct.value === selectedConditionType)?.unit || "";

  // Get available outcomes based on outcome type
  const availableOutcomes = selectedOutcomeType === "penalty" ? penaltyOutcomes : rewardOutcomes;

  // Populate form when editing
  useEffect(() => {
    if (editingItem) {
      form.reset({
        ruleName: editingItem.ruleName,
        conditionType: editingItem.conditionType,
        conditionValue: editingItem.conditionValue.toString(),
        numberOfInstances: editingItem.numberOfInstances.toString(),
        period: editingItem.period,
        calendarMonth: editingItem.calendarMonth,
        outcomeType: editingItem.outcomeType as "penalty" | "reward",
        outcome: editingItem.outcome,
        message: editingItem.message,
      });
      setSelectedMonths(editingItem.calendarMonth);
      setAllMonthsSelected(editingItem.calendarMonth.length === 12);
    } else {
      form.reset({
        ruleName: "",
        conditionType: "",
        conditionValue: "",
        numberOfInstances: "",
        period: "",
        calendarMonth: [],
        outcomeType: "penalty",
        outcome: "",
        message: "",
      });
      setSelectedMonths([]);
      setAllMonthsSelected(false);
    }
  }, [editingItem, form]);

  // Handle month selection
  const handleMonthToggle = (month: string) => {
    const newSelectedMonths = selectedMonths.includes(month)
      ? selectedMonths.filter(m => m !== month)
      : [...selectedMonths, month];
    
    setSelectedMonths(newSelectedMonths);
    form.setValue("calendarMonth", newSelectedMonths);
    setAllMonthsSelected(newSelectedMonths.length === 12);
  };

  // Handle "All" months toggle
  const handleAllMonthsToggle = () => {
    if (allMonthsSelected) {
      setSelectedMonths([]);
      form.setValue("calendarMonth", []);
      setAllMonthsSelected(false);
    } else {
      setSelectedMonths(months);
      form.setValue("calendarMonth", months);
      setAllMonthsSelected(true);
    }
  };

  // Create/Update mutation
  const mutation = useMutation({
    mutationFn: async (data: NotificationFormData) => {
      // Check rule name uniqueness (case-insensitive)
      const isDuplicate = (existingItems as NotificationRule[]).some((item: NotificationRule) => 
        item.ruleName.toLowerCase() === data.ruleName.toLowerCase() && 
        (!editingItem || item.id !== editingItem.id)
      );
      
      if (isDuplicate) {
        throw new Error("Rule name must be unique. This name already exists.");
      }

      const payload = {
        organizationId: parseInt(orgAuth?.orgId),
        ruleName: data.ruleName,
        conditionType: data.conditionType,
        conditionValue: parseInt(data.conditionValue),
        numberOfInstances: parseInt(data.numberOfInstances),
        period: data.period,
        calendarMonth: data.calendarMonth,
        outcomeType: data.outcomeType,
        outcome: data.outcome,
        message: data.message,
      };

      const url = editingItem ? `/api/attendance-notifications/${editingItem.id}` : "/api/attendance-notifications";
      const method = editingItem ? "PUT" : "POST";

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const error = await response.text();
        throw new Error(error || "Failed to save notification rule");
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/attendance-notifications"] });
      toast({
        title: "Success",
        description: `Notification rule ${editingItem ? "updated" : "created"} successfully`,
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

  const onSubmit = (data: NotificationFormData) => {
    mutation.mutate(data);
  };

  const handleClear = () => {
    if (editingItem) {
      // Edit mode: reload last saved data
      form.reset({
        ruleName: editingItem.ruleName,
        conditionType: editingItem.conditionType,
        conditionValue: editingItem.conditionValue.toString(),
        numberOfInstances: editingItem.numberOfInstances.toString(),
        period: editingItem.period,
        calendarMonth: editingItem.calendarMonth,
        outcomeType: editingItem.outcomeType as "penalty" | "reward",
        outcome: editingItem.outcome,
        message: editingItem.message,
      });
      setSelectedMonths(editingItem.calendarMonth);
      setAllMonthsSelected(editingItem.calendarMonth.length === 12);
    } else {
      // Create mode: reset to defaults
      form.reset({
        ruleName: "",
        conditionType: "",
        conditionValue: "",
        numberOfInstances: "",
        period: "",
        calendarMonth: [],
        outcomeType: "penalty",
        outcome: "",
        message: "",
      });
      setSelectedMonths([]);
      setAllMonthsSelected(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {editingItem ? "Edit Notification Rule" : "Create Notification Rule"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          {/* Rule Name */}
          <div className="space-y-2">
            <Label htmlFor="ruleName">
              Rule Name <span className="text-red-500">*</span>
            </Label>
            <Input
              id="ruleName"
              {...form.register("ruleName")}
              placeholder="Enter rule name (3-30 characters, no special characters)"
            />
            {form.formState.errors.ruleName && (
              <p className="text-sm text-red-500">{form.formState.errors.ruleName.message}</p>
            )}
          </div>

          {/* Condition Type */}
          <div className="space-y-2">
            <Label htmlFor="conditionType">
              Condition Type <span className="text-red-500">*</span>
            </Label>
            <Select 
              value={selectedConditionType} 
              onValueChange={(value) => {
                form.setValue("conditionType", value);
                form.setValue("conditionValue", ""); // Reset value when type changes
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select condition type" />
              </SelectTrigger>
              <SelectContent className="max-h-48 overflow-y-auto">
                {conditionTypes.map((type) => (
                  <SelectItem key={type.value} value={type.value}>
                    {type.value}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {form.formState.errors.conditionType && (
              <p className="text-sm text-red-500">{form.formState.errors.conditionType.message}</p>
            )}
          </div>

          {/* Condition Value */}
          <div className="space-y-2">
            <Label htmlFor="conditionValue">
              Condition Value ({currentUnit}) <span className="text-red-500">*</span>
            </Label>
            <Input
              id="conditionValue"
              {...form.register("conditionValue")}
              placeholder={`Enter positive whole number of ${currentUnit}`}
              type="number"
              min="1"
              step="1"
            />
            {form.formState.errors.conditionValue && (
              <p className="text-sm text-red-500">{form.formState.errors.conditionValue.message}</p>
            )}
          </div>

          {/* Number of Instances */}
          <div className="space-y-2">
            <Label htmlFor="numberOfInstances">
              Number of Instances <span className="text-red-500">*</span>
            </Label>
            <Input
              id="numberOfInstances"
              {...form.register("numberOfInstances")}
              placeholder="Enter positive whole number"
              type="number"
              min="1"
              step="1"
            />
            {form.formState.errors.numberOfInstances && (
              <p className="text-sm text-red-500">{form.formState.errors.numberOfInstances.message}</p>
            )}
          </div>

          {/* Period */}
          <div className="space-y-2">
            <Label htmlFor="period">
              Period <span className="text-red-500">*</span>
            </Label>
            <Select 
              value={form.watch("period")} 
              onValueChange={(value) => form.setValue("period", value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select period" />
              </SelectTrigger>
              <SelectContent>
                {periods.map((period) => (
                  <SelectItem key={period} value={period}>
                    {period}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {form.formState.errors.period && (
              <p className="text-sm text-red-500">{form.formState.errors.period.message}</p>
            )}
          </div>

          {/* Calendar Month */}
          <div className="space-y-2">
            <Label>
              Calendar Month <span className="text-red-500">*</span>
            </Label>
            <div className="space-y-3">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="all-months"
                  checked={allMonthsSelected}
                  onCheckedChange={handleAllMonthsToggle}
                />
                <Label htmlFor="all-months" className="font-medium">
                  All
                </Label>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {months.map((month) => (
                  <div key={month} className="flex items-center space-x-2">
                    <Checkbox
                      id={month}
                      checked={selectedMonths.includes(month)}
                      onCheckedChange={() => handleMonthToggle(month)}
                    />
                    <Label htmlFor={month} className="text-sm">
                      {month}
                    </Label>
                  </div>
                ))}
              </div>
            </div>
            {form.formState.errors.calendarMonth && (
              <p className="text-sm text-red-500">{form.formState.errors.calendarMonth.message}</p>
            )}
          </div>

          {/* Outcome Type */}
          <div className="space-y-2">
            <Label>
              Outcome Type <span className="text-red-500">*</span>
            </Label>
            <RadioGroup
              value={selectedOutcomeType}
              onValueChange={(value) => {
                form.setValue("outcomeType", value as "penalty" | "reward");
                form.setValue("outcome", ""); // Reset outcome when type changes
              }}
              className="flex space-x-6"
            >
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="penalty" id="penalty" />
                <Label htmlFor="penalty">Penalty</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="reward" id="reward" />
                <Label htmlFor="reward">Reward</Label>
              </div>
            </RadioGroup>
            {form.formState.errors.outcomeType && (
              <p className="text-sm text-red-500">{form.formState.errors.outcomeType.message}</p>
            )}
          </div>

          {/* Select Outcome */}
          <div className="space-y-2">
            <Label htmlFor="outcome">
              Select Outcome <span className="text-red-500">*</span>
            </Label>
            <Select 
              value={form.watch("outcome")} 
              onValueChange={(value) => form.setValue("outcome", value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select outcome" />
              </SelectTrigger>
              <SelectContent>
                {availableOutcomes.map((outcome) => (
                  <SelectItem key={outcome} value={outcome}>
                    {outcome}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {form.formState.errors.outcome && (
              <p className="text-sm text-red-500">{form.formState.errors.outcome.message}</p>
            )}
          </div>

          {/* Message */}
          <div className="space-y-2">
            <Label htmlFor="message">
              Message <span className="text-red-500">*</span>
            </Label>
            <Textarea
              id="message"
              {...form.register("message")}
              placeholder="Enter the notification message that will be sent to employees"
              rows={3}
            />
            {form.formState.errors.message && (
              <p className="text-sm text-red-500">{form.formState.errors.message.message}</p>
            )}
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