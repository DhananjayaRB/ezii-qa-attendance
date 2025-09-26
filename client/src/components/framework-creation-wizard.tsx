import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { X, ChevronDown, ChevronUp, ChevronRight, Calendar, Search, Filter, Trash2, Check, Plus } from "lucide-react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useEmployees } from "@/hooks/useEmployees";
import { useCalendarYear } from "@/hooks/useCalendarYear";
import { useWorkerTypes } from "@/hooks/useWorkerTypes";
import { useAuth } from "@/hooks/useAuth";
import { z } from "zod";

interface FrameworkCreationWizardProps {
  onClose: () => void;
  editingFramework?: any;
  onSave?: (updatedFramework: any) => void;
}

interface Employee {
  user_id: string;
  first_name: string;
  last_name: string;
  designation_name: string;
  worker_type: string;
  user_role_name: string;
  type_id_0: string;
}

interface PeriodShiftConfig {
  mode: string;
  endDate: string;
  savedAt: string;
  shiftType: string;
  startDate: string;
  periodType: string;
  shiftCount: number;
  shiftNames: string[];
  organizationId: string;
}

interface BusinessHoursData {
  id: number;
  name: string;
  type: string;
  [key: string]: any;
}

interface WorkingMethodData {
  id: number;
  organization_id: number;
  name: string;
  type: string;
  description: string;
  requires_approval: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  hybrid_config: any;
}

interface AttendanceSchedulerData {
  id: number;
  organizationId: number;
  name: string;
  type: string;
  frequency: number;
  dayOfWeek: string[];
  slots: Array<{ hour: number; minute: number; period: string }>;
  optionalCheckbox: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

interface CommunicationChannelData {
  id: number;
  name: string;
  type: string;
  isActive: boolean;
  config: any;
}

export function FrameworkCreationWizard({ onClose, editingFramework, onSave }: FrameworkCreationWizardProps) {
  const [currentStep, setCurrentStep] = useState(1);
  const [selectedEmployees, setSelectedEmployees] = useState<Set<string>>(new Set());
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(20);
  const [selectedBusinessHours, setSelectedBusinessHours] = useState<number[]>([]);
  const [selectedBreaks, setSelectedBreaks] = useState<number[]>([]);
  const [selectedProcessSchedulers, setSelectedProcessSchedulers] = useState<number[]>([]);
  
  // Manage framework header expansion based on current step
  useEffect(() => {
    if (currentStep === 1) {
      setIsFrameworkHeaderExpanded(true);
    }
  }, [currentStep]);

  // Clear selections when component mounts or when switching between create/edit
  useEffect(() => {
    if (!editingFramework) {
      setSelectedEmployees(new Set());
    }
    // Always clean up any undefined values
    setSelectedEmployees(prev => {
      const cleanIds = Array.from(prev).filter(id => id && id !== 'undefined');
      return new Set(cleanIds);
    });
  }, [editingFramework]);
  const [searchTerm, setSearchTerm] = useState("");
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [filterConditions, setFilterConditions] = useState<Array<{
    attribute: string;
    value: string | string[];
  }>>([{ attribute: '', value: '' }]);
  const [appliedFilterConditions, setAppliedFilterConditions] = useState<Array<{
    attribute: string;
    value: string | string[];
  }>>([{ attribute: '', value: '' }]);
  const [selectedWorkingMethods, setSelectedWorkingMethods] = useState<Set<number>>(new Set());
  const [selectedNotificationRules, setSelectedNotificationRules] = useState<Set<number>>(new Set());
  const [selectedRecordingModes, setSelectedRecordingModes] = useState<Set<number>>(new Set());
  const [showOnlyUnassigned, setShowOnlyUnassigned] = useState(false);
  const [isFrameworkHeaderExpanded, setIsFrameworkHeaderExpanded] = useState(true);
  
  // Employee assignment mode state
  const [assignmentMode, setAssignmentMode] = useState<'attribute' | 'employee'>('attribute');
  const [attributeConditions, setAttributeConditions] = useState<Array<{
    id: string;
    attributeType: string;
    attributeValue: string;
  }>>([
    { id: '1', attributeType: '', attributeValue: '' }
  ]);
  const [manualOverrides, setManualOverrides] = useState<{
    added: Set<string>;
    removed: Set<string>;
  }>({
    added: new Set(),
    removed: new Set()
  });
  
  // Communication preferences state
  const [communicationPreferences, setCommunicationPreferences] = useState({
    dailyReport: 'none' as 'email' | 'in-app' | 'none',
    notificationRules: {} as Record<number, string> // ruleId -> delivery channel or 'none'
  });


  const { toast } = useToast();
  const { orgAuth, getAuthHeaders } = useAuth();
  
  // Fetch calendar year for date validation
  const { data: calendarYear } = useCalendarYear();
  
  // Fetch real employee data
  const employeeData = useEmployees();
  
  // Fetch worker types data - normalized to string[]
  const workerTypesQuery = useWorkerTypes();
  const workerTypes = workerTypesQuery.data || [];

  // Fetch all frameworks to check existing employee assignments
  const { data: allFrameworks } = useQuery({
    queryKey: ["/api/frameworks"],
    queryFn: async () => {
      const response = await fetch("/api/frameworks", {
        headers: getAuthHeaders()
      });
      if (!response.ok) throw new Error("Failed to fetch frameworks");
      return response.json();
    }
  });

  // Helper function to get field mapping from API columns
  const getFieldMapping = (employeeApiData: any) => {
    console.log('🔍 Employee API Data Structure:', employeeApiData);
    console.log('🔍 Data property:', employeeApiData?.data);
    console.log('🔍 Data.data property:', employeeApiData?.data?.data);
    console.log('🔍 Data.columns property:', employeeApiData?.data?.columns);
    console.log('🔍 Data.data.columns property:', employeeApiData?.data?.data?.columns);
    
    // The columns are at data.column (singular)
    const columns = employeeApiData?.data?.column;
    
    if (!columns) {
      console.log('❌ No columns found at data.column');
      return {};
    }
    
    console.log('📊 API Columns:', columns);
    
    const mapping: { [key: string]: string } = {};
    
    columns.forEach((column: any) => {
      console.log('🔎 Column:', column);
      const text = column.text?.toLowerCase(); // Use 'text' not 'Text'
      console.log('📝 Column Text:', text, 'DataField:', column.dataField); // Use 'dataField' not 'datafield'
      
      if (text === 'department') {
        mapping.department = column.dataField; // Use 'dataField' not 'datafield'
        console.log('✅ Department mapping found:', column.dataField);
      } else if (text === 'location') {
        mapping.location = column.dataField; // Use 'dataField' not 'datafield'
        console.log('✅ Location mapping found:', column.dataField);
      }
    });
    
    console.log('🗺️ Final Field Mapping:', mapping);
    return mapping;
  };

  // Get dynamic field mapping
  const fieldMapping = employeeData?.data ? getFieldMapping(employeeData.data) : {};
  console.log('🎯 Current Field Mapping:', fieldMapping);
  
  // Fetch real data from correct endpoints
  const { data: periodShiftData } = useQuery<PeriodShiftConfig>({
    queryKey: ["/api/config/period_shift"]
  });

  // Debug log to check the shift type
  console.log("Current periodShiftData:", periodShiftData);
  console.log("Shift type:", periodShiftData?.shiftType);
  console.log("Is multiple:", periodShiftData?.shiftType === 'multiple');

  const { data: businessHoursData } = useQuery<BusinessHoursData[]>({
    queryKey: ["/api/business-hours"]
  });

  // Fetch breaks data
  const { data: breaksData } = useQuery<any[]>({
    queryKey: ["/api/break-management"]
  });

  // Fetch attendance process schedulers data
  const { data: attendanceSchedulersData } = useQuery<AttendanceSchedulerData[]>({
    queryKey: ["/api/attendance-process-scheduler"]
  });

  const { data: workPatternsData } = useQuery<any>({
    queryKey: ["/api/config/work_pattern"]
  });

  // Fetch working methods data from database
  const { data: workingMethodsData } = useQuery<WorkingMethodData[]>({
    queryKey: ["/api/working-methods"]
  });

  // Fetch attendance notifications data
  const { data: attendanceNotificationsData } = useQuery<any[]>({
    queryKey: ["/api/attendance-notifications"]
  });

  // Fetch enabled communication channels from communications module
  const { data: communicationChannelsData, isLoading: isLoadingChannels, error: channelsError } = useQuery<CommunicationChannelData[]>({
    queryKey: ["/api/communication-channels"]
  });

  // Fetch recording modes data
  const { data: recordingModesData, isLoading: isRecordingModesLoading } = useQuery<any[]>({
    queryKey: ["/api/recording-modes"]
  });

  // Fetch attribute list from RESOLVE API (only when filter modal is opened)
  const { data: attributeListData, refetch: fetchAttributeList, isLoading: isLoadingAttributes } = useQuery({
    queryKey: ["/api/organization/attribute-list"],
    queryFn: async () => {
      console.log('Executing attribute list query');
      const token = orgAuth?.token;
      console.log('Token available:', !!token);
      console.log('orgAuth object:', orgAuth);
      
      if (!token) {
        console.error("Authentication token not available");
        console.error("orgAuth full object:", orgAuth);
        throw new Error("Authentication token not available");
      }

      console.log('Making API call to RESOLVE');
      const response = await fetch("https://qa-api.resolveindia.com/organization/attribute-list", {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });
      
      console.log('API response status:', response.status);
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error('API error response:', errorText);
        throw new Error(`Failed to fetch attribute list: ${response.status} ${response.statusText}`);
      }
      
      const data = await response.json();
      console.log('Attribute list data:', data);
      return data;
    },
    enabled: false // Don't fetch on mount, only when manually triggered
  });
  
  // Create validation schema with Set Period & Shift constraints
  const createValidationSchema = () => {
    // Use the actual period dates from Set Period & Shift configuration
    const periodStartDate = periodShiftData?.startDate || calendarYear?.data?.startDate || "01-Jan-2025";
    const periodEndDate = periodShiftData?.endDate || calendarYear?.data?.endDate || "31-Dec-2025";
    
    // Convert period dates to ISO format for comparison
    const convertToISO = (dateStr: string) => {
      const [day, month, year] = dateStr.split('-');
      const monthMap: { [key: string]: string } = {
        'Jan': '01', 'Feb': '02', 'Mar': '03', 'Apr': '04', 'May': '05', 'Jun': '06',
        'Jul': '07', 'Aug': '08', 'Sep': '09', 'Oct': '10', 'Nov': '11', 'Dec': '12'
      };
      return `${year}-${monthMap[month]}-${day.padStart(2, '0')}`;
    };
    
    const periodStartISO = convertToISO(periodStartDate);
    const periodEndISO = convertToISO(periodEndDate);
    
    return z.object({
      frameworkName: z.string()
        .min(1, "Framework name is required")
        .regex(/^[a-zA-Z0-9\s\-_]+$/, "Only alphanumeric characters, spaces, hyphens, and underscores are allowed"),
      effectiveDate: z.string()
        .min(1, "Effective date is required")
        .refine((date) => {
          if (!date) return false;
          return date >= periodStartISO && date <= periodEndISO;
        }, `Effective date must be on or after ${periodStartDate} and on or before ${periodEndDate}`),
      endDate: z.string()
        .min(1, "End date is required")
        .refine((date) => {
          if (!date) return false;
          return date <= periodEndISO;
        }, `End date must be on or before ${periodEndDate}`),
      shiftName: z.string().optional(),
      businessHours: z.string().optional(),
      breaks: z.array(z.string()).default([]),
      attendanceScheduler: z.string().optional(),
      selectedWorkingMethods: z.array(z.number()).default([]),
      selectedNotificationRules: z.array(z.number()).default([]),
      recordingModes: z.array(z.number()).default([]),
      notifications: z.object({
        inApp: z.array(z.string()).optional(),
        email: z.array(z.string()).optional()
      }).optional()
    }).refine((data) => {
      if (data.effectiveDate && data.endDate) {
        return new Date(data.endDate) > new Date(data.effectiveDate);
      }
      return true;
    }, {
      message: "End date must be after effective date",
      path: ["endDate"]
    });
  };

  const form = useForm({
    resolver: zodResolver(createValidationSchema()),
    defaultValues: {
      frameworkName: editingFramework?.name || "",
      effectiveDate: editingFramework?.effectiveFrom || "",
      endDate: editingFramework?.effectiveTo || "",
      shiftName: "",
      businessHours: "",
      breaks: [],
      attendanceScheduler: "",
      selectedWorkingMethods: [],
      selectedNotificationRules: [],
      recordingModes: [],
      notifications: {
        inApp: [],
        email: []
      }
    }
  });

