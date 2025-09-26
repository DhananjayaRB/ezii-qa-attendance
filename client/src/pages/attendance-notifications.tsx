import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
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
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Card, CardContent } from "@/components/ui/card";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Plus,
  Search,
  Edit,
  Trash2,
  Download,
  ArrowLeft,
  GripVertical,
  Move,
  Calendar,
  Eye,
} from "lucide-react";
import { useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { format, getDaysInMonth } from "date-fns";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

// Types and validation schemas
interface AttendanceNotification {
  id: number;
  ruleName: string;
  conditionType: string;
  conditionOperator: string;
  conditionValue: number;
  conditionOperator2?: string;
  conditionValue2?: number;
  conditionUnit: string;
  numberOfInstances: string;
  period: string;
  resetBehavior?: string;
  calendarMonths: string[];
  outcomeType: "reward" | "penalty";
  selectOutcome: string;
  lopDays?: string;
  bonusAmount?: string;
  compOffDays?: string;
  deductLeaveDays?: string;
  leaveType?: string;
  message: string;
  organizationId: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

const notificationSchema = z.object({
  ruleName: z
    .string()
    .min(3, "Rule name must be at least 3 characters")
    .max(30, "Rule name must be at most 30 characters")
    .regex(
      /^[a-zA-Z0-9\s\-_]+$/,
      "Rule name must not contain special characters",
    ),
  conditionType: z.string().min(1, "Condition type is required"),
  conditionOperator: z.string().min(1, "Condition operator is required"),
  conditionValue: z
    .number()
    .positive("Condition value must be a positive number")
    .optional(),
  conditionOperator2: z.string().optional(),
  conditionValue2: z
    .number()
    .positive("Second condition value must be a positive number")
    .optional(),
  conditionUnit: z.string(),
  numberOfInstances: z.string().min(1, "Frequency is required"),
  resetBehavior: z.enum(["reset", "continuous"]).optional(),
  period: z.string().optional(),
  monitorPeriodMode: z.enum(["months", "dateRange"]).default("months"),
  calendarMonths: z.array(z.string()).optional(),
  startDate: z.date().optional(),
  endDate: z.date().optional(),
  dateRanges: z
    .array(
      z.object({
        startDate: z.date(),
        endDate: z.date(),
        months: z.array(z.string()),
      }),
    )
    .optional(),
  outcomeType: z.enum(["reward", "penalty"]),
  selectOutcome: z.string().min(1, "Outcome is required"),
  lopDays: z.number().positive().max(99.99).optional(),
  bonusAmount: z.number().positive().max(99999999.99).optional(),
  compOffDays: z.number().positive().max(99.99).optional(),
  deductLeaveDays: z.number().positive().max(99.99).optional(),
  leaveType: z
    .enum(["Casual leave", "Earned leave", "Privilege leave"])
    .optional(),
  message: z.string().min(1, "Message is required"),
});

type NotificationFormData = z.infer<typeof notificationSchema>;

// Dropdown data based on business rules
const CONDITION_TYPES = [
  { value: "Late by", unit: "minutes" },
  { value: "Early by", unit: "minutes" },
  { value: "Extended break by", unit: "minutes" },
  { value: "Short break by", unit: "minutes" },
  { value: "Worked", unit: "minutes" },
  { value: "Absent for", unit: "days" },
  { value: "Clocked out earlier by", unit: "minutes" },
  { value: "Clocked out later by", unit: "minutes" },
  { value: "Missed clock-in", unit: "days" },
  { value: "Missed clock-out", unit: "days" },
  { value: "Clock-in before shift start", unit: "days" },
  { value: "Clock-out after shift end", unit: "days" },
  { value: "Break not taken", unit: "days" },
  { value: "Break taken outside scheduled time", unit: "days" },
  { value: "Consecutive clock-ins without clock-out", unit: "days" },
  { value: "Consecutive absences without notice", unit: "days" },
  { value: "Overtime exceeds", unit: "hours" },
];

const PERIODS = [
  "Within 7 days",
  "Within 30 days",
  "Within 90 days",
  "Within 180 days",
  "Within a calendar year",
];

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

// Helper function to convert month names to actual dates
const convertMonthsToDateRanges = (
  selectedMonths: string[],
  year: number = 2025,
) => {
  if (selectedMonths.length === 0) return [];

  // Sort months by their index
  const sortedMonths = selectedMonths.sort(
    (a, b) => MONTHS.indexOf(a) - MONTHS.indexOf(b),
  );
  const ranges: Array<{ startDate: Date; endDate: Date; months: string[] }> =
    [];
  let currentRange: {
    startDate: Date;
    endDate: Date;
    months: string[];
  } | null = null;

  for (const month of sortedMonths) {
    const monthIndex = MONTHS.indexOf(month);
    const monthStartDate = new Date(year, monthIndex, 1);
    const monthEndDate = new Date(
      year,
      monthIndex,
      getDaysInMonth(monthStartDate),
    );

    if (!currentRange) {
      // Start a new range
      currentRange = {
        startDate: monthStartDate,
        endDate: monthEndDate,
        months: [month],
      };
    } else {
      // Check if this month is consecutive to the current range
      const lastMonthIndex = MONTHS.indexOf(
        currentRange.months[currentRange.months.length - 1],
      );
      if (monthIndex === lastMonthIndex + 1) {
        // Consecutive month - extend current range
        currentRange.endDate = monthEndDate;
        currentRange.months.push(month);
      } else {
        // Non-consecutive - save current range and start new one
        ranges.push(currentRange);
        currentRange = {
          startDate: monthStartDate,
          endDate: monthEndDate,
          months: [month],
        };
      }
    }
  }

  // Don't forget to add the last range
  if (currentRange) {
    ranges.push(currentRange);
  }

  return ranges;
};

const REWARD_OUTCOMES = ["Send notification", "Bonus", "Award Comp-off"];

const PENALTY_OUTCOMES = ["Send notification", "LOP", "Deduct leave balance"];

const CONDITION_OPERATORS = [
  { value: "=", label: "=" },
  { value: ">", label: ">" },
  { value: "<", label: "<" },
  { value: ">=", label: "≥" },
  { value: "<=", label: "≤" },
];

const INSTANCE_OPTIONS = [
  { value: "every", label: "Every time" },
  { value: "2", label: "Every second time" },
  { value: "3", label: "Every third time" },
  { value: "4", label: "Every fourth time" },
  { value: "5", label: "Every fifth time" },
  { value: "6", label: "Every sixth time" },
  { value: "7", label: "Every seventh time" },
  { value: "8", label: "Every eighth time" },
  { value: "9", label: "Every ninth time" },
  { value: "10", label: "Every tenth time" },
];

// Conditions that use days as unit - no frequency selection needed
const DAY_LEVEL_CONDITIONS = [
  "Absent for",
  "Missed clock-in",
  "Missed clock-out",
  "Clock-in before shift start",
  "Clock-out after shift end",
  "Break not taken",
  "Break taken outside scheduled time",
  "Consecutive clock-ins without clock-out",
  "Consecutive absences without notice",
];

export default function AttendanceNotifications() {
  const [activeTab, setActiveTab] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<AttendanceNotification | null>(
    null,
  );
  const [viewingItem, setViewingItem] = useState<AttendanceNotification | null>(
    null,
  );
  const [selectedItems, setSelectedItems] = useState<Set<number>>(new Set());
  const [deleteConfirmItem, setDeleteConfirmItem] =
    useState<AttendanceNotification | null>(null);
  const [monitorPeriodMode, setMonitorPeriodMode] = useState<
    "months" | "dateRange"
  >("months");
  const [startDate, setStartDate] = useState<Date | undefined>();
  const [endDate, setEndDate] = useState<Date | undefined>();
  const [showSecondOperator, setShowSecondOperator] = useState(false);

  const [, navigate] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Form setup
  const form = useForm<NotificationFormData>({
    resolver: zodResolver(notificationSchema),
    defaultValues: {
      ruleName: "",
      conditionType: "",
      conditionOperator: "=",
      conditionOperator2: "=",
      conditionValue: 1,
      conditionValue2: 1,
      conditionUnit: "minutes",
      numberOfInstances: "every",
      resetBehavior: "reset",
      period: "",
      monitorPeriodMode: "months",
      calendarMonths: [],
      startDate: undefined,
      endDate: undefined,
      dateRanges: [],
      outcomeType: "penalty",
      selectOutcome: "",
      lopDays: undefined,
      bonusAmount: undefined,
      compOffDays: undefined,
      deductLeaveDays: undefined,
      leaveType: undefined,
      message: "",
    },
  });

  // API queries and mutations
  const { data: notifications = [], isLoading } = useQuery({
    queryKey: ["/api/attendance-notifications"],
    queryFn: async () => {
      const response = await apiRequest("GET", "/api/attendance-notifications");
      return response.json();
    },
    refetchOnMount: 'always',
    staleTime: 0,
    refetchOnWindowFocus: true
  });

  const createMutation = useMutation({
    mutationFn: async (data: NotificationFormData) => {
      console.log("🚀 FRONTEND: About to make POST request to /api/attendance-notifications with data:", data);
      const response = await apiRequest("POST", "/api/attendance-notifications", data);
      console.log("✅ FRONTEND: Create response status:", response.status);
      const result = await response.json();
      console.log("📊 FRONTEND: Create response data:", result);
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["/api/attendance-notifications"],
      });
      toast({
        title: "Success",
        description: "Notification rule created successfully",
      });
      setIsCreateModalOpen(false);
      form.reset();
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create notification rule",
        variant: "destructive",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({
      id,
      data,
    }: {
      id: number;
      data: NotificationFormData;
    }) => {
      console.log(`🚀 FRONTEND: About to make PUT request to /api/attendance-notifications/${id} with data:`, data);
      const response = await apiRequest("PUT", `/api/attendance-notifications/${id}`, data);
      console.log("✅ FRONTEND: Update response status:", response.status);
      const result = await response.json();
      console.log("📊 FRONTEND: Update response data:", result);
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["/api/attendance-notifications"],
      });
      toast({
        title: "Success",
        description: "Notification rule updated successfully",
      });
      setIsCreateModalOpen(false);  // Close the modal
      setEditingItem(null);
      form.reset();
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update notification rule",
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      console.log(`🚀 FRONTEND: About to make DELETE request to /api/attendance-notifications/${id}`);
      const response = await apiRequest("DELETE", `/api/attendance-notifications/${id}`);
      console.log("✅ FRONTEND: Delete response status:", response.status);
      const result = await response.json();
      console.log("📊 FRONTEND: Delete response data:", result);
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["/api/attendance-notifications"],
      });
      toast({
        title: "Success",
        description: "Notification rule deleted successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete notification rule",
        variant: "destructive",
      });
    },
  });

  // Data filtering
  const tabs = [
    { id: "all", label: "All" },
    { id: "penalty", label: "Penalty" },
    { id: "reward", label: "Reward" },
  ];

  const filteredData = notifications.filter((item: AttendanceNotification) => {
    const searchLower = searchQuery.toLowerCase();
    const matchesSearch =
      searchQuery === "" ||
      item.ruleName.toLowerCase().includes(searchLower) ||
      item.conditionType.toLowerCase().includes(searchLower) ||
      item.conditionOperator.toLowerCase().includes(searchLower) ||
      item.conditionValue.toString().toLowerCase().includes(searchLower) ||
      (item.conditionOperator2 && item.conditionOperator2.toLowerCase().includes(searchLower)) ||
      (item.conditionValue2 && item.conditionValue2.toString().toLowerCase().includes(searchLower)) ||
      item.conditionUnit.toLowerCase().includes(searchLower) ||
      item.selectOutcome.toLowerCase().includes(searchLower) ||
      item.outcomeType.toLowerCase().includes(searchLower) ||
      item.message.toLowerCase().includes(searchLower) ||
      (item.numberOfInstances === "every"
        ? "every time"
        : item.numberOfInstances === "1"
          ? "1st time"
          : item.numberOfInstances === "2"
            ? "2nd time"
            : item.numberOfInstances === "3"
              ? "3rd time"
              : `${item.numberOfInstances}th time`
      )
        .toLowerCase()
        .includes(searchLower);

    const matchesTab = activeTab === "all" || item.outcomeType === activeTab;
    return matchesSearch && matchesTab;
  });

  // Event handlers
  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedItems(
        new Set(filteredData.map((item: AttendanceNotification) => item.id)),
      );
    } else {
      setSelectedItems(new Set());
    }
  };

  const handleSelectItem = (id: number, checked: boolean) => {
    const newSelectedItems = new Set(selectedItems);
    if (checked) {
      newSelectedItems.add(id);
    } else {
      newSelectedItems.delete(id);
    }
    setSelectedItems(newSelectedItems);
  };

  const isAllSelected =
    filteredData.length > 0 &&
    filteredData.every((item: AttendanceNotification) =>
      selectedItems.has(item.id),
    );
  const isIndeterminate =
    filteredData.some((item: AttendanceNotification) =>
      selectedItems.has(item.id),
    ) && !isAllSelected;

  const exportToExcel = () => {
    const selectedData = filteredData.filter((item: AttendanceNotification) =>
      selectedItems.has(item.id),
    );

    if (selectedData.length === 0) {
      alert("Please select items to export");
      return;
    }

    const exportData = selectedData.map((item: AttendanceNotification) => ({
      "Rule Name": item.ruleName,
      "Condition Type": item.conditionType,
      "Condition": `${item.conditionOperator === "=" ? "equals" : 
                     item.conditionOperator === ">" ? "more than" :
                     item.conditionOperator === "<" ? "less than" :
                     item.conditionOperator === ">=" ? "more than or equal to" :
                     item.conditionOperator === "<=" ? "less than or equal to" :
                     item.conditionOperator} ${item.conditionValue} ${item.conditionUnit}${
                       item.conditionOperator2 && item.conditionValue2 
                         ? ` & ${item.conditionOperator2 === "=" ? "equals" : 
                              item.conditionOperator2 === ">" ? "more than" :
                              item.conditionOperator2 === "<" ? "less than" :
                              item.conditionOperator2 === ">=" ? "more than or equal to" :
                              item.conditionOperator2 === "<=" ? "less than or equal to" :
                              item.conditionOperator2} ${item.conditionValue2} ${item.conditionUnit}`
                         : ""
                     }`,
      Instances: item.numberOfInstances,
      Period: item.period,
      Months: Array.isArray(item.calendarMonths)
        ? item.calendarMonths.join(", ")
        : item.calendarMonths,
      "Outcome Type": item.outcomeType,
      Outcome: item.selectOutcome,
      Message: item.message,
    }));

    const headers = Object.keys(exportData[0] || {});
    const csvContent = [
      headers.join(","),
      ...exportData.map((row: any) =>
        headers.map((header) => `"${row[header] || ""}"`).join(","),
      ),
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute(
      "download",
      `attendance-notifications-${new Date().toISOString().split("T")[0]}.csv`,
    );
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleEdit = (item: AttendanceNotification) => {
    setEditingItem(item);
    setShowSecondOperator(!!item.conditionOperator2); // Show second operator if it exists
    const calendarMonthsArray =
      typeof item.calendarMonths === "string"
        ? JSON.parse(item.calendarMonths)
        : item.calendarMonths;

    form.reset({
      ruleName: item.ruleName,
      conditionType: item.conditionType,
      conditionOperator: item.conditionOperator,
      conditionValue: item.conditionValue,
      conditionOperator2: item.conditionOperator2 || "",
      conditionValue2: item.conditionValue2 || undefined,
      conditionUnit: item.conditionUnit,
      numberOfInstances: item.numberOfInstances,
      period: item.period || "",
      resetBehavior: (item.resetBehavior as "reset" | "continuous") || "reset",
      calendarMonths: calendarMonthsArray,
      outcomeType: item.outcomeType,
      selectOutcome: item.selectOutcome,
      bonusAmount: item.bonusAmount ? parseFloat(item.bonusAmount) : undefined,
      lopDays: item.lopDays ? parseFloat(item.lopDays) : undefined,
      compOffDays: item.compOffDays ? parseFloat(item.compOffDays) : undefined,
      deductLeaveDays: item.deductLeaveDays
        ? parseFloat(item.deductLeaveDays)
        : undefined,
      leaveType:
        (item.leaveType as
          | "Casual leave"
          | "Earned leave"
          | "Privilege leave"
          | undefined) || undefined,
      message: item.message,
    });
    setIsCreateModalOpen(true);
  };

  const handleSubmit = (data: NotificationFormData) => {
    if (editingItem) {
      updateMutation.mutate({ id: editingItem.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const handleDelete = (item: AttendanceNotification) => {
    setDeleteConfirmItem(item);
  };

  const confirmDelete = () => {
    if (deleteConfirmItem) {
      deleteMutation.mutate(deleteConfirmItem.id);
      setDeleteConfirmItem(null);
    }
  };

  const handleConditionTypeChange = (value: string) => {
    const conditionType = CONDITION_TYPES.find((ct) => ct.value === value);
    if (conditionType) {
      form.setValue("conditionType", value);
      form.setValue("conditionUnit", conditionType.unit);
    }
  };

  const handleOutcomeTypeChange = (value: "reward" | "penalty") => {
    form.setValue("outcomeType", value);
    form.setValue("selectOutcome", ""); // Reset outcome when type changes
  };

  const handleCalendarMonthsChange = (month: string, checked: boolean) => {
    const currentMonths = form.getValues("calendarMonths") || [];
    let updatedMonths: string[];

    if (month === "All") {
      updatedMonths = checked ? MONTHS : [];
    } else {
      updatedMonths = checked
        ? [...currentMonths, month]
        : currentMonths.filter((m) => m !== month);
    }

    form.setValue("calendarMonths", updatedMonths);

    // Convert months to date ranges when in month selection mode
    if (monitorPeriodMode === "months") {
      const dateRanges = convertMonthsToDateRanges(updatedMonths);
      form.setValue("dateRanges", dateRanges);
    }
  };

  const selectedMonths = form.watch("calendarMonths") || [];
  const outcomeType = form.watch("outcomeType");
  const availableOutcomes =
    outcomeType === "reward" ? REWARD_OUTCOMES : PENALTY_OUTCOMES;

  return (
    <div className="space-y-4 sm:space-y-6 max-w-7xl mx-auto px-4 sm:px-0">
      {/* Header matching RESOLVE design */}
      <div className="flex flex-col space-y-3 sm:space-y-4">
        <div className="flex items-center gap-4 mb-2 sm:mb-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate("/configuration")}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-900"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">Back to Configuration</span>
            <span className="sm:hidden">Back</span>
          </Button>
        </div>
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="min-w-0 flex-1">
            <h1 className="text-xl sm:text-2xl font-semibold text-gray-900">
              Attendance Notifications
            </h1>
            <p className="text-sm text-gray-600 mt-1">
              Configure attendance-based notification rules with rewards and
              penalties
            </p>
          </div>
          <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
            <Button
              onClick={exportToExcel}
              size="sm"
              variant="outline"
              className="flex items-center gap-2"
              disabled={selectedItems.size === 0}
            >
              <Download className="h-4 w-4" />
              <span className="hidden sm:inline">Export ({selectedItems.size})</span>
              <span className="sm:hidden">({selectedItems.size})</span>
            </Button>
            <Button
              onClick={() => {
                setEditingItem(null);
                setShowSecondOperator(false);
                form.reset({
                  ruleName: "",
                  conditionType: "",
                  conditionOperator: "=",
                  conditionValue: 1,
                  conditionUnit: "minutes",
                  numberOfInstances: "every",
                  resetBehavior: "reset",
                  period: "",
                  monitorPeriodMode: "months",
                  calendarMonths: [],
                  startDate: undefined,
                  endDate: undefined,
                  dateRanges: [],
                  outcomeType: "penalty",
                  selectOutcome: "",
                  lopDays: undefined,
                  bonusAmount: undefined,
                  compOffDays: undefined,
                  deductLeaveDays: undefined,
                  leaveType: undefined,
                  message: "",
                });
                setIsCreateModalOpen(true);
              }}
              size="sm"
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white"
            >
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">Create</span>
            </Button>
          </div>
        </div>
        {/* Tabs matching RESOLVE design */}
        <div className="flex items-center gap-3 sm:gap-6 border-b border-gray-200 overflow-x-auto">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`pb-2 px-1 font-medium text-sm transition-colors duration-200 border-b-2 whitespace-nowrap ${
                activeTab === tab.id
                  ? "text-blue-600 border-blue-600"
                  : "text-gray-500 border-transparent hover:text-gray-700"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Search controls */}
        <div className="flex items-center">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search rules, conditions, outcomes..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 w-full"
            />
          </div>
        </div>
      </div>

      {/* Table matching RESOLVE design */}
      <div className="bg-white rounded-lg border border-gray-200">
        <div className="overflow-x-auto">
          {isLoading ? (
            <div className="text-center py-8 sm:py-12 px-4">
              <div className="text-gray-500">Loading...</div>
            </div>
          ) : filteredData.length === 0 ? (
            <div className="text-center py-8 sm:py-12 px-4">
              <div className="text-gray-500 text-base sm:text-lg mb-2">
                No records found
              </div>
              <p className="text-gray-400 text-sm">
                {searchQuery
                  ? `No results found for "${searchQuery}" in ${activeTab === "all" ? "all records" : activeTab + " rules"}`
                  : `No ${activeTab === "all" ? "notification rules" : activeTab + " rules"} available yet`}
              </p>
            </div>
          ) : (
            <>
              {/* Desktop Table View */}
              <div className="hidden lg:block">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200 bg-gray-50">
                      <th className="px-3 xl:px-6 py-3 text-left">
                        <Checkbox
                          checked={isAllSelected}
                          onCheckedChange={handleSelectAll}
                          ref={(el) => {
                            if (el) (el as any).indeterminate = isIndeterminate;
                          }}
                        />
                      </th>
                      <th className="px-3 xl:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Rule Name
                      </th>
                      <th className="px-3 xl:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Condition
                      </th>
                      <th className="px-3 xl:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider hidden xl:table-cell">
                        Frequency
                      </th>
                      <th className="px-3 xl:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Type
                      </th>
                      <th className="px-3 xl:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider hidden xl:table-cell">
                        Outcome
                      </th>
                      <th className="px-3 xl:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {filteredData.map((item: AttendanceNotification) => (
                      <tr key={item.id} className="hover:bg-gray-50">
                        <td className="px-3 xl:px-6 py-4">
                          <Checkbox
                            checked={selectedItems.has(item.id)}
                            onCheckedChange={(checked) =>
                              handleSelectItem(item.id, !!checked)
                            }
                          />
                        </td>
                        <td className="px-3 xl:px-6 py-4">
                          <div className="text-sm font-medium text-gray-900">
                            {item.ruleName}
                          </div>
                        </td>
                        <td className="px-3 xl:px-6 py-4 text-sm text-gray-500">
                          <div className="flex flex-col">
                            <span className="font-medium text-gray-700">{item.conditionType}</span>
                            <span className="text-xs text-gray-500 mt-1">
                              {item.conditionOperator === "=" ? "equals" : 
                               item.conditionOperator === ">" ? "more than" :
                               item.conditionOperator === "<" ? "less than" :
                               item.conditionOperator === ">=" ? "more than or equal to" :
                               item.conditionOperator === "<=" ? "less than or equal to" :
                               item.conditionOperator} {item.conditionValue} {item.conditionUnit}
                              {item.conditionOperator2 && item.conditionValue2 && (
                                <>
                                  {" & "}
                                  {item.conditionOperator2 === "=" ? "equals" : 
                                   item.conditionOperator2 === ">" ? "more than" :
                                   item.conditionOperator2 === "<" ? "less than" :
                                   item.conditionOperator2 === ">=" ? "more than or equal to" :
                                   item.conditionOperator2 === "<=" ? "less than or equal to" :
                                   item.conditionOperator2} {item.conditionValue2} {item.conditionUnit}
                                </>
                              )}
                            </span>
                          </div>
                        </td>
                        <td className="px-3 xl:px-6 py-4 text-sm text-gray-500 hidden xl:table-cell">
                          {item.numberOfInstances === "every"
                            ? "Every time"
                            : item.numberOfInstances === "1"
                              ? "1st time"
                              : item.numberOfInstances === "2"
                                ? "2nd time"
                                : item.numberOfInstances === "3"
                                  ? "3rd time"
                                  : `${item.numberOfInstances}th time`}
                          {item.period &&
                            item.numberOfInstances !== "every" &&
                            ` in ${item.period}`}
                        </td>
                        <td className="px-3 xl:px-6 py-4 text-sm text-gray-500">
                          <Badge
                            variant={
                              item.outcomeType === "reward"
                                ? "default"
                                : "destructive"
                            }
                          >
                            {item.outcomeType === "reward" ? "Reward" : "Penalty"}
                          </Badge>
                        </td>
                        <td className="px-3 xl:px-6 py-4 text-sm text-gray-500 hidden xl:table-cell">
                          <div className="flex flex-col">
                            <span>
                              {item.selectOutcome}
                              {item.selectOutcome === "LOP" &&
                                item.lopDays &&
                                ` (${item.lopDays} days)`}
                              {item.selectOutcome === "Bonus" &&
                                item.bonusAmount &&
                                ` (₹${parseFloat(item.bonusAmount).toFixed(2)})`}
                              {item.selectOutcome === "Award Comp-off" &&
                                item.compOffDays &&
                                ` (${item.compOffDays} days)`}
                              {item.selectOutcome === "Deduct leave balance" &&
                                item.deductLeaveDays &&
                                ` (${item.deductLeaveDays} days)`}
                            </span>
                          </div>
                        </td>
                        <td className="px-3 xl:px-6 py-4 text-sm text-gray-500">
                          <div className="flex gap-2">
                            <button
                              onClick={() => setViewingItem(item)}
                              className="text-blue-600 hover:text-blue-900"
                              title="View Details"
                            >
                              <Eye className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => handleEdit(item)}
                              className="text-blue-600 hover:text-blue-900"
                              title="Edit"
                            >
                              <Edit className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => handleDelete(item)}
                              className="text-red-600 hover:text-red-900"
                              title="Delete"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile and Tablet Card View */}
              <div className="lg:hidden">
                <div className="space-y-4 p-4">
                  {filteredData.map((item: AttendanceNotification) => (
                    <div key={item.id} className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <Checkbox
                            checked={selectedItems.has(item.id)}
                            onCheckedChange={(checked) =>
                              handleSelectItem(item.id, !!checked)
                            }
                          />
                          <div>
                            <h3 className="text-sm font-medium text-gray-900">{item.ruleName}</h3>
                            <p className="text-xs text-gray-500">{item.conditionType}</p>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => setViewingItem(item)}
                            className="text-blue-600 hover:text-blue-900"
                            title="View Details"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleEdit(item)}
                            className="text-blue-600 hover:text-blue-900"
                            title="Edit"
                          >
                            <Edit className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(item)}
                            className="text-red-600 hover:text-red-900"
                            title="Delete"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                      <div className="space-y-2 text-xs">
                        <div>
                          <span className="text-gray-500">Condition:</span>{" "}
                          {item.conditionOperator === "=" ? "equals" : 
                           item.conditionOperator === ">" ? "more than" :
                           item.conditionOperator === "<" ? "less than" :
                           item.conditionOperator === ">=" ? "more than or equal to" :
                           item.conditionOperator === "<=" ? "less than or equal to" :
                           item.conditionOperator} {item.conditionValue} {item.conditionUnit}
                          {item.conditionOperator2 && item.conditionValue2 && (
                            <>
                              {" & "}
                              {item.conditionOperator2 === "=" ? "equals" : 
                               item.conditionOperator2 === ">" ? "more than" :
                               item.conditionOperator2 === "<" ? "less than" :
                               item.conditionOperator2 === ">=" ? "more than or equal to" :
                               item.conditionOperator2 === "<=" ? "less than or equal to" :
                               item.conditionOperator2} {item.conditionValue2} {item.conditionUnit}
                            </>
                          )}
                        </div>
                        <div className="flex justify-between">
                          <div>
                            <span className="text-gray-500">Type:</span>{" "}
                            <Badge
                              variant={
                                item.outcomeType === "reward"
                                  ? "default"
                                  : "destructive"
                              }
                              className="text-xs"
                            >
                              {item.outcomeType === "reward" ? "Reward" : "Penalty"}
                            </Badge>
                          </div>
                          <div>
                            <span className="text-gray-500">Frequency:</span>{" "}
                            {item.numberOfInstances === "every"
                              ? "Every time"
                              : item.numberOfInstances === "1"
                                ? "1st time"
                                : item.numberOfInstances === "2"
                                  ? "2nd time"
                                  : item.numberOfInstances === "3"
                                    ? "3rd time"
                                    : `${item.numberOfInstances}th time`}
                          </div>
                        </div>
                        <div>
                          <span className="text-gray-500">Outcome:</span>{" "}
                          {item.selectOutcome}
                          {item.selectOutcome === "LOP" &&
                            item.lopDays &&
                            ` (${item.lopDays} days)`}
                          {item.selectOutcome === "Bonus" &&
                            item.bonusAmount &&
                            ` (₹${parseFloat(item.bonusAmount).toFixed(2)})`}
                          {item.selectOutcome === "Award Comp-off" &&
                            item.compOffDays &&
                            ` (${item.compOffDays} days)`}
                          {item.selectOutcome === "Deduct leave balance" &&
                            item.deductLeaveDays &&
                            ` (${item.deductLeaveDays} days)`}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Create/Edit Modal */}
      <Dialog
        open={isCreateModalOpen}
        onOpenChange={(open) => {
          setIsCreateModalOpen(open);
          if (!open) {
            setShowSecondOperator(false);
          }
        }}
      >
        <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingItem ? "Edit" : "Create"} Notification Rule
            </DialogTitle>
            <DialogDescription>
              Build your rule by clicking on the options below, then configure
              the outcome
            </DialogDescription>
          </DialogHeader>

          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(handleSubmit)}
              className="space-y-6"
            >
              {/* Rule Name */}
              <div className="mb-6">
                <FormField
                  control={form.control}
                  name="ruleName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Rule Name *</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          placeholder="Enter rule name"
                          className="max-w-md"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Rule Builder - Horizontal Dropdown Layout */}
              <div className="mb-8">
                <h3 className="text-lg font-semibold mb-4">Build Your Rule</h3>

                {/* Dynamic Layout Based on Visible Fields */}
                <div className="flex flex-col lg:flex-row gap-3 mb-6 lg:items-end">
                  {/* Condition Type Dropdown */}
                  <FormField
                    control={form.control}
                    name="conditionType"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Condition *</FormLabel>
                        <Select
                          onValueChange={(value) => {
                            field.onChange(value);
                            const selectedCondition = CONDITION_TYPES.find(
                              (c) => c.value === value,
                            );
                            if (selectedCondition) {
                              form.setValue(
                                "conditionUnit",
                                selectedCondition.unit,
                              );
                            }
                          }}
                          value={field.value}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select condition" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {CONDITION_TYPES.map((condition) => (
                              <SelectItem
                                key={condition.value}
                                value={condition.value}
                              >
                                {condition.value}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {/* Operator Dropdown - Only show when value is also shown */}
                  {!DAY_LEVEL_CONDITIONS.includes(
                    form.watch("conditionType"),
                  ) && (
                    <FormField
                      control={form.control}
                      name="conditionOperator"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Operator *</FormLabel>
                          <Select
                            onValueChange={field.onChange}
                            value={field.value}
                          >
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select operator" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {CONDITION_OPERATORS.map((operator) => (
                                <SelectItem
                                  key={operator.value}
                                  value={operator.value}
                                >
                                  <span className="font-mono">
                                    {operator.label}
                                  </span>
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  )}

                  {/* Value Input - Hidden for day-level conditions */}
                  {!DAY_LEVEL_CONDITIONS.includes(
                    form.watch("conditionType"),
                  ) && (
                    <FormField
                      control={form.control}
                      name="conditionValue"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Value *</FormLabel>
                          <FormControl>
                            <div className="relative flex-1 min-w-28 max-w-36">
                              <Input
                                type="number"
                                min="1"
                                {...field}
                                onChange={(e) =>
                                  field.onChange(parseInt(e.target.value))
                                }
                                placeholder="Enter"
                                className="pr-16 w-full [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                style={{ MozAppearance: "textfield" }}
                              />
                              {form.watch("conditionUnit") && (
                                <div className="absolute right-8 top-1/2 transform -translate-y-1/2 text-sm text-gray-500 pointer-events-none">
                                  {form.watch("conditionUnit")}
                                </div>
                              )}
                              <div className="absolute right-2 top-1/2 transform -translate-y-1/2 flex flex-col">
                                <button
                                  type="button"
                                  className="w-4 h-3 text-xs text-gray-400 hover:text-gray-600 leading-none"
                                  onClick={() => {
                                    const currentValue = field.value || 1;
                                    field.onChange(currentValue + 1);
                                  }}
                                >
                                  ▲
                                </button>
                                <button
                                  type="button"
                                  className="w-4 h-3 text-xs text-gray-400 hover:text-gray-600 leading-none"
                                  onClick={() => {
                                    const currentValue = field.value || 1;
                                    if (currentValue > 1) {
                                      field.onChange(currentValue - 1);
                                    }
                                  }}
                                >
                                  ▼
                                </button>
                              </div>
                            </div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  )}

                  {/* Instance Frequency Dropdown - Show for all conditions */}
                  <FormField
                    control={form.control}
                    name="numberOfInstances"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Frequency *</FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          value={field.value}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select frequency" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {INSTANCE_OPTIONS.map((instance) => (
                              <SelectItem
                                key={instance.value}
                                value={instance.value}
                              >
                                {instance.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {/* Period Selection - Only show for frequencies other than "Every time" */}
                  {form.watch("numberOfInstances") !== "every" && (
                    <FormField
                      control={form.control}
                      name="period"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Period *</FormLabel>
                          <Select
                            onValueChange={field.onChange}
                            value={field.value}
                          >
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select period" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {PERIODS.map((period) => (
                                <SelectItem key={period} value={period}>
                                  {period}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  )}

                  {/* Reset Behavior - Only show for frequencies other than "Every time" */}
                  {form.watch("numberOfInstances") !== "every" && (
                    <FormField
                      control={form.control}
                      name="resetBehavior"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>
                            Behavior *
                            <div className="relative group inline-block ml-1">
                              <span className="cursor-help text-gray-400 hover:text-gray-600">
                                ⓘ
                              </span>
                              <div className="absolute bottom-6 right-0 w-64 p-2 bg-gray-800 text-white text-xs rounded shadow-lg opacity-0 group-hover:opacity-100 transition-opacity z-50 pointer-events-none">
                                <strong>Reset after trigger:</strong> Counter
                                resets once rule triggers
                                <br />
                                <strong>Continuous processing:</strong> Keeps
                                triggering every nth occurrence
                              </div>
                            </div>
                          </FormLabel>
                          <Select
                            onValueChange={field.onChange}
                            value={field.value}
                          >
                            <FormControl>
                              <SelectTrigger className="min-w-52">
                                <SelectValue placeholder="Select behavior" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="reset">
                                Reset after trigger
                              </SelectItem>
                              <SelectItem value="continuous">
                                <div className="text-left w-full">
                                  Continuous processing
                                </div>
                              </SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  )}
                </div>

                {/* Add Operator and Value Button - Show whenever operator field is visible and second operator not shown */}
                {!DAY_LEVEL_CONDITIONS.includes(form.watch("conditionType")) &&
                  !showSecondOperator && (
                    <div className="flex justify-start mb-4">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="text-blue-600 border-blue-600 hover:bg-blue-50 px-2 py-1 text-xs h-6"
                        onClick={() => setShowSecondOperator(true)}
                      >
                        Add operator and value
                      </Button>
                    </div>
                  )}

                {/* Second Operator and Value Row - Only show when button is clicked */}
                {!DAY_LEVEL_CONDITIONS.includes(form.watch("conditionType")) &&
                  showSecondOperator && (
                    <div className="flex flex-col lg:flex-row gap-3 mb-4 lg:items-end">
                      {/* Condition Type Field - Hidden placeholder to match first row spacing */}
                      <FormField
                        control={form.control}
                        name="conditionType"
                        render={({ field }) => (
                          <FormItem className="lg:w-auto flex-shrink-0">
                            <FormLabel className="invisible">Condition *</FormLabel>
                            <div className="invisible">
                              <Select>
                                <FormControl>
                                  <SelectTrigger>
                                    <SelectValue />
                                  </SelectTrigger>
                                </FormControl>
                              </Select>
                            </div>
                          </FormItem>
                        )}
                      />

                      {/* Second Operator Dropdown - Matches first operator position */}
                      <FormField
                        control={form.control}
                        name="conditionOperator2"
                        render={({ field }) => (
                          <FormItem className="flex-shrink-0 w-auto">
                            <FormLabel>Operator *</FormLabel>
                            <Select
                              onValueChange={field.onChange}
                              value={field.value || "="}
                              defaultValue="="
                            >
                              <FormControl>
                                <SelectTrigger className="w-[75px]">
                                  <SelectValue />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {CONDITION_OPERATORS.map((operator) => (
                                  <SelectItem
                                    key={operator.value}
                                    value={operator.value}
                                  >
                                    <span className="font-mono">
                                      {operator.label}
                                    </span>
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      {/* Second Value Input - Matches first value position */}
                      <FormField
                        control={form.control}
                        name="conditionValue2"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Value *</FormLabel>
                            <FormControl>
                              <div className="relative flex-1 min-w-28 max-w-36">
                                <Input
                                  type="number"
                                  min="1"
                                  {...field}
                                  onChange={(e) =>
                                    field.onChange(parseInt(e.target.value))
                                  }
                                  placeholder="Enter"
                                  className="pr-16 w-full [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                  style={{ MozAppearance: "textfield" }}
                                />
                                {form.watch("conditionUnit") && (
                                  <div className="absolute right-8 top-1/2 transform -translate-y-1/2 text-sm text-gray-500 pointer-events-none">
                                    {form.watch("conditionUnit")}
                                  </div>
                                )}
                                <div className="absolute right-2 top-1/2 transform -translate-y-1/2 flex flex-col">
                                  <button
                                    type="button"
                                    className="w-4 h-3 text-xs text-gray-400 hover:text-gray-600 leading-none"
                                    onClick={() => {
                                      const currentValue = field.value || 1;
                                      field.onChange(currentValue + 1);
                                    }}
                                  >
                                    ▲
                                  </button>
                                  <button
                                    type="button"
                                    className="w-4 h-3 text-xs text-gray-400 hover:text-gray-600 leading-none"
                                    onClick={() => {
                                      const currentValue = field.value || 1;
                                      if (currentValue > 1) {
                                        field.onChange(currentValue - 1);
                                      }
                                    }}
                                  >
                                    ▼
                                  </button>
                                </div>
                              </div>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      {/* Remove Second Operator Button - Vertically centered with fields */}
                      <div className="flex items-end pb-1">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="text-red-600 border-red-600 hover:bg-red-50 px-2 py-1 text-xs h-6"
                          onClick={() => setShowSecondOperator(false)}
                        >
                          Remove
                        </Button>
                      </div>
                    </div>
                  )}

                {/* Formula Preview */}
                {form.watch("conditionType") && (
                  <div className="bg-blue-50 dark:bg-blue-950/30 p-4 rounded-lg border-2 border-blue-200 dark:border-blue-800 mb-6">
                    <h4 className="font-medium mb-2 text-blue-700 dark:text-blue-300">
                      Formula Preview
                    </h4>
                    <div className="text-lg font-medium text-gray-700 dark:text-gray-300">
                      <span className="text-blue-600 dark:text-blue-400">
                        {form.watch("conditionType")}
                        {!DAY_LEVEL_CONDITIONS.includes(
                          form.watch("conditionType"),
                        ) &&
                          form.watch("conditionOperator") && (
                            <>
                              {" "}
                              {
                                CONDITION_OPERATORS.find(
                                  (op) =>
                                    op.value ===
                                    form.watch("conditionOperator"),
                                )?.label
                              }{" "}
                              {form.watch("conditionValue")}{" "}
                              {form.watch("conditionUnit")}
                              {/* Second condition if present */}
                              {showSecondOperator && 
                                form.watch("conditionOperator2") && 
                                form.watch("conditionValue2") && (
                                <>
                                  <span className="text-gray-500 mx-2">&</span>
                                  {
                                    CONDITION_OPERATORS.find(
                                      (op) =>
                                        op.value ===
                                        form.watch("conditionOperator2"),
                                    )?.label
                                  }{" "}
                                  {form.watch("conditionValue2")}{" "}
                                  {form.watch("conditionUnit")}
                                </>
                              )}
                            </>
                          )}
                      </span>
                      {form.watch("numberOfInstances") && (
                        <>
                          <span className="text-gray-500 mx-2">•</span>
                          <span className="text-purple-600 dark:text-purple-400">
                            {
                              INSTANCE_OPTIONS.find(
                                (inst) =>
                                  inst.value ===
                                  form.watch("numberOfInstances"),
                              )?.label
                            }
                          </span>
                        </>
                      )}
                      {form.watch("numberOfInstances") !== "every" &&
                        form.watch("period") && (
                          <>
                            <span className="text-gray-500 mx-2">•</span>
                            <span className="text-green-600 dark:text-green-400">
                              {form.watch("period")}
                            </span>
                          </>
                        )}
                      {form.watch("numberOfInstances") !== "every" &&
                        form.watch("resetBehavior") && (
                          <>
                            <span className="text-gray-500 mx-2">•</span>
                            <span className="text-orange-600 dark:text-orange-400">
                              {form.watch("resetBehavior") === "continuous"
                                ? "Continuous"
                                : "Reset after trigger"}
                            </span>
                          </>
                        )}
                    </div>
                  </div>
                )}
              </div>

              {/* Monitor Period */}
              <FormField
                control={form.control}
                name="monitorPeriodMode"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Monitor Period *</FormLabel>
                    <Card>
                      <CardContent className="p-4">
                        {/* Toggle Mode Selection */}
                        <div className="flex gap-4 mb-4">
                          <label className="flex items-center space-x-2 cursor-pointer">
                            <input
                              type="radio"
                              value="months"
                              checked={monitorPeriodMode === "months"}
                              onChange={() => {
                                setMonitorPeriodMode("months");
                                field.onChange("months");
                              }}
                              className="text-blue-600"
                            />
                            <span className="text-sm font-medium">
                              Month Selection
                            </span>
                          </label>
                          <label className="flex items-center space-x-2 cursor-pointer">
                            <input
                              type="radio"
                              value="dateRange"
                              checked={monitorPeriodMode === "dateRange"}
                              onChange={() => {
                                setMonitorPeriodMode("dateRange");
                                field.onChange("dateRange");
                              }}
                              className="text-blue-600"
                            />
                            <span className="text-sm font-medium">
                              Specify Date Range
                            </span>
                          </label>
                        </div>

                        {/* Month Selection Mode */}
                        {monitorPeriodMode === "months" && (
                          <div className="space-y-3">
                            <div className="grid grid-cols-4 gap-3">
                              <div className="flex items-center space-x-2">
                                <Checkbox
                                  id="all-months"
                                  checked={
                                    selectedMonths.length === MONTHS.length
                                  }
                                  onCheckedChange={(checked) =>
                                    handleCalendarMonthsChange("All", !!checked)
                                  }
                                />
                                <label
                                  htmlFor="all-months"
                                  className="text-sm font-medium"
                                >
                                  All
                                </label>
                              </div>
                              {MONTHS.map((month) => (
                                <div
                                  key={month}
                                  className="flex items-center space-x-2"
                                >
                                  <Checkbox
                                    id={month}
                                    checked={selectedMonths.includes(month)}
                                    onCheckedChange={(checked) =>
                                      handleCalendarMonthsChange(
                                        month,
                                        !!checked,
                                      )
                                    }
                                  />
                                  <label htmlFor={month} className="text-sm">
                                    {month}
                                  </label>
                                </div>
                              ))}
                            </div>

                            {/* Selection Summary */}
                            <div className="text-sm text-gray-600 bg-gray-50 dark:bg-gray-800 p-2 rounded">
                              {selectedMonths.length === 0 &&
                                "No months selected"}
                              {selectedMonths.length === 12 &&
                                "All months selected"}
                              {selectedMonths.length > 0 &&
                                selectedMonths.length < 12 &&
                                `${selectedMonths.length} month${selectedMonths.length > 1 ? "s" : ""} selected: ${selectedMonths.join(", ")}`}
                            </div>
                          </div>
                        )}

                        {/* Date Range Mode */}
                        {monitorPeriodMode === "dateRange" && (
                          <div className="space-y-3">
                            <div className="grid grid-cols-2 gap-4">
                              <div>
                                <label className="text-sm font-medium text-gray-700 dark:text-gray-300 block mb-2">
                                  Start Date
                                </label>
                                <Popover>
                                  <PopoverTrigger asChild>
                                    <Button
                                      variant="outline"
                                      className={cn(
                                        "w-full justify-start text-left font-normal",
                                        !startDate && "text-muted-foreground",
                                      )}
                                    >
                                      <Calendar className="mr-2 h-4 w-4" />
                                      {startDate
                                        ? format(startDate, "dd-MMM-yyyy")
                                        : "Select start date"}
                                    </Button>
                                  </PopoverTrigger>
                                  <PopoverContent
                                    className="w-auto p-0"
                                    align="start"
                                  >
                                    <CalendarComponent
                                      mode="single"
                                      selected={startDate}
                                      onSelect={(date) => {
                                        setStartDate(date);
                                        form.setValue("startDate", date);
                                      }}
                                      initialFocus
                                    />
                                  </PopoverContent>
                                </Popover>
                              </div>
                              <div>
                                <label className="text-sm font-medium text-gray-700 dark:text-gray-300 block mb-2">
                                  End Date
                                </label>
                                <Popover>
                                  <PopoverTrigger asChild>
                                    <Button
                                      variant="outline"
                                      className={cn(
                                        "w-full justify-start text-left font-normal",
                                        !endDate && "text-muted-foreground",
                                      )}
                                    >
                                      <Calendar className="mr-2 h-4 w-4" />
                                      {endDate
                                        ? format(endDate, "dd-MMM-yyyy")
                                        : "Select end date"}
                                    </Button>
                                  </PopoverTrigger>
                                  <PopoverContent
                                    className="w-auto p-0"
                                    align="start"
                                  >
                                    <CalendarComponent
                                      mode="single"
                                      selected={endDate}
                                      onSelect={(date) => {
                                        setEndDate(date);
                                        form.setValue("endDate", date);
                                      }}
                                      initialFocus
                                    />
                                  </PopoverContent>
                                </Popover>
                              </div>
                            </div>

                            {/* Date Range Summary */}
                            {startDate && endDate && (
                              <div className="text-sm text-gray-600 bg-gray-50 dark:bg-gray-800 p-2 rounded">
                                Selected range:{" "}
                                {format(startDate, "dd-MMM-yyyy")} to{" "}
                                {format(endDate, "dd-MMM-yyyy")}
                              </div>
                            )}
                          </div>
                        )}
                      </CardContent>
                    </Card>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Configure Outcomes Section Header */}
              <div className="pt-6 border-t border-gray-200 dark:border-gray-700">
                <div className="mb-6">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">
                    Configure Outcomes
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Define the outcome when the rule is triggered
                  </p>
                </div>
              </div>

              {/* Outcome Type */}
              <FormField
                control={form.control}
                name="outcomeType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Outcome Type *</FormLabel>
                    <FormControl>
                      <RadioGroup
                        onValueChange={handleOutcomeTypeChange}
                        value={field.value}
                        className="flex gap-6"
                      >
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="reward" id="reward" />
                          <label htmlFor="reward">Reward</label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="penalty" id="penalty" />
                          <label htmlFor="penalty">Penalty</label>
                        </div>
                      </RadioGroup>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Select Outcome */}
              <FormField
                control={form.control}
                name="selectOutcome"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Select Outcome *</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select outcome" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {availableOutcomes.map((outcome) => (
                          <SelectItem key={outcome} value={outcome}>
                            {outcome}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Outcome-specific configuration fields */}
              {form.watch("selectOutcome") === "LOP" && (
                <FormField
                  control={form.control}
                  name="lopDays"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Number of LOP Days *</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="0.01"
                          min="0.01"
                          max="99.99"
                          placeholder="Enter LOP days (e.g., 0.5, 1.0, 2.5)"
                          {...field}
                          onChange={(e) =>
                            field.onChange(parseFloat(e.target.value) || "")
                          }
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}

              {form.watch("selectOutcome") === "Bonus" && (
                <FormField
                  control={form.control}
                  name="bonusAmount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Bonus Amount (₹) *</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Input
                            type="number"
                            step="0.01"
                            min="0.01"
                            max="99999999.99"
                            placeholder="Enter bonus amount in rupees"
                            className="pl-8"
                            {...field}
                            onChange={(e) =>
                              field.onChange(parseFloat(e.target.value) || "")
                            }
                          />
                          <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">
                            ₹
                          </span>
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}

              {form.watch("selectOutcome") === "Award Comp-off" && (
                <FormField
                  control={form.control}
                  name="compOffDays"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Number of Comp-off Days *</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="0.01"
                          min="0.01"
                          max="99.99"
                          placeholder="Enter comp-off days (e.g., 0.5, 1.0, 2.0)"
                          {...field}
                          onChange={(e) =>
                            field.onChange(parseFloat(e.target.value) || "")
                          }
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}

              {form.watch("selectOutcome") === "Deduct leave balance" && (
                <div className="space-y-4">
                  <FormField
                    control={form.control}
                    name="deductLeaveDays"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Number of Days to Deduct *</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            step="0.01"
                            min="0.01"
                            max="99.99"
                            placeholder="Enter days to deduct (e.g., 0.5, 1.0, 2.0)"
                            {...field}
                            onChange={(e) =>
                              field.onChange(parseFloat(e.target.value) || "")
                            }
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="leaveType"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Leave Type *</FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          value={field.value}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select leave type" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="Casual leave">
                              Casual leave
                            </SelectItem>
                            <SelectItem value="Earned leave">
                              Earned leave
                            </SelectItem>
                            <SelectItem value="Privilege leave">
                              Privilege leave
                            </SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              )}

              {/* Message */}
              <FormField
                control={form.control}
                name="message"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Message *</FormLabel>
                    <FormControl>
                      <Textarea
                        {...field}
                        placeholder="Enter notification message"
                        rows={4}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex justify-end gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setIsCreateModalOpen(false);
                    setEditingItem(null);
                    form.reset();
                  }}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={
                    createMutation.isPending || updateMutation.isPending
                  }
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  {createMutation.isPending || updateMutation.isPending
                    ? "Saving..."
                    : "Save"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* View Rule Details Dialog */}
      <Dialog open={!!viewingItem} onOpenChange={() => setViewingItem(null)}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Rule Details: {viewingItem?.ruleName}</DialogTitle>
          </DialogHeader>
          {viewingItem && (
            <div className="space-y-4 pb-4">
              {/* Rule Information */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-medium text-gray-700">
                    Rule Name
                  </label>
                  <p className="text-sm text-gray-900 mt-1">
                    {viewingItem.ruleName}
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700">
                    Outcome Type
                  </label>
                  <div className="mt-1">
                    <Badge
                      variant={
                        viewingItem.outcomeType === "reward"
                          ? "default"
                          : "destructive"
                      }
                    >
                      {viewingItem.outcomeType}
                    </Badge>
                  </div>
                </div>
              </div>

              {/* Condition Details */}
              <div className="border-t pt-3">
                <h4 className="font-medium text-gray-900 mb-2">
                  Condition Configuration
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="text-sm font-medium text-gray-700">
                      Condition Type
                    </label>
                    <p className="text-sm text-gray-900 mt-1">
                      {viewingItem.conditionType}
                    </p>
                  </div>
                  {!DAY_LEVEL_CONDITIONS.includes(
                    viewingItem.conditionType,
                  ) && (
                    <div>
                      <label className="text-sm font-medium text-gray-700">
                        Condition
                      </label>
                      <p className="text-sm text-gray-900 mt-1">
                        {viewingItem.conditionOperator}{" "}
                        {viewingItem.conditionValue} {viewingItem.conditionUnit}
                      </p>
                    </div>
                  )}
                  <div>
                    <label className="text-sm font-medium text-gray-700">
                      Frequency
                    </label>
                    <p className="text-sm text-gray-900 mt-1">
                      {viewingItem.numberOfInstances === "every"
                        ? "Every time"
                        : viewingItem.numberOfInstances === "1"
                          ? "1st time"
                          : viewingItem.numberOfInstances === "2"
                            ? "2nd time"
                            : viewingItem.numberOfInstances === "3"
                              ? "3rd time"
                              : `${viewingItem.numberOfInstances}th time`}
                    </p>
                  </div>
                  {viewingItem.period && (
                    <div>
                      <label className="text-sm font-medium text-gray-700">
                        Period
                      </label>
                      <p className="text-sm text-gray-900 mt-1">
                        {viewingItem.period}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Monitor Period */}
              {viewingItem.calendarMonths &&
                viewingItem.calendarMonths.length > 0 && (
                  <div className="border-t pt-3">
                    <h4 className="font-medium text-gray-900 mb-2">
                      Monitor Period
                    </h4>
                    <div>
                      <label className="text-sm font-medium text-gray-700">
                        Active Months
                      </label>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {viewingItem.calendarMonths.map((month) => (
                          <Badge
                            key={month}
                            variant="outline"
                            className="text-xs"
                          >
                            {month}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

              {/* Outcome Configuration */}
              <div className="border-t pt-3">
                <h4 className="font-medium text-gray-900 mb-2">
                  Outcome Configuration
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="text-sm font-medium text-gray-700">
                      Selected Outcome
                    </label>
                    <p className="text-sm text-gray-900 mt-1">
                      {viewingItem.selectOutcome}
                    </p>
                  </div>

                  {/* Show specific outcome values */}
                  {viewingItem.selectOutcome === "LOP" &&
                    viewingItem.lopDays && (
                      <div>
                        <label className="text-sm font-medium text-gray-700">
                          LOP Days
                        </label>
                        <p className="text-sm text-gray-900 mt-1">
                          {viewingItem.lopDays} days
                        </p>
                      </div>
                    )}

                  {viewingItem.selectOutcome === "Bonus" &&
                    viewingItem.bonusAmount && (
                      <div>
                        <label className="text-sm font-medium text-gray-700">
                          Bonus Amount
                        </label>
                        <p className="text-sm text-gray-900 mt-1">
                          ₹{viewingItem.bonusAmount}
                        </p>
                      </div>
                    )}

                  {viewingItem.selectOutcome === "Award Comp-off" &&
                    viewingItem.compOffDays && (
                      <div>
                        <label className="text-sm font-medium text-gray-700">
                          Comp-off Days
                        </label>
                        <p className="text-sm text-gray-900 mt-1">
                          {viewingItem.compOffDays} days
                        </p>
                      </div>
                    )}

                  {viewingItem.selectOutcome === "Deduct leave balance" &&
                    viewingItem.deductLeaveDays && (
                      <>
                        <div>
                          <label className="text-sm font-medium text-gray-700">
                            Days to Deduct
                          </label>
                          <p className="text-sm text-gray-900 mt-1">
                            {viewingItem.deductLeaveDays} days
                          </p>
                        </div>
                        {viewingItem.leaveType && (
                          <div>
                            <label className="text-sm font-medium text-gray-700">
                              Leave Type
                            </label>
                            <p className="text-sm text-gray-900 mt-1">
                              {viewingItem.leaveType}
                            </p>
                          </div>
                        )}
                      </>
                    )}
                </div>
              </div>

              {/* Message */}
              <div className="border-t pt-3">
                <h4 className="font-medium text-gray-900 mb-2">
                  Notification Message
                </h4>
                <div className="bg-gray-50 p-2 rounded-lg">
                  <p className="text-sm text-gray-900">{viewingItem.message}</p>
                </div>
              </div>

              {/* Metadata */}
              <div className="border-t pt-3">
                <h4 className="font-medium text-gray-900 mb-2">
                  Rule Information
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-gray-600">
                  <div>
                    <label className="font-medium">Created</label>
                    <p>
                      {new Date(viewingItem.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div>
                    <label className="font-medium">Last Updated</label>
                    <p>
                      {new Date(viewingItem.updatedAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={!!deleteConfirmItem}
        onOpenChange={() => setDeleteConfirmItem(null)}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Confirm Delete</DialogTitle>
          </DialogHeader>
          {deleteConfirmItem && (
            <div className="space-y-4">
              <p className="text-sm text-gray-600">
                Are you sure you want to delete the attendance notification
                rule:
              </p>
              <div className="bg-gray-50 p-3 rounded-lg">
                <p className="text-sm font-medium text-gray-900">
                  {deleteConfirmItem.ruleName}
                </p>
                <p className="text-xs text-gray-600 mt-1">
                  {deleteConfirmItem.conditionType} •{" "}
                  {deleteConfirmItem.outcomeType}
                </p>
              </div>
              <p className="text-sm text-red-600">
                This action cannot be undone.
              </p>
              <div className="flex justify-end gap-3">
                <Button
                  variant="outline"
                  onClick={() => setDeleteConfirmItem(null)}
                >
                  Cancel
                </Button>
                <Button
                  variant="destructive"
                  onClick={confirmDelete}
                  disabled={deleteMutation.isPending}
                >
                  {deleteMutation.isPending ? "Deleting..." : "Delete Rule"}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