  // Helper function to convert date format
  const convertDateFormat = (dateStr: string): string => {
    if (!dateStr) return "";
    
    if (dateStr.match(/^\d{4}-\d{2}-\d{2}$/)) {
      return dateStr;
    }
    
    try {
      const parts = dateStr.split(" - ");
      if (parts.length === 3) {
        const day = parts[0].padStart(2, '0');
        const monthName = parts[1];
        const year = parts[2];
        
        const monthMap: { [key: string]: string } = {
          'January': '01', 'February': '02', 'March': '03', 'April': '04',
          'May': '05', 'June': '06', 'July': '07', 'August': '08',
          'September': '09', 'October': '10', 'November': '11', 'December': '12'
        };
        
        const month = monthMap[monthName] || '01';
        return `${year}-${month}-${day}`;
      }
    } catch (error) {
      console.warn("Date conversion error:", error);
    }
    
    return "";
  };

  // Load editing data
  useEffect(() => {
    if (editingFramework) {
      console.log("🔍 EDIT FRAMEWORK DEBUG - Full framework data:", editingFramework);
      
      const formData = {
        frameworkName: editingFramework.frameworkName || editingFramework.name || "Framework 1",
        effectiveDate: editingFramework.effectiveDate || convertDateFormat(editingFramework.effectiveFrom || ""),
        endDate: editingFramework.endDate || convertDateFormat(editingFramework.effectiveTo || ""),
        shiftName: editingFramework.shiftName || editingFramework.shiftType || "",
        businessHours: editingFramework.businessHours || editingFramework.workSchedule || "",
        breaks: editingFramework.breaks || [],
        attendanceScheduler: editingFramework.attendanceScheduler || "",
        selectedWorkingMethods: editingFramework.selectedWorkingMethods || [],
        selectedNotificationRules: editingFramework.selectedNotificationRules || [],
        recordingModes: editingFramework.recordingModes || editingFramework.selectedRecordingModes || [],
        notifications: {
          inApp: editingFramework.notifications?.inApp || [],
          email: editingFramework.notifications?.email || []
        },
        communicationPreferences: editingFramework.communicationPreferences || {}
      };
      
      console.log("🔍 EDIT FRAMEWORK DEBUG - Form data being set:", formData);
      console.log("🔍 EDIT FRAMEWORK DEBUG - Recording modes specifically:", formData.recordingModes);
      form.reset(formData);
      
      // Set selected working methods and notification rules AFTER form reset
      if (editingFramework.selectedWorkingMethods?.length > 0) {
        console.log("🔍 Loading selected working methods:", editingFramework.selectedWorkingMethods);
        setSelectedWorkingMethods(new Set(editingFramework.selectedWorkingMethods));
      }
      if (editingFramework.selectedNotificationRules?.length > 0) {
        console.log("🔍 Loading selected notification rules:", editingFramework.selectedNotificationRules);
        setSelectedNotificationRules(new Set(editingFramework.selectedNotificationRules));
      }
      // Handle recording modes from either location
      const recordingModes = editingFramework.recordingModes || editingFramework.selectedRecordingModes || [];
      if (recordingModes?.length > 0) {
        console.log("🔍 Loading selected recording modes:", recordingModes);
        setSelectedRecordingModes(new Set(recordingModes));
      }
      
      // Load communication preferences
      if (editingFramework.communicationPreferences) {
        setCommunicationPreferences({
          dailyReport: editingFramework.communicationPreferences.dailyReport || 'none',
          notificationRules: editingFramework.communicationPreferences.notificationRules || {}
        });
      }
      
      // Load employee assignment data
      const assignedIds = editingFramework.assignedEmployeeIds || [];
      if (assignedIds && assignedIds.length > 0) {
        const validIds = assignedIds
          .map((id: any) => String(id))
          .filter((id: string) => id && id !== 'undefined' && id !== 'null');
        // Filter out undefined values before setting
        const cleanIds = validIds.filter(id => id && id !== 'undefined');
        setSelectedEmployees(new Set(cleanIds));
      } else {
        setSelectedEmployees(new Set());
      }
      
      // Load assignment mode and attribute conditions
      if (editingFramework.assignmentMode) {
        console.log("🔍 Loading assignment mode:", editingFramework.assignmentMode);
        setAssignmentMode(editingFramework.assignmentMode);
      }
      
      // Load attribute conditions if they exist
      if (editingFramework.attributeConditions && editingFramework.attributeConditions.length > 0) {
        console.log("🔍 Loading attribute conditions:", editingFramework.attributeConditions);
        const validConditions = editingFramework.attributeConditions.filter((condition: any) => 
          condition && condition.attributeType && condition.attributeValue
        );
        if (validConditions.length > 0) {
          setAttributeConditions(validConditions);
        } else {
          // Start with one empty condition if no valid ones exist
          setAttributeConditions([{ id: '1', attributeType: '', attributeValue: '' }]);
        }
      } else {
        // Start with one empty condition for new attribute setup
        setAttributeConditions([{ id: '1', attributeType: '', attributeValue: '' }]);
      }
    } else {
      // Force clear when not editing - this ensures clean state
      setSelectedEmployees(new Set());
      setSelectedWorkingMethods(new Set());
      setSelectedNotificationRules(new Set());
      setSelectedRecordingModes(new Set());
      setCommunicationPreferences({
        dailyReport: 'none',
        notificationRules: {}
      });
      // Also remove any undefined values that might exist
      setSelectedEmployees(prev => new Set(Array.from(prev).filter(id => id && id !== 'undefined')));
    }
  }, [editingFramework, form]);

  const toggleEmployeeSelection = (employeeId: string) => {
    console.log('🔄 Toggle employee:', employeeId, 'Assignment mode:', assignmentMode);
    
    if (assignmentMode === 'employee') {
      toggleEmployeeWithOverride(employeeId);
    } else {
      setSelectedEmployees(prev => {
        const newSet = new Set(prev);
        if (newSet.has(employeeId)) {
          newSet.delete(employeeId);
          console.log('🔴 Removed employee:', employeeId);
        } else {
          newSet.add(employeeId);
          console.log('🟢 Added employee:', employeeId);
        }
        console.log('📊 New Set size:', newSet.size);
        return newSet;
      });
    }
  };



  const clearSelection = () => {
    setSelectedEmployees(new Set());
  };

  // Attribute condition management functions
  const addAttributeCondition = () => {
    const newCondition = {
      id: Date.now().toString(),
      attributeType: '',
      attributeValue: ''
    };
    setAttributeConditions(prev => [...prev, newCondition]);
  };

  const removeAttributeCondition = (id: string) => {
    setAttributeConditions(prev => prev.filter(condition => condition.id !== id));
  };

  const updateAttributeCondition = (id: string, field: 'attributeType' | 'attributeValue', value: string) => {
    setAttributeConditions(prev => 
      prev.map(condition => 
        condition.id === id 
          ? { ...condition, [field]: value, ...(field === 'attributeType' ? { attributeValue: '' } : {}) }
          : condition
      )
    );
  };

  // Get available attribute values based on selected type
  const getAttributeValues = (attributeType: string) => {
    if (!employeeData?.data?.data?.data) return [];
    
    const fieldMapping = getFieldMapping(employeeData.data);
    const employees = employeeData.data.data.data;
    
    switch (attributeType) {
      case 'department':
        return [...new Set(
          employees
            .map((emp: any) => fieldMapping.department ? emp[fieldMapping.department] : emp.department_name || emp.department)
            .filter(Boolean)
        )].sort();
      case 'location':
        return [...new Set(
          employees
            .map((emp: any) => fieldMapping.location ? emp[fieldMapping.location] : emp.location)
            .filter(Boolean)
        )].sort();
      case 'workerType':
        return workerTypes || [];
      default:
        return [];
    }
  };

  // Get employees matching current attribute conditions
  const getEmployeesMatchingAttributes = () => {
    if (!employeeData?.data?.data?.data) return [];
    
    const employees = employeeData.data.data.data;
    const fieldMapping = getFieldMapping(employeeData.data);
    
    // Filter conditions that have both type and value selected
    const validConditions = attributeConditions.filter(
      condition => condition.attributeType && condition.attributeValue
    );
    
    if (validConditions.length === 0) return [];
    
    return employees.filter((employee: any) => {
      // Employee must match ALL conditions (AND logic)
      return validConditions.every(condition => {
        switch (condition.attributeType) {
          case 'department':
            const empDept = fieldMapping.department ? employee[fieldMapping.department] : employee.department_name || employee.department;
            return empDept === condition.attributeValue;
          case 'location':
            const empLocation = fieldMapping.location ? employee[fieldMapping.location] : employee.location;
            return empLocation === condition.attributeValue;
          case 'workerType':
            return employee.worker_type === condition.attributeValue || employee.workerType === condition.attributeValue;
          default:
            return false;
        }
      });
    });
  };

  // Auto-select employees when switching from attribute mode to employee mode
  const switchToEmployeeMode = () => {
    if (assignmentMode === 'attribute') {
      const matchingEmployees = getEmployeesMatchingAttributes();
      const employeeIds = matchingEmployees
        .map((emp: any) => emp.employee_number || emp.user_name)
        .filter(id => id && id !== 'undefined');
      
      setSelectedEmployees(new Set(employeeIds));
      // Reset manual overrides when switching modes
      setManualOverrides({
        added: new Set(),
        removed: new Set()
      });
    }
    setAssignmentMode('employee');
  };

  // Track manual overrides in employee mode
  const toggleEmployeeWithOverride = (employeeId: string) => {
    const matchingEmployees = getEmployeesMatchingAttributes();
    const matchingIds = new Set(
      matchingEmployees
        .map((emp: any) => emp.employee_number || emp.user_name)
        .filter(id => id && id !== 'undefined')
    );
    
    setSelectedEmployees(prev => {
      const newSet = new Set(prev);
      const wasSelected = newSet.has(employeeId);
      const shouldBeSelectedByAttributes = matchingIds.has(employeeId);
      
      if (wasSelected) {
        newSet.delete(employeeId);
        // If this employee should be selected by attributes but we're removing them, mark as removed override
        if (shouldBeSelectedByAttributes) {
          setManualOverrides(prev => ({
            ...prev,
            removed: new Set([...Array.from(prev.removed), employeeId]),
            added: new Set(Array.from(prev.added).filter(id => id !== employeeId))
          }));
        }
      } else {
        newSet.add(employeeId);
        // If this employee shouldn't be selected by attributes but we're adding them, mark as added override
        if (!shouldBeSelectedByAttributes) {
          setManualOverrides(prev => ({
            ...prev,
            added: new Set([...Array.from(prev.added), employeeId]),
            removed: new Set(Array.from(prev.removed).filter(id => id !== employeeId))
          }));
        }
      }
      
      return newSet;
    });
  };

  // Generate unique framework number
  const generateFrameworkNumber = (): string => {
    const prefix = 'AF';
    const timestamp = Date.now().toString().slice(-6); // Last 6 digits of timestamp
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    return `${prefix}${timestamp}${random}`;
  };

  // Pagination helper functions
  const getPaginatedEmployees = (employees: any[]) => {
    const filtered = filterEmployees(employees);
    if (itemsPerPage === -1) return filtered; // Show all
    
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    return filtered.slice(startIndex, endIndex);
  };

  const getTotalPages = (employees: any[]) => {
    if (itemsPerPage === -1) return 1; // Show all
    const filtered = filterEmployees(employees);
    return Math.ceil(filtered.length / itemsPerPage);
  };

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [appliedFilterConditions, searchTerm]);

  // Filter modal functions
  const addFilterCondition = () => {
    setFilterConditions([...filterConditions, { attribute: '', value: [] }]);
  };

  const removeFilterCondition = (index: number) => {
    if (filterConditions.length > 1) {
      setFilterConditions(filterConditions.filter((_, i) => i !== index));
    }
  };

  const updateFilterCondition = (index: number, field: 'attribute' | 'value', value: string | string[]) => {
    console.log('🔄 Filter condition updated:', { index, field, value });
    
    const updated = [...filterConditions];
    updated[index][field] = value;
    if (field === 'attribute') {
      updated[index].value = []; // Reset value when attribute changes
      
      // Trigger worker types query if Worker Type is selected
      if (value === 'worker_type') {
        console.log('🔄 Worker Type selected - triggering fetch');
        console.log('🔄 Worker types query object:', workerTypesQuery);
        console.log('🔄 Current worker types data:', workerTypes);
        
        // Force refetch the worker types data
        workerTypesQuery.refetch()
          .then((result) => {
            console.log('✅ Worker types refetch successful:', result);
          })
          .catch((error) => {
            console.error('❌ Worker types refetch failed:', error);
          });
      }
    }
    setFilterConditions(updated);
  };

  const getAttributeOptions = (currentIndex?: number) => {
    // Get all used attributes (excluding current one being edited)
    const usedAttributes = filterConditions
      .map((condition, index) => index !== currentIndex ? condition.attribute : null)
      .filter(attr => attr && attr !== '');
    
    let allOptions = [];
    
    // Use API data if available
    if (attributeListData && Array.isArray(attributeListData)) {
      console.log('Using API attribute data:', attributeListData);
      allOptions = attributeListData.map((attr: any) => ({
        value: attr.name || attr.attribute || attr.key || attr.attribute_name,
        label: attr.displayName || attr.label || attr.name || attr.attribute || attr.display_name || attr.attribute_name
      }));
    } else if (attributeListData?.data && Array.isArray(attributeListData.data)) {
      console.log('Using nested API attribute data:', attributeListData.data);
      allOptions = attributeListData.data.map((attr: any) => ({
        value: attr.name || attr.attribute || attr.key || attr.attribute_name,
        label: attr.displayName || attr.label || attr.name || attr.attribute || attr.display_name || attr.attribute_name
      }));
    } else {
      // Only show the attributes that are actually returned by the API
      // Since you mentioned API returns only department and location
      console.log('Using fallback options - API returned only department and location');
      allOptions = [
        { value: 'department', label: 'Department' },
        { value: 'location', label: 'Location' },
        { value: 'worker_type', label: 'Worker Type' }
      ];
    }
    
    // Filter out already used attributes
    return allOptions.filter(option => !usedAttributes.includes(option.value));
  };

  const getValueOptions = (attribute: string) => {
    // Handle Worker Type specially with API data
    if (attribute === 'worker_type') {
      console.log('🔍 Worker Types:', workerTypes);
      
      // Use normalized string[] array directly
      return workerTypes.map((workerType: string) => {
        console.log('🏷️ Worker Type Item:', workerType);
        return { value: workerType, label: workerType };
      });
    }
    
    if (!employeeData?.data?.data?.data) return [];
    
    const employees = employeeData.data.data.data;
    const uniqueValues = new Set<string>();

    // Find the attribute configuration from API
    const attributeConfig = attributeListData?.data?.find((attr: any) => 
      (attr.attribute_name || attr.name || attr.key) === attribute
    );

    if (attributeConfig && attributeConfig.values) {
      // Use predefined values from API if available
      return attributeConfig.values.map((value: any) => ({
        value: value.value || value.name || value,
        label: value.label || value.display_name || value.value || value.name || value
      }));
    }

    // Use dynamic field mapping for department and location
    const dynamicFieldName = attribute === 'department' ? fieldMapping.department : 
                            attribute === 'location' ? fieldMapping.location : null;

    if (dynamicFieldName) {
      employees.forEach((emp: any) => {
        const value = emp[dynamicFieldName];
        if (value) uniqueValues.add(value);
      });
    } else {
      // Fallback to extracting unique values from employee data
      switch (attribute) {
        case 'location':
          employees.forEach((emp: any) => emp.location && uniqueValues.add(emp.location));
          break;
        case 'designation':
          employees.forEach((emp: any) => emp.designation_name && uniqueValues.add(emp.designation_name));
          break;
        case 'department':
          employees.forEach((emp: any) => emp.department_name && uniqueValues.add(emp.department_name));
          break;
        default:
          // For dynamic attributes, try to find matching field in employee data
          const fieldMap: { [key: string]: string } = {
            'employee_type': 'employee_type',
            'grade': 'grade',
            'band': 'band',
            'cost_center': 'cost_center',
            'reporting_manager': 'reporting_manager_name'
          };
          
          const fieldName = fieldMap[attribute] || attribute;
          employees.forEach((emp: any) => {
            const value = emp[fieldName];
            if (value) uniqueValues.add(value);
          });
          break;
      }
    }

    return Array.from(uniqueValues).map(value => ({ value, label: value }));
  };

  const applyFilters = () => {
    setAppliedFilterConditions([...filterConditions]);
    setShowFilterModal(false);
  };

  const clearFilters = () => {
    setFilterConditions([{ attribute: '', value: [] }]);
    setAppliedFilterConditions([{ attribute: '', value: [] }]);
  };

  // Enhanced employee filtering with advanced filters
  // Get list of employees already assigned to other active frameworks
  const getAssignedEmployeeIds = () => {
    if (!allFrameworks || !Array.isArray(allFrameworks)) return new Set();
    
    const assignedIds = new Set<string>();
    
    allFrameworks.forEach((framework: any) => {
      // Skip the current framework being edited (if any)
      if (editingFramework && framework.id === editingFramework.id) {
        return;
      }
      
      // Only consider active frameworks (not drafts or expired)
      if (framework.status && framework.status.toLowerCase() !== 'draft' && framework.status.toLowerCase() !== 'expired') {
        const employeeIds = framework.assignedEmployeeIds || [];
        if (Array.isArray(employeeIds)) {
          employeeIds.forEach((id: string) => {
            if (id && id !== 'undefined') {
              assignedIds.add(id);
            }
          });
        }
      }
    });
    
    return assignedIds;
  };

  const filterEmployees = (employees: any[]) => {
    const assignedEmployeeIds = getAssignedEmployeeIds();
    
    return employees.filter((employee: any) => {
      // Check if employee is already assigned to another framework
      const employeeId = employee.employee_number || employee.user_name;
      if (assignedEmployeeIds.has(employeeId)) {
        return false; // Exclude already assigned employees
      }

      // If "Show Only Unassigned" is enabled, only show employees not selected in current framework
      if (showOnlyUnassigned && selectedEmployees.has(employeeId)) {
        return false;
      }

      // Search term filter
      const matchesSearch = searchTerm === "" || 
        employee.first_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        employee.last_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        employee.employee_number?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        employee.email?.toLowerCase().includes(searchTerm.toLowerCase());

      if (!matchesSearch) return false;

      // Advanced filter conditions - use applied filters only
      const matchesFilters = appliedFilterConditions.every(condition => {
        if (!condition.attribute || !condition.value || 
            (Array.isArray(condition.value) && condition.value.length === 0) || 
            (typeof condition.value === 'string' && condition.value === '')) return true;

        // Normalize value to array for consistent checking
        const valuesToCheck = Array.isArray(condition.value) ? condition.value : [condition.value];

        // Use dynamic field mapping for department and location
        if (condition.attribute === 'department' && fieldMapping.department) {
          return valuesToCheck.includes(employee[fieldMapping.department]);
        }
        if (condition.attribute === 'location' && fieldMapping.location) {
          return valuesToCheck.includes(employee[fieldMapping.location]);
        }

        // Handle both static and dynamic attributes
        switch (condition.attribute) {
          case 'location':
            return valuesToCheck.includes(employee.location);
          case 'designation':
            return valuesToCheck.includes(employee.designation_name);
          case 'department':
            return valuesToCheck.includes(employee.department_name);
          case 'worker_type':
            return valuesToCheck.includes(employee.worker_type);
          default:
            // For dynamic attributes from API
            const fieldMap: { [key: string]: string } = {
              'employee_type': 'employee_type',
              'grade': 'grade', 
              'band': 'band',
              'cost_center': 'cost_center',
              'reporting_manager': 'reporting_manager_name'
            };
            
            const fieldName = fieldMap[condition.attribute] || condition.attribute;
            return valuesToCheck.includes(employee[fieldName]);
        }
      });

      return matchesFilters;
    });
  };

  // Validation functions for buttons
  const validateStep1 = () => {
    const formData = form.getValues();
    
    // Check required fields
    if (!formData.frameworkName || !formData.effectiveDate || !formData.endDate) {
      return false;
    }
    
    // Check business hours selection
    if (!formData.businessHours) {
      return false;
    }
    
    // Breaks are optional - no validation needed
    
    // Check attendance scheduler selection
    if (!formData.attendanceScheduler) {
      return false;
    }
    
    // Check shift selection if multiple shifts are configured
    if ((periodShiftData?.shiftType === 'multiple' || periodShiftData?.mode === 'multiple') && !formData.shiftName) {
      return false;
    }
    
    return true;
  };

  const validateStep2 = () => {
    // Step 2: Attendance Regulations validation
    // At least one working method should be selected
    if (selectedWorkingMethods.size === 0) {
      return false;
    }
    
    return true;
  };

  // Save draft function
  const saveDraft = async () => {
    const formData = form.getValues();
    
    const draftData = {
      frameworkName: formData.frameworkName,
      effectiveDate: formData.effectiveDate,
      endDate: formData.endDate,
      shiftName: formData.shiftName,
      businessHours: formData.businessHours,
      breaks: formData.breaks,
      attendanceScheduler: formData.attendanceScheduler,
      selectedWorkingMethods: Array.from(selectedWorkingMethods),
      selectedNotificationRules: Array.from(selectedNotificationRules),
      assignedEmployees: Array.from(selectedEmployees),
      recordingModes: formData.recordingModes,
      communicationPreferences: communicationPreferences,
      notifications: formData.notifications,
      status: 'Draft',
      employeeCount: selectedEmployees.size,
    };

    try {
      let response;
      const { apiRequest } = await import("@/lib/queryClient");
      
      if (editingFramework) {
        response = await apiRequest('PUT', `/api/frameworks/${editingFramework.id}`, draftData);
      } else {
        response = await apiRequest('POST', '/api/frameworks', draftData);
      }
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      queryClient.invalidateQueries({ queryKey: ['/api/frameworks'] });
      
      toast({
        title: 'Success',
        description: 'Framework saved as draft',
      });
      
      // Close form and navigate to landing page
      onClose();
    } catch (error) {
      console.error('Draft save error:', error);
      toast({
        title: 'Error',
        description: `Failed to save draft: ${error instanceof Error ? error.message : 'Unknown error'}`,
        variant: 'destructive',
      });
    }
  };

  // Create framework mutation
  const createFrameworkMutation = useMutation({
    mutationFn: async (frameworkData: any) => {
      const { apiRequest } = await import("@/lib/queryClient");
      const response = await apiRequest('POST', '/api/frameworks', frameworkData);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      return await response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['/api/frameworks'] });
      toast({
        title: 'Success',
        description: data?.message || 'Framework created successfully',
      });
      onClose();
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: 'Failed to create framework',
        variant: 'destructive',
      });
    },
  });

  // Update framework mutation
  const updateFrameworkMutation = useMutation({
    mutationFn: async ({ id, data: frameworkData }: { id: number; data: any }) => {
      const { apiRequest } = await import("@/lib/queryClient");
      const response = await apiRequest('PUT', `/api/frameworks/${id}`, frameworkData);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      return await response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['/api/frameworks'] });
      toast({
        title: 'Success',
        description: 'Framework updated successfully',
      });
      onSave?.(data);
      onClose();
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: 'Failed to update framework',
        variant: 'destructive',
      });
    },
  });

  // Handle form submission
  const handleSubmit = () => {
    if (currentStep !== 4) {
      // Validate current step before proceeding
      form.trigger().then((isValid) => {
        if (isValid || currentStep === 1) {
          setCurrentStep(Math.min(4, currentStep + 1));
        }
      });
      return;
    }

    // Final validation before submission
    form.handleSubmit((formData) => {
      console.log('✅ Form validation passed - Publishing framework with comprehensive data from all steps');
      
      const frameworkData = {
        // Step 1: Framework Configuration
        frameworkName: formData.frameworkName,
        effectiveDate: formData.effectiveDate,
        endDate: formData.endDate,
        shiftName: formData.shiftName,
        frameworkNumber: editingFramework?.frameworkNumber || generateFrameworkNumber(),
        
        // Step 2: Working Methods
        selectedWorkingMethods: Array.from(selectedWorkingMethods),
        workingMethodIds: Array.from(selectedWorkingMethods),
        
        // Step 3: Business Configuration
        businessHours: formData.businessHours,
        businessHoursIds: selectedBusinessHours,
        breaks: formData.breaks,
        breakIds: selectedBreaks,
        attendanceScheduler: formData.attendanceScheduler,
        attendanceSchedulerIds: selectedProcessSchedulers,
        selectedNotificationRules: Array.from(selectedNotificationRules),
        selectedRecordingModes: Array.from(selectedRecordingModes),
        recordingModes: formData.recordingModes,
        communicationPreferences: communicationPreferences,
        notifications: formData.notifications,
        
        // Step 4: Employee Assignment  
        assignmentMode: assignmentMode,
        assignedEmployees: (() => {
          if (assignmentMode === 'employee') {
            return Array.from(selectedEmployees);
          } else if (assignmentMode === 'attribute') {
            const matchingEmployees = getEmployeesMatchingAttributes();
            return matchingEmployees.map((emp: any) => emp.employee_number || emp.user_name).filter(id => id && id !== 'undefined');
          }
          return [];
        })(),
        assignedEmployeeIds: (() => {
          if (assignmentMode === 'employee') {
            return Array.from(selectedEmployees);
          } else if (assignmentMode === 'attribute') {
            const matchingEmployees = getEmployeesMatchingAttributes();
            return matchingEmployees.map((emp: any) => emp.employee_number || emp.user_name).filter(id => id && id !== 'undefined');
          }
          return [];
        })(),
        employeeCount: (() => {
          if (assignmentMode === 'employee') {
            return selectedEmployees.size;
          } else if (assignmentMode === 'attribute') {
            const matchingEmployees = getEmployeesMatchingAttributes();
            return matchingEmployees.length;
          }
          return 0;
        })(),
        selectedAttributes: assignmentMode === 'attribute' 
          ? attributeConditions.filter(condition => condition.attributeType && condition.attributeValue) 
          : null,
        
        // Publishing metadata
        status: 'published',
        isActive: true,
        publishedAt: new Date().toISOString(),
        publishedBy: 'current_user', // This could be from auth context
      };

      console.log('📤 Final framework data being sent:', frameworkData);

      if (editingFramework) {
        updateFrameworkMutation.mutate({ id: editingFramework.id, data: frameworkData });
      } else {
        createFrameworkMutation.mutate(frameworkData);
      }
    }, (errors) => {
      console.error('❌ Form validation failed:', errors);
      toast({
        title: 'Validation Error',
        description: 'Please check all required fields are filled correctly.',
        variant: 'destructive',
      });
    })();
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-2 sm:p-4">
      <div className="bg-white rounded-xl w-full max-w-6xl h-full max-h-[95vh] sm:max-h-[90vh] flex flex-col">
        
        {/* Header with form fields */}
        <div className="p-4 sm:p-6 border-b bg-gray-50 relative rounded-t-xl">
          {/* Close button */}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="absolute top-2 right-2 sm:top-4 sm:right-4 h-8 w-8 p-0"
          >
            <X className="h-4 w-4" />
          </Button>
          {/* Framework Details Collapsible Section */}
          <div className="mb-4 sm:mb-6">
            <button
              onClick={() => setIsFrameworkHeaderExpanded(!isFrameworkHeaderExpanded)}
              className="flex items-center gap-2 text-lg font-semibold text-gray-900 hover:text-gray-700 mb-3"
            >
              {isFrameworkHeaderExpanded ? (
                <ChevronDown className="h-5 w-5" />
              ) : (
                <ChevronRight className="h-5 w-5" />
              )}
              Framework Details
            </button>
            
            {isFrameworkHeaderExpanded && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                <div>
                  <Label htmlFor="frameworkName" className="text-sm font-medium text-gray-700">Framework Name *</Label>
                  <Input
                    id="frameworkName"
                    {...form.register("frameworkName")}
                    className={`mt-1 ${form.formState.errors.frameworkName ? 'border-red-500' : ''}`}
                    placeholder="Enter framework name"
                  />
                  {form.formState.errors.frameworkName && (
                    <p className="text-red-500 text-xs mt-1">{String(form.formState.errors.frameworkName.message)}</p>
                  )}
                </div>
                <div>
                  <Label htmlFor="effectiveDate" className="text-sm font-medium text-gray-700">Effective Date *</Label>
              <div className="relative">
                <Input
                  id="effectiveDate"
                  type="date"
                  {...form.register("effectiveDate")}
                  onChange={(e) => {
                    const date = e.target.value;
                    if (date) {
                      form.setValue("effectiveDate", date);
                      form.trigger("effectiveDate");
                    }
                  }}
                  className={`mt-1 date-input-custom ${form.formState.errors.effectiveDate ? 'border-red-500' : ''}`}
                  min={periodShiftData?.startDate ? (() => {
                    const [day, month, year] = periodShiftData.startDate.split('-');
                    const monthMap: { [key: string]: string } = {
                      'Jan': '01', 'Feb': '02', 'Mar': '03', 'Apr': '04', 'May': '05', 'Jun': '06',
                      'Jul': '07', 'Aug': '08', 'Sep': '09', 'Oct': '10', 'Nov': '11', 'Dec': '12'
                    };
                    return `${year}-${monthMap[month]}-${day.padStart(2, '0')}`;
                  })() : "2025-01-01"}
                  max={periodShiftData?.endDate ? (() => {
                    const [day, month, year] = periodShiftData.endDate.split('-');
                    const monthMap: { [key: string]: string } = {
                      'Jan': '01', 'Feb': '02', 'Mar': '03', 'Apr': '04', 'May': '05', 'Jun': '06',
                      'Jul': '07', 'Aug': '08', 'Sep': '09', 'Oct': '10', 'Nov': '11', 'Dec': '12'
                    };
                    return `${year}-${monthMap[month]}-${day.padStart(2, '0')}`;
                  })() : "2025-12-31"}
                />

              </div>
              {form.formState.errors.effectiveDate && (
                <p className="text-red-500 text-xs mt-1">{String(form.formState.errors.effectiveDate.message)}</p>
              )}
            </div>
            <div>
              <Label htmlFor="endDate" className="text-sm font-medium text-gray-700">End Date *</Label>
              <Input
                id="endDate"
                type="date"
                {...form.register("endDate")}
                onChange={(e) => {
                  const date = e.target.value;
                  if (date) {
                    form.setValue("endDate", date);
                    form.trigger("endDate");
                  }
                }}
                className={`mt-1 date-input-custom ${form.formState.errors.endDate ? 'border-red-500' : ''}`}
                min={periodShiftData?.startDate ? (() => {
                  const [day, month, year] = periodShiftData.startDate.split('-');
                  const monthMap: { [key: string]: string } = {
                    'Jan': '01', 'Feb': '02', 'Mar': '03', 'Apr': '04', 'May': '05', 'Jun': '06',
                    'Jul': '07', 'Aug': '08', 'Sep': '09', 'Oct': '10', 'Nov': '11', 'Dec': '12'
                  };
                  return `${year}-${monthMap[month]}-${day.padStart(2, '0')}`;
                })() : "2025-01-01"}
                max={periodShiftData?.endDate ? (() => {
                  const [day, month, year] = periodShiftData.endDate.split('-');
                  const monthMap: { [key: string]: string } = {
                    'Jan': '01', 'Feb': '02', 'Mar': '03', 'Apr': '04', 'May': '05', 'Jun': '06',
                    'Jul': '07', 'Aug': '08', 'Sep': '09', 'Oct': '10', 'Nov': '11', 'Dec': '12'
                  };
                  return `${year}-${monthMap[month]}-${day.padStart(2, '0')}`;
                })() : "2025-12-31"}
              />
              {form.formState.errors.endDate && (
                <p className="text-red-500 text-xs mt-1">{String(form.formState.errors.endDate.message)}</p>
              )}
                </div>
              </div>
            )}
          </div>

          {/* Progress Steps - Clickable */}
          <div className="flex items-center space-x-2 sm:space-x-4 overflow-x-auto">
            {[1, 2, 3, 4].map((step) => (
              <div key={step} className="flex items-center shrink-0">
                <button
                  onClick={() => {
                    // Allow navigation to completed steps or next step if current step is valid
                    if (step < currentStep || 
                        (step === currentStep + 1 && currentStep === 1 && validateStep1()) ||
                        (step === currentStep + 1 && currentStep === 2 && validateStep2()) ||
                        step === currentStep) {
                      setCurrentStep(step);
                    }
                  }}
                  disabled={step > currentStep + 1 || 
                           (step === currentStep + 1 && currentStep === 1 && !validateStep1()) ||
                           (step === currentStep + 1 && currentStep === 2 && !validateStep2())}
                  className={`w-6 h-6 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-xs sm:text-sm font-medium transition-colors ${
                    currentStep >= step 
                      ? 'bg-blue-600 text-white hover:bg-blue-700' 
                      : step === currentStep + 1 && 
                        ((currentStep === 1 && validateStep1()) || (currentStep === 2 && validateStep2()) || currentStep >= 3)
                        ? 'bg-blue-100 text-blue-600 hover:bg-blue-200 cursor-pointer'
                        : 'bg-gray-200 text-gray-600 cursor-not-allowed'
                  } disabled:opacity-50`}
                >
                  {step}
                </button>
                <span className="ml-1 sm:ml-2 text-xs sm:text-sm text-gray-700 hidden sm:inline">
                  {step === 1 && "Initial Setup"}
                  {step === 2 && "Attendance Regulations"} 
                  {step === 3 && "Attendance Tracking"}
                  {step === 4 && "Assign Employees"}
                </span>
                {step < 4 && <div className="w-4 sm:w-8 h-px bg-gray-300 mx-2 sm:mx-4" />}
              </div>
            ))}
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-hidden">
          <div className="h-full overflow-y-auto p-4 sm:p-6">
            {/* Step 1: Initial Setup */}
            {currentStep === 1 && (
              <div className="space-y-6">
                
                {/* Shift Details Section */}
                <Card className="rounded-lg">
                  <CardContent className="p-6">
                    <div className="mb-4">
                      <h3 className="text-lg font-semibold">Shift Details</h3>
                    </div>
                    
                    <div className="space-y-4">
                      <div className="space-y-4">

                        
                        <div className="space-y-4">
                          {/* Shift Section - Full Width */}
                          <div>
                            {/* Show shift selection for multiple shifts OR show single shift indicator */}
                            {(periodShiftData?.shiftType === 'multiple' || periodShiftData?.mode === 'multiple') ? (
                              <div>
                                <Label htmlFor="shiftName">Select Shift *</Label>
                                <Select 
                                  value={form.watch("shiftName") || ""} 
                                  onValueChange={(value) => form.setValue("shiftName", value)}
                                >
                                  <SelectTrigger className="mt-1">
                                    <SelectValue placeholder="Select shift name" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {periodShiftData?.shiftNames?.length ? (
                                      periodShiftData.shiftNames.map((shiftName: string, index: number) => (
                                        <SelectItem key={index} value={shiftName}>
                                          {shiftName}
                                        </SelectItem>
                                      ))
                                    ) : (
                                      <SelectItem value="No shifts available">No shifts available</SelectItem>
                                    )}
                                  </SelectContent>
                                </Select>
                              </div>
                            ) : (
                              <div>
                                <Label htmlFor="shiftType">Shift Configuration</Label>
                                <div className="mt-1 p-3 bg-green-50 border border-green-200 rounded-md">
                                  <div className="flex items-center gap-2">
                                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                                    <span className="text-sm font-medium text-green-700">Single Shift Mode</span>
                                  </div>
                                  <p className="text-xs text-green-600 mt-1">
                                    Single shift configuration has been applied for this framework
                                  </p>
                                </div>
                              </div>
                            )}
                          </div>
                          
                          {/* Business Hours Section - Full Width Below Shift */}
                          <div>
                            <Label htmlFor="businessHours">Business Hours *</Label>
                            <Select 
                              value={form.watch("businessHours") || ""} 
                              onValueChange={(value) => form.setValue("businessHours", value)}
                            >
                              <SelectTrigger className="mt-1">
                                <SelectValue placeholder="Select business hours" />
                              </SelectTrigger>
                              <SelectContent>
                                {businessHoursData?.length ? (
                                  businessHoursData.map((item: any) => {
                                    let displayText = item.name;
                                    
                                    // Add configured values in brackets based on type (note: API returns lowercase types)
                                    if (item.type === "business-hours" && item.startTime && item.endTime) {
                                      // For Business Hours type: Show start and end time
                                      displayText += ` (${item.startTime} - ${item.endTime})`;
                                    } else if (item.type === "quantity" && item.quantity && item.unitsOfMeasure) {
                                      // For Quantity type: Show quantity and unit
                                      displayText += ` (${item.quantity} ${item.unitsOfMeasure})`;
                                    } else if (item.type === "custom") {
                                      // For Custom type: Show all 4 values (start time, end time, quantity, unit)
                                      const parts = [];
                                      if (item.startTime && item.endTime) {
                                        parts.push(`${item.startTime} - ${item.endTime}`);
                                      }
                                      if (item.quantity && item.unitsOfMeasure) {
                                        parts.push(`${item.quantity} ${item.unitsOfMeasure}`);
                                      }
                                      if (parts.length > 0) {
                                        displayText += ` (${parts.join(', ')})`;
                                      }
                                    }
                                    
                                    return (
                                      <SelectItem key={item.id} value={item.name}>
                                        {displayText}
                                      </SelectItem>
                                    );
                                  })
                                ) : (
                                  <SelectItem value="no-data" disabled>No business hours configured</SelectItem>
                                )}
                              </SelectContent>
                            </Select>
                          </div>
                          
                          {/* Breaks Multi-Selection */}
                          <div className="col-span-full">
                            <Label htmlFor="breaks">Breaks</Label>
                            <Select 
                              value="" 
                              onValueChange={(value) => {
                                const currentBreaks = form.watch("breaks") as string[] || [];
                                if (!currentBreaks.includes(value)) {
                                  form.setValue("breaks", [...currentBreaks, value] as string[]);
                                }
                              }}
                            >
                              <SelectTrigger className="mt-1">
                                <SelectValue placeholder="Select breaks to add" />
                              </SelectTrigger>
                              <SelectContent>
                                {breaksData?.length ? (
                                  breaksData
                                    .filter((item: any) => !(form.watch("breaks") as string[] || []).includes(item.name))
                                    .map((item: any) => {
                                      let displayText = item.name;
                                      
                                      // Add break details in brackets
                                      if (item.type === "fixed" && item.startTime && item.endTime) {
                                        displayText += ` (Fixed: ${item.startTime} - ${item.endTime})`;
                                      } else if (item.type === "flexible" && item.duration) {
                                        displayText += ` (Flexible: ${item.duration} min)`;
                                      }
                                      
                                      return (
                                        <SelectItem key={item.id} value={item.name}>
                                          {displayText}
                                        </SelectItem>
                                      );
                                    })
                                ) : (
                                  <SelectItem value="no-data" disabled>No breaks configured</SelectItem>
                                )}
                              </SelectContent>
                            </Select>
                            
                            {/* Selected Breaks Table */}
                            {(form.watch("breaks") as string[] || []).length > 0 && (
                              <div className="mt-3">
                                <h4 className="text-sm font-medium mb-2">Selected Breaks:</h4>
                                <div className="border rounded-md">
                                  <table className="w-full text-sm">
                                    <thead className="bg-muted/50">
                                      <tr>
                                        <th className="text-left p-2 border-b">Break Name</th>
                                        <th className="text-left p-2 border-b">Type</th>
                                        <th className="text-left p-2 border-b">Time/Duration</th>
                                        <th className="text-center p-2 border-b w-16">Action</th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {(form.watch("breaks") as string[] || []).map((breakName: string, index: number) => {
                                        const breakItem = breaksData?.find((item: any) => item.name === breakName);
                                        return (
                                          <tr key={index} className="border-b last:border-b-0">
                                            <td className="p-2">{breakName}</td>
                                            <td className="p-2 capitalize">{breakItem?.type || 'N/A'}</td>
                                            <td className="p-2">
                                              {breakItem?.type === "fixed" && breakItem?.startTime && breakItem?.endTime ? 
                                                `${breakItem.startTime} - ${breakItem.endTime}` :
                                                breakItem?.type === "flexible" && breakItem?.duration ?
                                                `${breakItem.duration} min` : 'N/A'
                                              }
                                            </td>
                                            <td className="p-2 text-center">
                                              <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => {
                                                  const currentBreaks = form.watch("breaks") as string[] || [];
                                                  form.setValue("breaks", currentBreaks.filter((b: string) => b !== breakName) as string[]);
                                                }}
                                              >
                                                ×
                                              </Button>
                                            </td>
                                          </tr>
                                        );
                                      })}
                                    </tbody>
                                  </table>
                                </div>
                              </div>
                            )}
                          </div>
                          
                          {/* Attendance Process Scheduler Selection */}
                          <div className="col-span-full">
                            <Label htmlFor="attendanceScheduler">Attendance Process Scheduler *</Label>
                            <Select 
                              value={form.watch("attendanceScheduler") || ""} 
                              onValueChange={(value) => form.setValue("attendanceScheduler", value)}
                            >
                              <SelectTrigger className="mt-1">
                                <SelectValue placeholder="Select attendance scheduler" />
                              </SelectTrigger>
                              <SelectContent>
                                {attendanceSchedulersData?.length ? (
                                  attendanceSchedulersData.map((item: any) => {
                                    let displayText = item.name;
                                    
                                    // Add scheduler details with timings in brackets
                                    const timingParts = [];
                                    
                                    // Format slot timings
                                    if (item.slots && item.slots.length > 0) {
                                      const slotTimings = item.slots.map((slot: any) => {
                                        const hour = slot.hour === 12 ? 12 : slot.hour % 12 || 12;
                                        const minute = slot.minute.toString().padStart(2, '0');
                                        return `${hour}:${minute} ${slot.period}`;
                                      });
                                      
                                      if (slotTimings.length <= 3) {
                                        timingParts.push(slotTimings.join(', '));
                                      } else {
                                        timingParts.push(`${slotTimings.slice(0, 2).join(', ')}, +${slotTimings.length - 2} more`);
                                      }
                                    }
                                    
                                    // Add frequency if available
                                    if (item.frequency) {
                                      timingParts.push(`${item.frequency} times`);
                                    }
                                    
                                    // Build final display text based on type
                                    if (item.type === "Daily") {
                                      const timings = timingParts.length > 0 ? ` - ${timingParts.join(', ')}` : '';
                                      displayText += ` (Daily${timings})`;
                                    } else if (item.type === "Weekly") {
                                      const dayCount = item.dayOfWeek?.length || 0;
                                      const timings = timingParts.length > 0 ? ` - ${timingParts.join(', ')}` : '';
                                      displayText += ` (Weekly - ${dayCount} days${timings})`;
                                    } else {
                                      // For other types, show available timing information
                                      if (timingParts.length > 0) {
                                        displayText += ` (${timingParts.join(', ')})`;
                                      }
                                    }
                                    
                                    return (
                                      <SelectItem key={item.id} value={item.name}>
                                        {displayText}
                                      </SelectItem>
                                    );
                                  })
                                ) : (
                                  <SelectItem value="no-data" disabled>No schedulers configured</SelectItem>
                                )}
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>


              </div>
            )}

            {/* Step 2: Attendance Regulations */}
            {currentStep === 2 && (
              <div className="space-y-6">
                
                {/* Working Method Section */}
                <Card className="rounded-lg">
                  <CardContent className="p-6">
                    <div className="mb-4">
                      <h3 className="text-lg font-semibold">Working Methods</h3>
                    </div>
                    
                    <div className="space-y-4">
                      <div className="space-y-4">
                        <div>
                          <Label>Select Working Methods (Multiple Selection) *</Label>
                          <Select 
                            value=""
                            onValueChange={(value) => {
                              if (value && value !== "no-data") {
                                const methodId = parseInt(value);
                                if (methodId && !selectedWorkingMethods.has(methodId)) {
                                  const newSelection = new Set(selectedWorkingMethods);
                                  newSelection.add(methodId);
                                  setSelectedWorkingMethods(newSelection);
                                  
                                  // Update form value
                                  const currentMethods = form.watch("selectedWorkingMethods") || [];
                                  form.setValue("selectedWorkingMethods", [...currentMethods, methodId]);
                                }
                              }
                            }}
                          >
                            <SelectTrigger className="mt-1">
                              <SelectValue placeholder="Choose working methods to add" />
                            </SelectTrigger>
                            <SelectContent>
                              {workingMethodsData?.length ? (
                                workingMethodsData
                                  .filter((method: any) => !selectedWorkingMethods.has(method.id))
                                  .map((method: any) => (
                                    <SelectItem key={method.id} value={method.id.toString()}>
                                      {method.name} ({method.type})
                                    </SelectItem>
                                  ))
                              ) : (
                                <SelectItem value="no-data" disabled>No working methods configured</SelectItem>
                              )}
                            </SelectContent>
                          </Select>
                          
                          {/* Selected Working Methods Table */}
                          {selectedWorkingMethods.size > 0 && (
                            <div className="mt-4">
                              <h4 className="text-sm font-medium mb-2">Selected Working Methods:</h4>
                              <div className="border rounded-lg">
                                <table className="w-full text-sm">
                                  <thead className="bg-muted/50">
                                    <tr>
                                      <th className="text-left p-3 border-b">Method Name</th>
                                      <th className="text-left p-3 border-b">Type</th>
                                      <th className="text-left p-3 border-b">Description</th>
                                      <th className="text-center p-3 border-b w-20">Action</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {Array.from(selectedWorkingMethods).map((methodId) => {
                                      const method = workingMethodsData?.find((m: any) => m.id === methodId);
                                      if (!method) return null;
                                      
                                      return (
                                        <tr key={methodId} className="border-b last:border-b-0">
                                          <td className="p-3 font-medium">{method.name}</td>
                                          <td className="p-3">
                                            <span className="inline-flex px-2 py-1 text-xs font-medium rounded-full bg-blue-100 text-blue-700">
                                              {method.type}
                                            </span>
                                          </td>
                                          <td className="p-3 text-muted-foreground">
                                            {method.description || 'No description'}
                                          </td>
                                          <td className="p-3 text-center">
                                            <Button
                                              type="button"
                                              variant="ghost"
                                              size="sm"
                                              onClick={() => {
                                                const newSelection = new Set(selectedWorkingMethods);
                                                newSelection.delete(methodId);
                                                setSelectedWorkingMethods(newSelection);
                                                
                                                // Update form value
                                                const currentMethods = form.watch("selectedWorkingMethods") || [];
                                                form.setValue("selectedWorkingMethods", currentMethods.filter(id => id !== methodId));
                                              }}
                                              className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                            >
                                              <X className="h-4 w-4" />
                                            </Button>
                                          </td>
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Attendance Notification Rules Section */}
                <Card className="rounded-lg">
                  <CardContent className="p-6">
                    <div className="mb-4">
                      <h3 className="text-lg font-semibold">Attendance Notification Rules</h3>
                    </div>
                    
                    <div className="space-y-4">
                      <div className="space-y-4">
                        <div>
                          <Label>Select Notification Rules (Multiple Selection)</Label>
                          <Select 
                            value=""
                            onValueChange={(value) => {
                              if (value && value !== "no-data") {
                                const ruleId = parseInt(value);
                                if (ruleId && !selectedNotificationRules.has(ruleId)) {
                                  const newSelection = new Set(selectedNotificationRules);
                                  newSelection.add(ruleId);
                                  setSelectedNotificationRules(newSelection);
                                  
                                  // Update form value
                                  const currentRules = form.watch("selectedNotificationRules") || [];
                                  form.setValue("selectedNotificationRules", [...currentRules, ruleId]);
                                }
                              }
                            }}
                          >
                            <SelectTrigger className="mt-1">
                              <SelectValue placeholder="Choose notification rules to add" />
                            </SelectTrigger>
                            <SelectContent>
                              {attendanceNotificationsData?.length ? (
                                attendanceNotificationsData
                                  .filter((rule: any) => !selectedNotificationRules.has(rule.id))
                                  .map((rule: any) => (
                                    <SelectItem key={rule.id} value={rule.id.toString()}>
                                      {rule.ruleName} - {rule.conditionType} {rule.conditionOperator} {rule.conditionValue} {rule.conditionUnit}
                                    </SelectItem>
                                  ))
                              ) : (
                                <SelectItem value="no-data" disabled>No notification rules configured</SelectItem>
                              )}
                            </SelectContent>
                          </Select>
                          
                          {/* Selected Notification Rules Table */}
                          {selectedNotificationRules.size > 0 && (
                            <div className="mt-4">
                              <h4 className="text-sm font-medium mb-2">Selected Notification Rules:</h4>
                              <div className="border rounded-lg">
                                <table className="w-full text-sm">
                                  <thead className="bg-muted/50">
                                    <tr>
                                      <th className="text-left p-3 border-b">Rule Name</th>
                                      <th className="text-left p-3 border-b">Condition</th>
                                      <th className="text-left p-3 border-b">Outcome</th>
                                      <th className="text-left p-3 border-b">Period</th>
                                      <th className="text-center p-3 border-b w-20">Action</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {Array.from(selectedNotificationRules).map((ruleId) => {
                                      const rule = attendanceNotificationsData?.find((r: any) => r.id === ruleId);
                                      if (!rule) return null;
                                      
                                      // Build condition text
                                      let conditionText = `${rule.conditionType} ${rule.conditionOperator} ${rule.conditionValue} ${rule.conditionUnit}`;
                                      if (rule.conditionOperator2 && rule.conditionValue2) {
                                        conditionText += ` & ${rule.conditionOperator2} ${rule.conditionValue2} ${rule.conditionUnit}`;
                                      }
                                      
                                      return (
                                        <tr key={ruleId} className="border-b last:border-b-0">
                                          <td className="p-3 font-medium">{rule.ruleName}</td>
                                          <td className="p-3">{conditionText}</td>
                                          <td className="p-3">
                                            <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
                                              rule.outcomeType === 'reward' 
                                                ? 'bg-green-100 text-green-700' 
                                                : 'bg-red-100 text-red-700'
                                            }`}>
                                              {rule.outcomeType === 'reward' ? '🎁' : '⚠️'} {rule.selectOutcome}
                                            </span>
                                          </td>
                                          <td className="p-3 text-muted-foreground">{rule.period}</td>
                                          <td className="p-3 text-center">
                                            <Button
                                              type="button"
                                              variant="ghost"
                                              size="sm"
                                              onClick={() => {
                                                const newSelection = new Set(selectedNotificationRules);
                                                newSelection.delete(ruleId);
                                                setSelectedNotificationRules(newSelection);
                                                
                                                // Update form value
                                                const currentRules = form.watch("selectedNotificationRules") || [];
                                                form.setValue("selectedNotificationRules", currentRules.filter(id => id !== ruleId));
                                              }}
                                              className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                            >
                                              <X className="h-4 w-4" />
                                            </Button>
                                          </td>
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}

            {/* Step 3: Attendance Tracking */}
            {currentStep === 3 && (
              <div className="space-y-6">
                
                {/* Recording Modes Section */}
                <Card className="rounded-lg">
                  <CardContent className="p-6">
                    <div className="mb-4">
                      <h3 className="text-lg font-semibold">Recording Modes</h3>
                      <p className="text-sm text-gray-600 mt-1">Select the attendance recording methods to be used in this framework</p>
                    </div>
                    
                    <div className="space-y-4">
                      {recordingModesData?.isLoading ? (
                        <div className="flex items-center justify-center py-8">
                          <div className="text-gray-500">Loading recording modes...</div>
                        </div>
                      ) : recordingModesData && recordingModesData.length > 0 ? (
                        <div className="space-y-4">
                          {/* Multiselect dropdown for recording modes */}
                          <div>
                            <Label className="text-sm font-medium text-gray-700 mb-2 block">Select Recording Modes</Label>
                            <Select 
                              value="" 
                              onValueChange={(value) => {
                                const recordingModeId = parseInt(value);
                                const newSelection = new Set(selectedRecordingModes);
                                
                                // Only add if not already selected (no toggle behavior in dropdown)
                                if (!newSelection.has(recordingModeId)) {
                                  newSelection.add(recordingModeId);
                                  setSelectedRecordingModes(newSelection);
                                  
                                  // Update form value
                                  const currentModes = form.watch("recordingModes") || [];
                                  form.setValue("recordingModes", [...currentModes, recordingModeId]);
                                }
                              }}
                            >
                              <SelectTrigger className="mt-1">
                                <SelectValue placeholder="Choose recording modes..." />
                              </SelectTrigger>
                              <SelectContent>
                                {recordingModesData
                                  .filter((mode: any) => !selectedRecordingModes.has(mode.id))
                                  .map((mode: any) => (
                                    <SelectItem key={mode.id} value={mode.id.toString()}>
                                      <span>{mode.category} - {mode.type}</span>
                                    </SelectItem>
                                  ))}
                                {recordingModesData.filter((mode: any) => !selectedRecordingModes.has(mode.id)).length === 0 && (
                                  <SelectItem value="no-options" disabled>
                                    <span className="text-gray-500">All recording modes selected</span>
                                  </SelectItem>
                                )}
                              </SelectContent>
                            </Select>
                          </div>
                          
                          {/* Selected Recording Modes Table */}
                          {selectedRecordingModes.size > 0 && (
                            <div className="mt-4">
                              <h4 className="text-sm font-medium mb-2">Selected Recording Modes:</h4>
                              <div className="border rounded-lg">
                                <table className="w-full text-sm">
                                  <thead className="bg-muted/50">
                                    <tr>
                                      <th className="text-left p-3 font-medium">Category</th>
                                      <th className="text-left p-3 font-medium">Type</th>
                                      <th className="text-left p-3 font-medium">Sub Types</th>
                                      <th className="text-center p-3 font-medium">Action</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {Array.from(selectedRecordingModes).map((modeId) => {
                                      const mode = recordingModesData.find((m: any) => m.id === modeId);
                                      if (!mode) return null;
                                      
                                      return (
                                        <tr key={modeId} className="border-t">
                                          <td className="p-3">{mode.category}</td>
                                          <td className="p-3">{mode.type}</td>
                                          <td className="p-3">
                                            {Array.isArray(mode.subType) && mode.subType.length > 0 
                                              ? mode.subType.join(', ') 
                                              : 'N/A'}
                                          </td>
                                          <td className="p-3 text-center">
                                            <Button
                                              type="button"
                                              variant="ghost"
                                              size="sm"
                                              onClick={() => {
                                                const newSelection = new Set(selectedRecordingModes);
                                                newSelection.delete(modeId);
                                                setSelectedRecordingModes(newSelection);
                                                
                                                // Update form value
                                                const currentModes = form.watch("recordingModes") || [];
                                                form.setValue("recordingModes", currentModes.filter(id => id !== modeId));
                                              }}
                                              className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                            >
                                              <X className="h-4 w-4" />
                                            </Button>
                                          </td>
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="text-center py-8 text-gray-500">
                          <p>No recording modes available.</p>
                          <p className="text-xs mt-1">Configure recording modes first to enable this section.</p>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>

                {/* Notifications Section */}
                <Card className="rounded-lg">
                  <CardContent className="p-6">
                    <div className="mb-4">
                      <h3 className="text-lg font-semibold">Communication Preferences</h3>
                      <p className="text-sm text-gray-600 mt-1">Configure how attendance notifications will be delivered to employees and managers</p>
                    </div>
                    
                    <div className="space-y-6">
                      {/* Daily Report Section */}
                      <div className="space-y-4">
                        <Label className="text-sm font-medium text-gray-700">Daily Attendance Summary</Label>

                        <div className="border rounded-lg p-4 bg-gray-50">
                          {isLoadingChannels ? (
                            <div className="text-sm text-gray-500">Loading communication channels...</div>
                          ) : channelsError ? (
                            <div className="text-sm text-red-500">Error loading channels: {String(channelsError)}</div>
                          ) : (
                            <div className="space-y-3">
                            <div className="flex items-center space-x-2">
                              <input
                                type="radio"
                                id="daily-email"
                                name="dailyReport"
                                value="email"
                                checked={communicationPreferences.dailyReport === 'email'}
                                onChange={(e) => {
                                  const updated = {
                                    ...communicationPreferences,
                                    dailyReport: e.target.value as 'email' | 'in-app' | 'none'
                                  };
                                  setCommunicationPreferences(updated);
                                }}
                                disabled={communicationChannelsData?.email !== true}
                              />
                              <Label htmlFor="daily-email" className="text-sm">Email</Label>
                            </div>
                            <div className="flex items-center space-x-2">
                              <input
                                type="radio"
                                id="daily-inapp"
                                name="dailyReport"
                                value="in-app"
                                checked={communicationPreferences.dailyReport === 'in-app'}
                                onChange={(e) => {
                                  const updated = {
                                    ...communicationPreferences,
                                    dailyReport: e.target.value as 'email' | 'in-app' | 'none'
                                  };
                                  setCommunicationPreferences(updated);
                                }}
                                disabled={communicationChannelsData?.in_app !== true}
                              />
                              <Label htmlFor="daily-inapp" className="text-sm">In-App</Label>
                            </div>
                            <div className="flex items-center space-x-2">
                              <input
                                type="radio"
                                id="daily-none"
                                name="dailyReport"
                                value="none"
                                checked={communicationPreferences.dailyReport === 'none'}
                                onChange={(e) => {
                                  const updated = {
                                    ...communicationPreferences,
                                    dailyReport: e.target.value as 'email' | 'in-app' | 'none'
                                  };
                                  setCommunicationPreferences(updated);

                                }}
                              />
                              <Label htmlFor="daily-none" className="text-sm">Do not send</Label>
                            </div>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Attendance Notification Rules */}
                      <div className="space-y-4">
                        <Label className="text-sm font-medium text-gray-700">Notification Rules Configuration</Label>
                        <p className="text-sm text-gray-600">Configure delivery channels for each attendance notification rule</p>
                        
                        {attendanceNotificationsData && attendanceNotificationsData.length > 0 ? (
                          (() => {
                            // Filter to only show selected notification rules
                            const selectedRules = attendanceNotificationsData.filter((rule: any) => 
                              selectedNotificationRules.has(rule.id)
                            );
                            
                            return selectedRules.length > 0 ? (
                              <div className="border rounded-lg overflow-hidden">
                                <div className="overflow-x-auto">
                                  <table className="w-full">
                                    <thead className="bg-gray-100 border-b">
                                      <tr>
                                        <th className="text-left p-3 text-sm font-medium text-gray-700">Rule Name</th>
                                        <th className="text-left p-3 text-sm font-medium text-gray-700">Rule Summary</th>
                                        <th className="text-left p-3 text-sm font-medium text-gray-700">Delivery Channel</th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {selectedRules.map((rule: any, index: number) => {
                                        // Build rule summary text
                                        let ruleSummary = `${rule.conditionType} ${rule.conditionOperator} ${rule.conditionValue} ${rule.conditionUnit}`;
                                        if (rule.conditionOperator2 && rule.conditionValue2) {
                                          ruleSummary += ` & ${rule.conditionOperator2} ${rule.conditionValue2} ${rule.conditionUnit}`;
                                        }
                                        ruleSummary += ` → ${rule.selectOutcome}`;
                                        
                                        return (
                                          <tr key={rule.id} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                                            <td className="p-3 text-sm font-medium">{rule.ruleName}</td>
                                            <td className="p-3 text-sm text-gray-600">{ruleSummary}</td>
                                            <td className="p-3">
                                              <Select
                                                value={communicationPreferences.notificationRules[rule.id] || 'none'}
                                                onValueChange={(value) => {
                                                  const updated = {
                                                    ...communicationPreferences,
                                                    notificationRules: {
                                                      ...communicationPreferences.notificationRules,
                                                      [rule.id]: value
                                                    }
                                                  };
                                                  setCommunicationPreferences(updated);
                
                                                }}
                                              >
                                                <SelectTrigger className="w-full min-w-[140px]">
                                                  <SelectValue placeholder="Select method" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                  <SelectItem value="none">Do not notify</SelectItem>
                                                  {communicationChannelsData?.email && <SelectItem value="email">Email</SelectItem>}
                                                  {communicationChannelsData?.sms && <SelectItem value="sms">SMS</SelectItem>}
                                                  {communicationChannelsData?.in_app && <SelectItem value="in-app">In-App</SelectItem>}
                                                  {communicationChannelsData?.whatsapp && <SelectItem value="whatsapp">WhatsApp</SelectItem>}
                                                  {!communicationChannelsData && (
                                                    <SelectItem value="disabled" disabled>
                                                      <span className="text-gray-500">No channels enabled</span>
                                                    </SelectItem>
                                                  )}
                                                </SelectContent>
                                              </Select>
                                            </td>
                                          </tr>
                                        );
                                      })}
                                    </tbody>
                                  </table>
                                </div>
                              </div>
                            ) : (
                              <div className="text-center py-8 text-gray-500 border rounded-lg">
                                <p>No notification rules selected in Section 2.</p>
                                <p className="text-xs mt-1">Go back to Section 2 and select notification rules first.</p>
                              </div>
                            );
                          })()
                        ) : (
                          <div className="text-center py-8 text-gray-500 border rounded-lg">
                            <p>No attendance notification rules found.</p>
                            <p className="text-xs mt-1">Create rules in the Attendance Notifications Engine first.</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}

            {/* Step 4: Assign Employees */}
            {currentStep === 4 && (
              <div className="space-y-6">
                <Card className="rounded-lg">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between mb-6">
                      <h3 className="text-lg font-semibold">Assign Employees to Framework</h3>
                      <div className="text-sm text-gray-600 bg-blue-50 px-3 py-1 rounded-lg">
                        {(() => {
                          if (assignmentMode === 'attribute') {
                            const matchingEmployees = getEmployeesMatchingAttributes();
                            return `${matchingEmployees.length} employees will be assigned`;
                          } else {
                            return `${selectedEmployees.size} employees selected`;
                          }
                        })()}
                      </div>
                    </div>
                    
                    {/* Assignment Mode Selection */}
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                      <div className="flex items-start gap-3">
                        <div className="text-blue-600 mt-0.5">
                          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                          </svg>
                        </div>
                        <div className="flex-1">
                          <h4 className="font-medium text-blue-900 mb-1">Recommended: Assign by Employee Attributes</h4>
                          <p className="text-sm text-blue-700 mb-3">
                            Assign employees automatically based on their department, location, or worker type. This includes existing employees and any who join later.
                          </p>
                          <div className="flex gap-3">
                            <Button
                              variant={assignmentMode === 'attribute' ? 'default' : 'outline'}
                              size="sm"
                              onClick={() => setAssignmentMode('attribute')}
                              className={assignmentMode === 'attribute' ? 'bg-blue-600 hover:bg-blue-700' : ''}
                            >
                              Assign by Attributes
                            </Button>
                            <Button
                              variant={assignmentMode === 'employee' ? 'default' : 'outline'}
                              size="sm"
                              onClick={switchToEmployeeMode}
                            >
                              Assign Individual Employees
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Attribute-based Assignment */}
                    {assignmentMode === 'attribute' && (
                      <div className="space-y-6">
                        <div>
                          <h4 className="font-medium mb-4">Define Employee Criteria</h4>
                          <p className="text-sm text-gray-600 mb-4">
                            Set attribute conditions using AND logic. All employees matching these criteria will be automatically assigned to this framework.
                          </p>
                          
                          <div className="space-y-4">
                            {attributeConditions.map((condition, index) => (
                              <div key={condition.id} className="border rounded-lg p-4 bg-gray-50">
                                <div className="flex items-center gap-4">
                                  {/* Condition Label */}
                                  <div className="text-sm font-medium text-gray-600 min-w-[60px]">
                                    {index === 0 ? 'Where' : 'AND'}
                                  </div>
                                  
                                  {/* Attribute Type Dropdown */}
                                  <div className="flex-1">
                                    <Label className="text-xs text-gray-500 mb-1 block">Attribute Type</Label>
                                    <Select
                                      value={condition.attributeType}
                                      onValueChange={(value) => updateAttributeCondition(condition.id, 'attributeType', value)}
                                    >
                                      <SelectTrigger className="h-9">
                                        <SelectValue placeholder="Select attribute type" />
                                      </SelectTrigger>
                                      <SelectContent>
                                        <SelectItem value="department">Department</SelectItem>
                                        <SelectItem value="location">Location</SelectItem>
                                        <SelectItem value="workerType">Worker Type</SelectItem>
                                      </SelectContent>
                                    </Select>
                                  </div>
                                  
                                  <div className="text-sm text-gray-400">is</div>
                                  
                                  {/* Attribute Value Dropdown */}
                                  <div className="flex-1">
                                    <Label className="text-xs text-gray-500 mb-1 block">Attribute Value</Label>
                                    <Select
                                      value={condition.attributeValue}
                                      onValueChange={(value) => updateAttributeCondition(condition.id, 'attributeValue', value)}
                                      disabled={!condition.attributeType}
                                    >
                                      <SelectTrigger className="h-9">
                                        <SelectValue placeholder={condition.attributeType ? "Select value" : "Select type first"} />
                                      </SelectTrigger>
                                      <SelectContent>
                                        {getAttributeValues(condition.attributeType).map((value: string) => (
                                          <SelectItem key={value} value={value}>
                                            {value}
                                          </SelectItem>
                                        ))}
                                      </SelectContent>
                                    </Select>
                                  </div>
                                  
                                  {/* Remove Condition Button */}
                                  {attributeConditions.length > 1 && (
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => removeAttributeCondition(condition.id)}
                                      className="text-red-500 hover:text-red-700 p-1"
                                    >
                                      <X className="w-4 h-4" />
                                    </Button>
                                  )}
                                </div>
                              </div>
                            ))}
                            
                            {/* Add Condition Button */}
                            <div className="flex justify-start">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={addAttributeCondition}
                                className="text-blue-600 border-blue-200 hover:bg-blue-50"
                              >
                                <Plus className="w-4 h-4 mr-2" />
                                Add AND Condition
                              </Button>
                            </div>
                          </div>

                          {/* Live Preview of Matching Employees */}
                          {(() => {
                            const matchingEmployees = getEmployeesMatchingAttributes();
                            const validConditions = attributeConditions.filter(c => c.attributeType && c.attributeValue);
                            
                            if (validConditions.length > 0) {
                              return (
                                <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                                  <h5 className="font-medium text-sm mb-2 text-blue-900">Matching Employees</h5>
                                  <div className="flex items-center gap-2 mb-3">
                                    <Badge variant="secondary" className="bg-blue-100 text-blue-800">
                                      {matchingEmployees.length} employees match
                                    </Badge>
                                    {validConditions.map((condition, index) => (
                                      <Badge key={condition.id} variant="outline" className="text-xs">
                                        {condition.attributeType}: {condition.attributeValue}
                                      </Badge>
                                    ))}
                                  </div>
                                  {matchingEmployees.length > 0 && (
                                    <div className="text-xs text-blue-700">
                                      <strong>Sample employees:</strong> {matchingEmployees.slice(0, 3).map((emp: any) => 
                                        `${emp.first_name || ''} ${emp.last_name || ''}`.trim() || emp.employee_number || emp.user_name
                                      ).join(', ')}
                                      {matchingEmployees.length > 3 && ` and ${matchingEmployees.length - 3} more...`}
                                    </div>
                                  )}
                                </div>
                              );
                            }
                            return null;
                          })()}
                        </div>
                      </div>
                    )}

                    {/* Employee-level Assignment (existing functionality) */}
                    {assignmentMode === 'employee' && (
                      <>
                        <h4 className="font-medium mb-4">Select Individual Employees</h4>
                        <p className="text-sm text-gray-600 mb-4">
                          Choose specific employees to assign to this framework. You can search, filter, and select employees individually.
                        </p>
                    
                    {/* Search and Filter */}
                    <div className="mb-6 space-y-4">
                      {/* Search Input */}
                      <div>
                        <Label>Search Employees</Label>
                        <div className="relative mt-1">
                          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                          <Input
                            placeholder="Search by name, employee ID, or email..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="pl-10"
                          />
                        </div>
                      </div>

                      {/* Statistics and Actions */}
                      <div className="flex flex-col sm:flex-row gap-4 justify-between">
                        {/* Statistics Badges */}
                        <div className="flex flex-wrap gap-2">
                            <Badge variant="secondary" className="text-xs">
                              Available: {employeeData?.data?.data?.data ? filterEmployees(employeeData.data.data.data).length : 0}
                            </Badge>
                            <Badge variant="default" className="text-xs bg-blue-600">
                              Assigned: {selectedEmployees.size}
                            </Badge>
                            {(() => {
                              if (!employeeData?.data?.data?.data) return null;
                              
                              const allEmployees = employeeData.data.data.data;
                              const assignedEmployeeIds = getAssignedEmployeeIds();
                              
                              // Count total employees assigned to other frameworks (regardless of current filters)
                              const assignedElsewhereCount = allEmployees.filter((employee: any) => {
                                const employeeId = employee.employee_number || employee.user_name;
                                return assignedEmployeeIds.has(employeeId);
                              }).length;
                              
                              return assignedElsewhereCount > 0 ? (
                                <Badge variant="outline" className="text-xs text-orange-600 border-orange-300">
                                  {assignedElsewhereCount} assigned elsewhere
                                </Badge>
                              ) : null;
                            })()}
                            {showOnlyUnassigned && (
                              <Badge variant="outline" className="text-xs text-blue-600 border-blue-300">
                                Showing unassigned only
                              </Badge>
                            )}
                            {selectedEmployees.size > 0 && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={clearSelection}
                                className="text-xs text-gray-500 hover:text-gray-700 h-auto p-1"
                              >
                                Clear
                              </Button>
                            )}
                        </div>

                        {/* Action Buttons */}
                        <div className="flex flex-wrap gap-2">
                          <Button
                            variant="outline"
                            onClick={async () => {
                              console.log('Filter button clicked');
                              setShowFilterModal(true);
                              console.log('About to fetch attribute list');
                              try {
                                const result = await fetchAttributeList();
                                console.log('Fetch result:', result);
                              } catch (error) {
                                console.error('Fetch error:', error);
                              }
                            }}
                            className="flex items-center gap-2 text-sm"
                            size="sm"
                          >
                            <Filter className="w-4 h-4" />
                            <span className="hidden sm:inline">Filter</span>
                          </Button>
                          <Button
                            variant={showOnlyUnassigned ? "default" : "outline"}
                            onClick={() => setShowOnlyUnassigned(!showOnlyUnassigned)}
                            className={`flex items-center gap-2 text-sm ${showOnlyUnassigned ? 'bg-blue-600 text-white' : ''}`}
                            size="sm"
                          >
                            <span className="sm:hidden">{showOnlyUnassigned ? "All" : "Unassigned"}</span>
                            <span className="hidden sm:inline">{showOnlyUnassigned ? "Show All" : "Unassigned Only"}</span>
                          </Button>
                          {appliedFilterConditions.some(condition => condition.attribute && condition.value && 
                            ((Array.isArray(condition.value) && condition.value.length > 0) || 
                             (typeof condition.value === 'string' && condition.value !== ''))) && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={clearFilters}
                              className="text-xs text-gray-500 hover:text-gray-700"
                            >
                              Clear filters
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Filter Modal */}
                    {showFilterModal && (
                      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60] p-4">
                        <div className="bg-white rounded-lg p-4 sm:p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
                          <div className="flex justify-between items-center mb-6">
                            <h3 className="text-lg font-semibold">In this view, show records</h3>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setShowFilterModal(false)}
                              className="text-gray-500 hover:text-gray-700"
                            >
                              ✕
                            </Button>
                          </div>

                          <div className="space-y-4">
                            {filterConditions.map((condition, index) => (
                              <div key={index} className="flex flex-col sm:flex-row sm:items-center gap-3">
                                <span className="text-sm text-gray-600 sm:w-12">
                                  {index === 0 ? 'Where' : 'and'}
                                </span>
                                
                                <Select
                                  value={condition.attribute}
                                  onValueChange={(value) => updateFilterCondition(index, 'attribute', value)}
                                >
                                  <SelectTrigger className="w-full sm:w-48">
                                    <SelectValue placeholder="Select attribute" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {getAttributeOptions(index).map((option: any) => (
                                      <SelectItem key={option.value} value={option.value}>
                                        {option.label}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>

                                <span className="text-sm text-gray-600 sm:block hidden">is in</span>

                                <div className="w-full sm:w-48 relative">
                                  <Select
                                    value=""
                                    onValueChange={(value) => {
                                      const currentValues = Array.isArray(condition.value) ? condition.value : (condition.value ? [condition.value] : []);
                                      const newValues = currentValues.includes(value) 
                                        ? currentValues.filter(v => v !== value)
                                        : [...currentValues, value];
                                      updateFilterCondition(index, 'value', newValues);
                                    }}
                                    disabled={!condition.attribute}
                                  >
                                    <SelectTrigger className="w-full sm:w-48">
                                      <SelectValue placeholder={
                                        Array.isArray(condition.value) && condition.value.length > 0 
                                          ? `${condition.value.length} selected` 
                                          : "Select values..."
                                      } />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {getValueOptions(condition.attribute).map((option: any) => {
                                        const currentValues = Array.isArray(condition.value) ? condition.value : (condition.value ? [condition.value] : []);
                                        const isSelected = currentValues.includes(option.value);
                                        return (
                                          <SelectItem key={option.value} value={option.value}>
                                            <div className="flex items-center gap-2">
                                              <Checkbox checked={isSelected} />
                                              {option.label}
                                            </div>
                                          </SelectItem>
                                        );
                                      })}
                                    </SelectContent>
                                  </Select>
                                  {Array.isArray(condition.value) && condition.value.length > 0 && (
                                    <div className="mt-1 flex flex-wrap gap-1">
                                      {condition.value.map((val: string) => (
                                        <Badge key={val} variant="secondary" className="text-xs">
                                          {val}
                                          <button
                                            onClick={(e) => {
                                              e.preventDefault();
                                              const newValues = condition.value.filter((v: string) => v !== val);
                                              updateFilterCondition(index, 'value', newValues);
                                            }}
                                            className="ml-1 hover:text-red-500"
                                          >
                                            ×
                                          </button>
                                        </Badge>
                                      ))}
                                    </div>
                                  )}
                                </div>

                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => removeFilterCondition(index)}
                                  className="text-orange-500 hover:text-orange-700"
                                  disabled={filterConditions.length === 1}
                                >
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              </div>
                            ))}
                          </div>

                          <div className="flex justify-between items-center mt-4">
                            <Button
                              variant="ghost"
                              onClick={addFilterCondition}
                              className="text-green-600 hover:text-green-700 text-sm"
                            >
                              + Add condition
                            </Button>
                            <Button
                              variant="ghost"
                              onClick={() => setFilterConditions([{ attribute: '', value: [] }])}
                              className="text-gray-500 hover:text-gray-700 text-sm"
                            >
                              Clear all conditions
                            </Button>
                          </div>

                          <div className="flex justify-end gap-3 mt-6 pt-4 border-t">
                            <Button variant="outline" onClick={() => setShowFilterModal(false)}>
                              Cancel
                            </Button>
                            <Button onClick={applyFilters}>
                              Apply Filters
                            </Button>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Employee List - Responsive */}
                    <div className="border rounded-lg overflow-hidden">
                      <div className="max-h-96 overflow-y-auto">
                        {employeeData?.data?.data?.data ? (
                          <>
                            {/* Desktop Table View */}
                            <div className="hidden md:block">
                              <table className="w-full">
                                <thead className="bg-gray-50 border-b">
                                  <tr>
                                    <th className="text-left p-3 text-sm font-medium text-gray-700 w-12">
                                      <div className="flex items-center gap-2">
                                        <Checkbox
                                          checked={(() => {
                                            const paginatedEmployees = getPaginatedEmployees(employeeData.data.data.data);
                                            const validEmployees = paginatedEmployees.filter((emp: any) => emp.employee_number || emp.user_name);
                                            return validEmployees.length > 0 && validEmployees.every((emp: any) => selectedEmployees.has(emp.employee_number || emp.user_name));
                                          })()}
                                          onCheckedChange={(checked) => {
                                            const paginatedEmployees = getPaginatedEmployees(employeeData.data.data.data);
                                            if (checked) {
                                              const paginatedIds = paginatedEmployees
                                                .map((emp: any) => emp.employee_number || emp.user_name)
                                                .filter(id => id && id !== 'undefined');
                                              setSelectedEmployees(prev => new Set([...prev, ...paginatedIds]));
                                            } else {
                                              const paginatedIds = paginatedEmployees
                                                .map((emp: any) => emp.employee_number || emp.user_name)
                                                .filter(id => id && id !== 'undefined');
                                              setSelectedEmployees(prev => {
                                                const newSet = new Set(prev);
                                                paginatedIds.forEach(id => newSet.delete(id));
                                                return newSet;
                                              });
                                            }
                                          }}
                                        />
                                        <span className="text-xs text-gray-500">Select All</span>
                                      </div>
                                    </th>
                                    <th className="text-left p-3 text-sm font-medium text-gray-700">Employee ID</th>
                                    <th className="text-left p-3 text-sm font-medium text-gray-700">Employee Name</th>
                                    <th className="text-left p-3 text-sm font-medium text-gray-700">Department</th>
                                    <th className="text-left p-3 text-sm font-medium text-gray-700">Location</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {getPaginatedEmployees(employeeData.data.data.data)
                                    .sort((a: any, b: any) => {
                                      const nameA = `${a.first_name || ''} ${a.last_name || ''}`.trim().toLowerCase();
                                      const nameB = `${b.first_name || ''} ${b.last_name || ''}`.trim().toLowerCase();
                                      return nameA.localeCompare(nameB);
                                    })
                                    .map((employee: any, index: number) => (
                                      <tr 
                                        key={employee.employee_number || employee.user_name || index} 
                                        className={`hover:bg-gray-50 ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}
                                      >
                                        <td className="p-3">
                                          <Checkbox
                                            checked={selectedEmployees.has(employee.employee_number || employee.user_name)}
                                            onCheckedChange={(checked) => {
                                              const employeeId = employee.employee_number || employee.user_name;
                                              console.log('🎯 Checkbox clicked for:', employeeId, 'checked:', checked);
                                              toggleEmployeeSelection(employeeId);
                                            }}
                                          />
                                        </td>
                                        <td className="p-3 text-sm font-medium">{employee.employee_number || ''}</td>
                                        <td className="p-3">
                                          <div className="font-medium text-sm">
                                            {employee.first_name} {employee.last_name}
                                          </div>
                                          <div className="text-xs text-gray-500">{employee.designation_name}</div>
                                          <div className="text-xs text-gray-400">{employee.email}</div>
                                        </td>
                                        <td className="p-3 text-sm">{
                                          fieldMapping.department ? employee[fieldMapping.department] || '' 
                                          : employee.department_name || employee.department || ''
                                        }</td>
                                        <td className="p-3 text-sm">{
                                          fieldMapping.location ? employee[fieldMapping.location] || '' 
                                          : employee.location || ''
                                        }</td>
                                      </tr>
                                    ))}
                                </tbody>
                              </table>
                            </div>

                            {/* Mobile Card View */}
                            <div className="md:hidden">
                              {/* Mobile Select All Header */}
                              <div className="bg-gray-100 border-b p-3 flex items-center gap-3">
                                <Checkbox
                                  checked={(() => {
                                    const paginatedEmployees = getPaginatedEmployees(employeeData.data.data.data);
                                    const validEmployees = paginatedEmployees.filter((emp: any) => emp.employee_number || emp.user_name);
                                    return validEmployees.length > 0 && validEmployees.every((emp: any) => selectedEmployees.has(emp.employee_number || emp.user_name));
                                  })()}
                                  onCheckedChange={(checked) => {
                                    const paginatedEmployees = getPaginatedEmployees(employeeData.data.data.data);
                                    if (checked) {
                                      const paginatedIds = paginatedEmployees
                                        .map((emp: any) => emp.employee_number || emp.user_name)
                                        .filter(id => id && id !== 'undefined');
                                      setSelectedEmployees(prev => new Set([...prev, ...paginatedIds]));
                                    } else {
                                      const paginatedIds = paginatedEmployees
                                        .map((emp: any) => emp.employee_number || emp.user_name)
                                        .filter(id => id && id !== 'undefined');
                                      setSelectedEmployees(prev => {
                                        const newSet = new Set(prev);
                                        paginatedIds.forEach(id => newSet.delete(id));
                                        return newSet;
                                      });
                                    }
                                  }}
                                />
                                <span className="text-sm font-medium text-gray-700">Select All</span>
                              </div>
                              <div className="space-y-2 p-2">
                              {getPaginatedEmployees(employeeData.data.data.data)
                                .sort((a: any, b: any) => {
                                  const nameA = `${a.first_name || ''} ${a.last_name || ''}`.trim().toLowerCase();
                                  const nameB = `${b.first_name || ''} ${b.last_name || ''}`.trim().toLowerCase();
                                  return nameA.localeCompare(nameB);
                                })
                                .map((employee: any, index: number) => (
                                  <div 
                                    key={employee.employee_number || employee.user_name || index}
                                    className="bg-white border rounded-lg p-4 hover:bg-gray-50"
                                  >
                                    <div className="flex items-start gap-3">
                                      <Checkbox
                                        checked={selectedEmployees.has(employee.employee_number || employee.user_name)}
                                        onCheckedChange={(checked) => {
                                          const employeeId = employee.employee_number || employee.user_name;
                                          console.log('🎯 Checkbox clicked for:', employeeId, 'checked:', checked);
                                          toggleEmployeeSelection(employeeId);
                                        }}
                                        className="mt-1"
                                      />
                                      <div className="flex-1 space-y-2">
                                        <div className="flex justify-between items-start">
                                          <div>
                                            <div className="font-medium text-sm">
                                              {employee.first_name} {employee.last_name}
                                            </div>
                                            <div className="text-xs text-gray-500">{employee.designation_name}</div>
                                          </div>
                                          <div className="text-xs text-gray-400 font-mono">
                                            {employee.employee_number || ''}
                                          </div>
                                        </div>
                                        <div className="space-y-1">
                                          <div className="text-xs text-gray-400">{employee.email}</div>
                                          <div className="flex gap-4 text-xs">
                                            <span className="text-gray-600">
                                              <strong>Dept:</strong> {
                                                fieldMapping.department ? employee[fieldMapping.department] || 'N/A' 
                                                : employee.department_name || employee.department || 'N/A'
                                              }
                                            </span>
                                            <span className="text-gray-600">
                                              <strong>Location:</strong> {
                                                fieldMapping.location ? employee[fieldMapping.location] || 'N/A' 
                                                : employee.location || 'N/A'
                                              }
                                            </span>
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </>
                        ) : employeeData?.isLoading ? (
                          <div className="flex items-center justify-center py-12">
                            <div className="text-gray-500">Loading employees...</div>
                          </div>
                        ) : (
                          <div className="flex items-center justify-center py-12">
                            <div className="text-gray-500">No employees found</div>
                          </div>
                        )}
                      </div>

                      {/* Pagination Controls */}
                      {employeeData?.data?.data?.data && filterEmployees(employeeData.data.data.data).length > 0 && (
                        <div className="border-t bg-gray-50 px-4 py-3">
                          {/* Mobile Layout */}
                          <div className="flex flex-col space-y-3 sm:hidden">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2 text-sm text-gray-600">
                                <span>Show:</span>
                                <Select value={itemsPerPage.toString()} onValueChange={(value) => {
                                  setItemsPerPage(value === '-1' ? -1 : parseInt(value));
                                  setCurrentPage(1);
                                }}>
                                  <SelectTrigger className="w-20">
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="20">20</SelectItem>
                                    <SelectItem value="50">50</SelectItem>
                                    <SelectItem value="100">100</SelectItem>
                                    <SelectItem value="-1">All</SelectItem>
                                  </SelectContent>
                                </Select>
                              </div>
                              <div className="text-sm text-gray-600">
                                {(() => {
                                  const filteredEmployees = filterEmployees(employeeData.data.data.data);
                                  const selectedInFiltered = filteredEmployees.filter((emp: any) => 
                                    selectedEmployees.has(emp.employee_number || emp.user_name)
                                  ).length;
                                  return `${selectedInFiltered}/${filteredEmployees.length} selected`;
                                })()}
                              </div>
                            </div>
                            {itemsPerPage !== -1 && (
                              <div className="flex items-center justify-between">
                                <span className="text-sm text-gray-600">
                                  Page {currentPage} of {getTotalPages(employeeData.data.data.data)}
                                </span>
                                <div className="flex items-center gap-1">
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                                    disabled={currentPage === 1}
                                  >
                                    Prev
                                  </Button>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setCurrentPage(Math.min(getTotalPages(employeeData.data.data.data), currentPage + 1))}
                                    disabled={currentPage === getTotalPages(employeeData.data.data.data)}
                                  >
                                    Next
                                  </Button>
                                </div>
                              </div>
                            )}
                          </div>

                          {/* Desktop Layout */}
                          <div className="hidden sm:flex items-center justify-between">
                            <div className="flex items-center gap-2 text-sm text-gray-600">
                              <span>Show:</span>
                              <Select value={itemsPerPage.toString()} onValueChange={(value) => {
                                setItemsPerPage(value === '-1' ? -1 : parseInt(value));
                                setCurrentPage(1);
                              }}>
                                <SelectTrigger className="w-20">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="20">20</SelectItem>
                                  <SelectItem value="50">50</SelectItem>
                                  <SelectItem value="100">100</SelectItem>
                                  <SelectItem value="-1">All</SelectItem>
                                </SelectContent>
                              </Select>
                              <span>per page</span>
                            </div>

                            {itemsPerPage !== -1 && (
                              <div className="flex items-center gap-2">
                                <span className="text-sm text-gray-600">
                                  Page {currentPage} of {getTotalPages(employeeData.data.data.data)}
                                </span>
                                <div className="flex items-center gap-1">
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                                    disabled={currentPage === 1}
                                  >
                                    Previous
                                  </Button>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setCurrentPage(Math.min(getTotalPages(employeeData.data.data.data), currentPage + 1))}
                                    disabled={currentPage === getTotalPages(employeeData.data.data.data)}
                                  >
                                    Next
                                  </Button>
                                </div>
                              </div>
                            )}

                            <div className="text-sm text-gray-600">
                              {(() => {
                                const filteredEmployees = filterEmployees(employeeData.data.data.data);
                                const selectedInFiltered = filteredEmployees.filter((emp: any) => 
                                  selectedEmployees.has(emp.employee_number || emp.user_name)
                                ).length;
                                return `${selectedInFiltered} of ${filteredEmployees.length} employees selected`;
                              })()}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                    </>
                    )}
                  </CardContent>
                </Card>
              </div>
            )}
          </div>
        </div>

        {/* Footer - Simplified */}
        <div className="p-4 sm:p-6 border-t bg-gray-50 rounded-b-xl">
          <div className="flex flex-col sm:flex-row justify-between gap-4">
            <div>
              <Button 
                variant="outline" 
                onClick={saveDraft}
                disabled={createFrameworkMutation.isPending || updateFrameworkMutation.isPending}
                className="w-full sm:w-auto"
              >
                {createFrameworkMutation.isPending || updateFrameworkMutation.isPending ? 'Saving...' : 'Save Draft'}
              </Button>
            </div>
            <div>
              <Button 
                type="button"
                onClick={() => {
                  console.log('🔥 BUTTON CLICKED - Current step:', currentStep);
                  if (currentStep === 1) {
                    // Validate Step 1 before proceeding
                    if (validateStep1()) {
                      setCurrentStep(Math.min(4, currentStep + 1));
                    } else {
                      toast({
                        title: 'Validation Error',
                        description: 'Please fill all required fields: Framework Name, Dates, Business Hours, and Attendance Scheduler' + 
                          ((periodShiftData?.shiftType === 'multiple' || periodShiftData?.mode === 'multiple') ? ', and Shift selection' : ''),
                        variant: 'destructive',
                      });
                    }
                  } else if (currentStep === 2) {
                    // Validate Step 2 before proceeding
                    if (validateStep2()) {
                      setCurrentStep(Math.min(4, currentStep + 1));
                    } else {
                      toast({
                        title: 'Validation Error',
                        description: 'Please select at least one working method to proceed.',
                        variant: 'destructive',
                      });
                    }
                  } else if (currentStep === 4) {
                    handleSubmit();
                  } else {
                    setCurrentStep(Math.min(4, currentStep + 1));
                  }
                }}
                className="bg-blue-600 hover:bg-blue-700 text-white w-full sm:w-auto"
                disabled={(currentStep === 1 && !validateStep1()) || (currentStep === 2 && !validateStep2()) || createFrameworkMutation.isPending || updateFrameworkMutation.isPending}
              >
                {currentStep === 4 ? 
                  (createFrameworkMutation.isPending || updateFrameworkMutation.isPending ? "Publishing..." : "Publish Framework") : 
                  "Next"
                }
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}