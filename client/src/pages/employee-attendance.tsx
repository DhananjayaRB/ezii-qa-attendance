import { Clock, Calendar, AlertCircle, ChevronDown, Plus, Loader2, X } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { ClockInWidget } from "@/components/clock-in-widget";
import { GeofenceWidget } from "@/components/geofence-widget";
import { formatDate } from "@/lib/dateUtils";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { usePermissions } from "@/contexts/PermissionContext";
import { CanModify } from "@/components/permissions/PermissionGate";
import type { AttendanceRegister, RegularizationRequest, WorkingMethodRequest } from "../types/shared";

// API Response type
type ApiResponse<T> = {
  success: boolean;
  data: T;
  count?: number;
};

// UI types for transformed data
type AttendanceRow = {
  date: string;
  clockedIn: string;
  clockedOut: string | null;
  mode: string;
  arrival: string;
  hours: string;
  status: string;
  employeeNumber: string;
  workingHours: string | null;
  isUnprocessed?: boolean;
  allPunchTimes?: string[];
  nextProcessingTime?: string | null;
};

type ErrorItem = {
  type: "error" | "warning";
  message: string;
  action: string;
  attendanceDate: string;
  index: number;
};

// Form schemas for creating requests
const regularizationRequestSchema = z.object({
  requestDate: z.string().min(1, "Date is required"),
  requestType: z.string().min(1, "Request type is required"),
  clockInTime: z.string().optional(),
  clockOutTime: z.string().optional(),
  newClockInTime: z.string().min(1, "New clock in time is required"),
  newClockOutTime: z.string().min(1, "New clock out time is required"),
  comments: z.string().min(1, "Comments are required"),
});

const workingMethodRequestSchema = z.object({
  requestName: z.string().min(1, "Name is required"),
  requestType: z.string().min(1, "Request type is required"),
  startDate: z.string().min(1, "Start date is required"),
  endDate: z.string().min(1, "End date is required"),
  reason: z.string().min(1, "Reason is required"),
});

type RegularizationFormData = z.infer<typeof regularizationRequestSchema>;
type WorkingMethodFormData = z.infer<typeof workingMethodRequestSchema>;

export default function EmployeeAttendance() {
  const queryClient = useQueryClient();
  
  // Permission checking
  const { hasPermission } = usePermissions();
  
  // Ensure employee_number is fetched and stored in localStorage
  useEffect(() => {
    const ensureEmployeeNumber = async () => {
      const employeeNumber = localStorage.getItem('employee_number');
      const orgAuth = localStorage.getItem('orgAuth');
      
      if (!employeeNumber && orgAuth) {
        try {
          const parsedAuth = JSON.parse(orgAuth);
          if (parsedAuth?.token && parsedAuth?.userId) {
            console.log('🔍 Fetching employee_number for userId:', parsedAuth.userId);
            
            // Call worker-master-leave API to get employee_number
            const response = await fetch('https://qa-api.resolveindia.com/reports/worker-master-leave', {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${parsedAuth.token}`,
                'Content-Type': 'application/json'
              },
              body: JSON.stringify({
                userBlocks: [],
                userWise: 0,
                workerType: 0,
                attribute: 0,
                subAttributeId: 0
              })
            });
            
            if (response.ok) {
              const data = await response.json();
              const employees = data?.data?.data || [];
              const matchingEmployee = employees.find((emp: any) => emp.user_id === parsedAuth.userId);
              
              if (matchingEmployee?.employee_number) {
                console.log('✅ Found employee_number:', matchingEmployee.employee_number);
                localStorage.setItem('employee_number', matchingEmployee.employee_number);
                // Invalidate queries to refetch with employee_number
                queryClient.invalidateQueries({ queryKey: ['/api/attendance/my-logs'] });
              }
            }
          }
        } catch (error) {
          console.error('❌ Failed to fetch employee_number:', error);
        }
      }
    };
    
    ensureEmployeeNumber();
  }, [queryClient]);
  
  // Get current time and date
  const currentTime = new Date().toLocaleTimeString('en-US', { 
    hour: '2-digit', 
    minute: '2-digit',
    hour12: true 
  });
  const currentDate = formatDate(new Date());

  // Get employee_number from localStorage for dependency
  const employeeNumber = localStorage.getItem('employee_number');
  
  // Debug logging
  useEffect(() => {
    console.log('🔍 Employee Attendance - employee_number in localStorage:', employeeNumber);
    const orgAuth = localStorage.getItem('orgAuth');
    if (orgAuth) {
      const parsedAuth = JSON.parse(orgAuth);
      console.log('🔍 Employee Attendance - orgAuth userId:', parsedAuth?.userId);
    }
  }, [employeeNumber]);
  
  // Fetch attendance logs data
  const { data: myLogsResponse, isLoading: isLogsLoading, error: logsError } = useQuery<ApiResponse<AttendanceRegister[]>>({
    queryKey: ['/api/attendance/my-logs', employeeNumber],
    queryFn: async () => {
      if (!employeeNumber) {
        throw new Error('Employee number not found in localStorage');
      }
      
      // Get authentication data from localStorage
      const orgAuth = localStorage.getItem('orgAuth');
      const token = orgAuth ? JSON.parse(orgAuth).token : null;
      
      if (!token) {
        throw new Error('Authentication token not found');
      }
      
      const response = await fetch(`/api/attendance/my-logs?employee_number=${employeeNumber}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (!response.ok) {
        throw new Error('Failed to fetch attendance logs');
      }
      
      return response.json();
    },
    enabled: !!employeeNumber, // Only run query when employee_number is available
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Fetch regularization requests data
  const { data: regularizationResponse, isLoading: isRegularizationLoading, error: regularizationError } = useQuery<ApiResponse<RegularizationRequest[]>>({
    queryKey: ['/api/attendance/regularization-requests'],
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Fetch working method requests data
  const { data: workingMethodResponse, isLoading: isWorkingMethodLoading, error: workingMethodError } = useQuery<ApiResponse<WorkingMethodRequest[]>>({
    queryKey: ['/api/attendance/working-method-requests'],
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Check if user has manual entry access
  const { data: accessData, isLoading: isAccessLoading, error: accessError } = useQuery<{
    hasAccess: boolean;
    allowedMethods: ('web' | 'qr' | 'face')[];
    frameworkCount: number;
    manualModesCount: number;
  }>({
    queryKey: ['/api/attendance/check-manual-entry-access'],
    queryFn: async () => {
      // Get employee_number from localStorage for framework assignment checking
      const employeeNumber = localStorage.getItem('employee_number');
      
      // Get authentication data from localStorage
      const orgAuth = localStorage.getItem('orgAuth');
      
      const response = await fetch('/api/attendance/check-manual-entry-access', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${JSON.parse(orgAuth || '{}').token || ''}`
        },
        body: JSON.stringify({
          employee_number: employeeNumber
        })
      });
      
      if (!response.ok) {
        throw new Error('Failed to check manual entry access');
      }
      
      return response.json();
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
    retry: 2
  });

  // Check if user has geofence access
  const { data: geofenceAccessData, isLoading: isGeofenceAccessLoading, error: geofenceAccessError } = useQuery<{
    hasAccess: boolean;
    assignedGeofences: Array<{
      id: number;
      name: string;
      latitude: number;
      longitude: number;
      radius?: number;
      geofenceType: 'circle' | 'polygon';
      isActive: boolean;
    }>;
    frameworkCount: number;
  }>({
    queryKey: ['/api/geofence/check-access'],
    queryFn: async () => {
      // Get employee_number from localStorage for framework assignment checking
      const employeeNumber = localStorage.getItem('employee_number');
      
      // Get authentication data from localStorage
      const orgAuth = localStorage.getItem('orgAuth');
      
      const response = await fetch('/api/geofence/check-access', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${JSON.parse(orgAuth || '{}').token || ''}`
        },
        body: JSON.stringify({
          employee_number: employeeNumber
        })
      });
      
      if (!response.ok) {
        throw new Error('Failed to check geofence access');
      }
      
      return response.json();
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
    retry: 2
  });

  // Extract data from API responses with proper typing
  const attendanceData: AttendanceRegister[] = myLogsResponse?.data || [];
  const regularizationRequests: RegularizationRequest[] = regularizationResponse?.data || [];
  const workingMethodRequests: WorkingMethodRequest[] = workingMethodResponse?.data || [];
  
  // Check if employee_number is missing
  const isEmployeeNumberMissing = !employeeNumber && !isLogsLoading;

  // Modal state management
  const [isRegularizationModalOpen, setIsRegularizationModalOpen] = useState(false);
  const [isWorkingMethodModalOpen, setIsWorkingMethodModalOpen] = useState(false);
  const [expandedRows, setExpandedRows] = useState<Set<number>>(new Set());
  const { toast } = useToast();

  // Fetch user shift data
  const { data: shiftData, isLoading: isShiftLoading } = useQuery<{
    startTime: string;
    endTime: string;
    name: string;
  }>({ 
    queryKey: ['/api/employee-shifts'],
    queryFn: async () => {
      const employeeNumber = localStorage.getItem('employee_number');
      const orgAuth = localStorage.getItem('orgAuth');
      
      const response = await fetch(`/api/employee-shifts?employee_number=${employeeNumber}`, {
        headers: {
          'Authorization': `Bearer ${JSON.parse(orgAuth || '{}').token || ''}`
        }
      });
      
      if (!response.ok) {
        throw new Error('Failed to fetch employee shifts');
      }
      
      return response.json();
    },
    staleTime: 30 * 60 * 1000, // 30 minutes
  });

  // Form instances
  const regularizationForm = useForm<RegularizationFormData>({
    resolver: zodResolver(regularizationRequestSchema),
    defaultValues: {
      requestDate: new Date().toISOString().split('T')[0],
      requestType: "",
      clockInTime: "",
      clockOutTime: "",
      newClockInTime: "",
      newClockOutTime: "",
      comments: "",
    },
  });

  const workingMethodForm = useForm<WorkingMethodFormData>({
    resolver: zodResolver(workingMethodRequestSchema),
    defaultValues: {
      requestName: "",
      requestType: "",
      startDate: new Date().toISOString().split('T')[0],
      endDate: new Date().toISOString().split('T')[0],
      reason: "",
    },
  });

  // Mutations for creating requests
  const createRegularizationMutation = useMutation({
    mutationFn: async (data: RegularizationFormData) => {
      const { apiRequest } = await import("@/lib/queryClient");
      const response = await apiRequest("POST", "/api/attendance/regularization-requests", data);
      if (!response.ok) {
        throw new Error(`Failed to create regularization request: ${response.statusText}`);
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/attendance/regularization-requests'] });
      setIsRegularizationModalOpen(false);
      regularizationForm.reset();
      toast({
        title: "Request Created",
        description: "Your regularization request has been submitted successfully.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Failed to create request: ${error.message}`,
        variant: "destructive",
      });
    },
  });

  const createWorkingMethodMutation = useMutation({
    mutationFn: async (data: WorkingMethodFormData) => {
      const { apiRequest } = await import("@/lib/queryClient");
      const response = await apiRequest("POST", "/api/attendance/working-method-requests", data);
      if (!response.ok) {
        throw new Error(`Failed to create working method request: ${response.statusText}`);
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/attendance/working-method-requests'] });
      setIsWorkingMethodModalOpen(false);
      workingMethodForm.reset();
      toast({
        title: "Request Created",
        description: "Your working method request has been submitted successfully.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Failed to create request: ${error.message}`,
        variant: "destructive",
      });
    },
  });

  // Form submit handlers
  const onRegularizationSubmit = (data: RegularizationFormData) => {
    createRegularizationMutation.mutate(data);
  };

  const onWorkingMethodSubmit = (data: WorkingMethodFormData) => {
    createWorkingMethodMutation.mutate(data);
  };

  // Toggle expanded row
  const toggleExpandedRow = (index: number) => {
    const newExpandedRows = new Set(expandedRows);
    if (newExpandedRows.has(index)) {
      newExpandedRows.delete(index);
    } else {
      newExpandedRows.add(index);
    }
    setExpandedRows(newExpandedRows);
  };

  // Transform attendance data for display - server already formats the data
  const transformedAttendanceData: AttendanceRow[] = attendanceData.map((record: any): AttendanceRow => ({
    date: record.date || "Invalid Date",
    clockedIn: record.clockedIn || "Not Recorded",
    clockedOut: record.clockedOut || null,
    mode: record.attendanceMode || "System",
    arrival: record.arrival?.status || "On Time",
    hours: record.effectiveHours || "0:00 Hrs",
    status: record.log?.status || "complete",
    employeeNumber: record.rawData?.employeeNumber || "Unknown",
    workingHours: record.effectiveHours,
    isUnprocessed: record.isUnprocessed || false,
    allPunchTimes: record.allPunchTimes || [],
    nextProcessingTime: record.nextProcessingTime || null
  }));

  // Identify errors/missing data
  const errors: ErrorItem[] = attendanceData
    .filter((record: any) => record.log?.status === "error" || record.log?.status === "warning")
    .map((record: any, index: number): ErrorItem => ({
      type: record.log?.status === "error" ? "error" : "warning" as const,
      message: record.log?.message || "Unknown issue",
      action: "Request Regularization",
      attendanceDate: record.date,
      index
    }));

  return (
    <div className="flex-1 space-y-6 p-6 bg-gray-50">
      {/* Attendance Widgets - Show Manual Clock-In and/or Geofence widgets based on access */}
      <div className="space-y-6">
        {/* Manual Clock-In Widget */}
        {isAccessLoading ? (
          <Card className="p-6">
            <div className="flex items-center space-x-4">
              <Skeleton className="h-12 w-12 rounded-lg" />
              <div className="space-y-2">
                <Skeleton className="h-4 w-[200px]" />
                <Skeleton className="h-4 w-[150px]" />
              </div>
              <div className="ml-auto">
                <Skeleton className="h-10 w-[120px]" />
              </div>
            </div>
          </Card>
        ) : accessError ? (
          <Card className="p-6 border-orange-200 bg-orange-50">
            <div className="flex items-center space-x-2 text-orange-700">
              <Calendar className="h-5 w-5" />
              <span>Unable to check attendance permissions. Please try again later.</span>
            </div>
          </Card>
        ) : accessData?.hasAccess ? (
          <ClockInWidget 
            allowedMethods={accessData.allowedMethods || ['web']} 
            shiftData={shiftData}
            isShiftLoading={isShiftLoading}
          />
        ) : null}

        {/* Geofence Widget */}
        {isGeofenceAccessLoading ? (
          <Card className="p-6">
            <div className="flex items-center space-x-4">
              <Skeleton className="h-12 w-12 rounded-lg" />
              <div className="space-y-2">
                <Skeleton className="h-4 w-[200px]" />
                <Skeleton className="h-4 w-[150px]" />
              </div>
              <div className="ml-auto">
                <Skeleton className="h-10 w-[120px]" />
              </div>
            </div>
          </Card>
        ) : geofenceAccessError ? (
          <Card className="p-6 border-orange-200 bg-orange-50">
            <div className="flex items-center space-x-2 text-orange-700">
              <Calendar className="h-5 w-5" />
              <span>Unable to check geofence permissions. Please try again later.</span>
            </div>
          </Card>
        ) : geofenceAccessData?.hasAccess ? (
          <GeofenceWidget 
            employeeNumber={localStorage.getItem('employee_number') || undefined}
          />
        ) : null}

        {/* Show message if no widgets are available */}
        {!isAccessLoading && !isGeofenceAccessLoading && 
         !accessData?.hasAccess && !geofenceAccessData?.hasAccess && (
          <Card className="p-6 border-gray-200 bg-gray-50">
            <div className="flex items-center space-x-2 text-gray-600">
              <Calendar className="h-5 w-5" />
              <span>No attendance widgets available. Contact your administrator if you need attendance recording access.</span>
            </div>
          </Card>
        )}
      </div>

      {/* Tabs Section */}
      <Card>
        <CardContent className="p-0">
          <Tabs defaultValue="my-log" className="w-full">
            <TabsList className="grid w-full grid-cols-3 bg-gray-100 rounded-none">
              <TabsTrigger value="my-log" className="data-[state=active]:bg-blue-500 data-[state=active]:text-white" data-testid="tab-my-logs">
                My Log ({isLogsLoading ? "..." : attendanceData.length.toString().padStart(2, '0')})
              </TabsTrigger>
              <TabsTrigger value="regularization" className="data-[state=active]:bg-blue-500 data-[state=active]:text-white" data-testid="tab-regularization">
                Regularization Requests ({isRegularizationLoading ? "..." : regularizationRequests.length.toString().padStart(2, '0')})
              </TabsTrigger>
              <TabsTrigger value="working-method" className="data-[state=active]:bg-blue-500 data-[state=active]:text-white" data-testid="tab-working-method">
                Working Method Requests ({isWorkingMethodLoading ? "..." : workingMethodRequests.length.toString().padStart(2, '0')})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="my-log" className="p-6">
              {/* Error Display for Missing Employee Number */}
              {isEmployeeNumberMissing && (
                <div className="mb-6 p-4 border border-yellow-200 bg-yellow-50 rounded-lg">
                  <div className="flex items-center space-x-2">
                    <AlertCircle className="h-5 w-5 text-yellow-500" />
                    <span className="text-yellow-700 font-medium">Employee number not found</span>
                  </div>
                  <p className="text-yellow-600 text-sm mt-1">
                    The system is fetching your employee number. Please wait a moment and refresh the page if this persists.
                  </p>
                </div>
              )}
              
              {/* Error Display for API Issues */}
              {logsError && (
                <div className="mb-6 p-4 border border-red-200 bg-red-50 rounded-lg">
                  <div className="flex items-center space-x-2">
                    <AlertCircle className="h-5 w-5 text-red-500" />
                    <span className="text-red-700 font-medium">Failed to load attendance data</span>
                  </div>
                  <p className="text-red-600 text-sm mt-1">
                    {logsError.message || 'Please try refreshing the page'}
                  </p>
                </div>
              )}

              {/* Loading State */}
              {isLogsLoading && (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
                  <span className="ml-2 text-gray-600">Loading attendance data...</span>
                </div>
              )}

              {/* Content - Only show when not loading and no error */}
              {!isLogsLoading && !logsError && (
                <>

                  {/* Empty State */}
                  {attendanceData.length === 0 && (
                    <div className="text-center py-12">
                      <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                      <h3 className="text-lg font-medium text-gray-600 mb-2">No Attendance Records</h3>
                      <p className="text-gray-500">You don't have any attendance records yet.</p>
                    </div>
                  )}

                  {/* Attendance Table */}
                  {attendanceData.length > 0 && (
                    <>
                      <div className="border rounded-lg overflow-hidden">
                        <Table>
                          <TableHeader className="bg-gray-50">
                            <TableRow>
                              <TableHead className="font-semibold">Date</TableHead>
                              <TableHead className="font-semibold">Clocked In</TableHead>
                              <TableHead className="font-semibold">Clocked Out</TableHead>
                              <TableHead className="font-semibold">Attendance Mode</TableHead>
                              <TableHead className="font-semibold">Arrival</TableHead>
                              <TableHead className="font-semibold">Effective Hours</TableHead>
                              <TableHead className="font-semibold">Log</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {transformedAttendanceData.map((record: AttendanceRow, index: number) => (
                              <>
                                <TableRow key={index} className="hover:bg-gray-50" data-testid={`attendance-row-${index}`}>
                                <TableCell className="font-medium">
                                  <div className="flex items-center space-x-2">
                                    <span>{record.date}</span>
                                    {record.isUnprocessed && (
                                      <Badge variant="secondary" className="bg-yellow-100 text-yellow-800 text-xs">
                                        Unprocessed
                                      </Badge>
                                    )}
                                  </div>
                                </TableCell>
                                <TableCell>
                                  <div className="flex items-center space-x-2">
                                    <span>{record.clockedIn}</span>
                                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                                  </div>
                                </TableCell>
                                <TableCell>
                                  {record.clockedOut === null ? (
                                    <div className="flex items-center space-x-2">
                                      <span className="text-gray-500 font-medium">Not Available</span>
                                      <div className="w-2 h-2 bg-gray-400 rounded-full"></div>
                                    </div>
                                  ) : record.clockedOut === "Missing" ? (
                                    <div className="flex items-center space-x-2">
                                      <span className="text-red-600 font-medium">Missing</span>
                                      <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                                    </div>
                                  ) : (
                                    <div className="flex items-center space-x-2">
                                      <span>{record.clockedOut}</span>
                                      <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                                    </div>
                                  )}
                                </TableCell>
                                <TableCell>{record.mode}</TableCell>
                                <TableCell>
                                  {record.arrival === "On Time" ? (
                                    <span className="text-green-600">{record.arrival}</span>
                                  ) : (
                                    <div className="flex items-center space-x-1">
                                      <AlertCircle className="h-4 w-4 text-red-500" />
                                      <span className="text-red-600">{record.arrival}</span>
                                    </div>
                                  )}
                                </TableCell>
                                <TableCell className="font-medium">{record.hours}</TableCell>
                                <TableCell>
                                  <Button 
                                    variant="ghost" 
                                    size="sm" 
                                    className="text-blue-600 p-1" 
                                    data-testid={`button-log-details-${index}`}
                                    onClick={() => toggleExpandedRow(index)}
                                  >
                                    <div className="flex items-center space-x-1">
                                      <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                                      <ChevronDown className={`h-4 w-4 transition-transform ${expandedRows.has(index) ? 'rotate-180' : ''}`} />
                                    </div>
                                  </Button>
                                </TableCell>
                              </TableRow>
                                {/* Expanded row content */}
                                {expandedRows.has(index) && (
                                  <TableRow className="bg-gradient-to-r from-gray-50 to-blue-50">
                                    <TableCell colSpan={7} className="p-6">
                                      <div className="space-y-4">
                                        <div className="flex items-center space-x-2">
                                          <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                                          <h4 className="font-semibold text-gray-800">All Punch Times for {record.date}</h4>
                                        </div>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <div className="bg-white rounded-lg p-4 shadow-sm border">
                                          <h5 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                                            <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                                            Punch Times
                                          </h5>
                                          <div className="space-y-2">
                                            {record.allPunchTimes && record.allPunchTimes.length > 0 ? (
                                              record.allPunchTimes.map((punchTime: string, punchIndex: number) => {
                                                const isClockIn = punchIndex === 0;
                                                const isClockOut = punchIndex === record.allPunchTimes!.length - 1;
                                                const isBreakIn = punchIndex % 2 === 0 && punchIndex > 0;
                                                const isBreakOut = punchIndex % 2 === 1 && punchIndex < record.allPunchTimes!.length - 1;
                                                
                                                let label = '';
                                                let bgColor = '';
                                                if (isClockIn) { label = 'Clock In'; bgColor = 'bg-green-100 text-green-800'; }
                                                else if (isClockOut) { label = 'Clock Out'; bgColor = 'bg-red-100 text-red-800'; }
                                                else if (isBreakIn) { label = 'Break In'; bgColor = 'bg-yellow-100 text-yellow-800'; }
                                                else if (isBreakOut) { label = 'Break Out'; bgColor = 'bg-orange-100 text-orange-800'; }
                                                
                                                return (
                                                  <div key={punchIndex} className="flex items-center justify-between p-2 bg-gray-50 rounded-lg">
                                                    <div className="flex items-center space-x-3">
                                                      <div className={`w-3 h-3 rounded-full ${isClockIn ? 'bg-green-500' : isClockOut ? 'bg-red-500' : isBreakIn ? 'bg-yellow-500' : 'bg-orange-500'}`}></div>
                                                      <span className="font-medium text-gray-800">
                                                        {new Date(punchTime).toLocaleTimeString('en-US', { 
                                                          hour: '2-digit', 
                                                          minute: '2-digit', 
                                                          hour12: true 
                                                        })}
                                                      </span>
                                                    </div>
                                                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${bgColor}`}>
                                                      {label}
                                                    </span>
                                                  </div>
                                                );
                                              })
                                            ) : (
                                              <div className="text-center py-4 text-gray-500 text-sm">
                                                No punch times recorded
                                              </div>
                                            )}
                                          </div>
                                        </div>
                                        <div className="bg-white rounded-lg p-4 shadow-sm border">
                                          <h5 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                                            <div className="w-2 h-2 bg-blue-500 rounded-full mr-2"></div>
                                            Recording Details
                                          </h5>
                                          <div className="space-y-3">
                                            <div className="flex justify-between items-center">
                                              <span className="text-sm text-gray-600">Mode:</span>
                                              <span className="text-sm font-medium text-gray-800">{record.mode}</span>
                                            </div>
                                            <div className="flex justify-between items-center">
                                              <span className="text-sm text-gray-600">Status:</span>
                                              <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                                                record.status === 'success' ? 'bg-green-100 text-green-800' :
                                                record.status === 'warning' ? 'bg-yellow-100 text-yellow-800' :
                                                'bg-red-100 text-red-800'
                                              }`}>
                                                {record.status === 'success' ? 'Complete' :
                                                 record.status === 'warning' ? 'Incomplete' :
                                                 'Error'}
                                              </span>
                                            </div>
                                            {record.isUnprocessed && (
                                              <div className="mt-4 p-3 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-lg">
                                                <div className="flex items-center space-x-2">
                                                  <div className="p-1 bg-blue-100 rounded-full">
                                                    <span className="text-blue-600 text-sm">⏳</span>
                                                  </div>
                                                  <div>
                                                    <p className="text-blue-800 font-medium text-sm">Processing Pending</p>
                                                    <p className="text-blue-600 text-xs">
                                                      {record.nextProcessingTime 
                                                        ? `This data will be processed on ${record.nextProcessingTime}`
                                                        : 'This data will be processed at the end of the day'
                                                      }
                                                    </p>
                                                  </div>
                                                </div>
                                              </div>
                                            )}
                                          </div>
                                        </div>
                                      </div>
                                      
                                      {/* Show errors/warnings for this specific record */}
                                      {(record.status === 'error' || record.status === 'warning') && !record.isUnprocessed && (
                                        <div className="mt-4 p-4 bg-gradient-to-r from-red-50 to-orange-50 border border-red-200 rounded-xl shadow-sm">
                                          <div className="flex items-start space-x-3">
                                            <div className={`p-2 rounded-full ${record.status === 'error' ? 'bg-red-100' : 'bg-yellow-100'}`}>
                                              <AlertCircle className={`h-5 w-5 ${record.status === 'error' ? 'text-red-600' : 'text-yellow-600'}`} />
                                            </div>
                                            <div className="flex-1">
                                              <h4 className={`font-medium ${record.status === 'error' ? 'text-red-800' : 'text-yellow-800'}`}>
                                                {record.status === 'error' ? 'Missing Clock Out' : 'Incomplete Attendance'}
                                              </h4>
                                              <p className="text-sm text-gray-600 mt-1">
                                                {record.status === 'error' ? 'You forgot to clock out for this day.' : 'Your attendance record is incomplete.'}
                                              </p>
                                              <div className="mt-3">
                                                <Button 
                                                  variant="outline" 
                                                  size="sm" 
                                                  className="bg-white hover:bg-gray-50 text-blue-600 border-blue-300 hover:border-blue-400 rounded-lg px-4 py-2 shadow-sm transition-all duration-200"
                                                >
                                                  Request Regularization
                                                </Button>
                                              </div>
                                            </div>
                                          </div>
                                        </div>
                                      )}
                                    </div>
                                  </TableCell>
                                </TableRow>
                              )}
                              </>
                            ))}
                          </TableBody>
                        </Table>
                      </div>

                      {/* Pagination */}
                      <div className="flex items-center justify-between mt-6">
                        <div className="text-sm text-gray-600">
                          Show Per page: {attendanceData.length}
                        </div>
                        <div className="flex items-center space-x-2">
                          <Button variant="outline" size="sm" className="bg-blue-500 text-white" data-testid="button-pagination-1">1</Button>
                          <Button variant="outline" size="sm" data-testid="button-pagination-2">2</Button>
                          <Button variant="outline" size="sm" data-testid="button-pagination-3">3</Button>
                          <Button variant="outline" size="sm" data-testid="button-pagination-4">4</Button>
                          <span className="text-gray-500">...</span>
                        </div>
                      </div>
                    </>
                  )}
                </>
              )}
            </TabsContent>

            <TabsContent value="regularization" className="p-6">
              <div className="space-y-6">
                {/* Create New Request Button */}
                <div className="flex justify-between items-center">
                  <h3 className="text-lg font-semibold">Regularization Requests</h3>
                  <CanModify menuKey="attendance_regularization_requests">
                    <Button 
                      className="bg-blue-600 hover:bg-blue-700" 
                      data-testid="button-create-regularization"
                      onClick={() => setIsRegularizationModalOpen(true)}
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Create Request
                    </Button>
                  </CanModify>
                </div>

                {/* Error Display for API Issues */}
                {regularizationError && (
                  <div className="mb-6 p-4 border border-red-200 bg-red-50 rounded-lg">
                    <div className="flex items-center space-x-2">
                      <AlertCircle className="h-5 w-5 text-red-500" />
                      <span className="text-red-700 font-medium">Failed to load regularization requests</span>
                    </div>
                    <p className="text-red-600 text-sm mt-1">Please try refreshing the page</p>
                  </div>
                )}

                {/* Loading State */}
                {isRegularizationLoading && (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
                    <span className="ml-2 text-gray-600">Loading requests...</span>
                  </div>
                )}

                {/* Content - Only show when not loading and no error */}
                {!isRegularizationLoading && !regularizationError && (
                  <>
                    {/* Requests List */}
                    {regularizationRequests.length > 0 && (
                      <div className="space-y-4">
                        {regularizationRequests.map((request: RegularizationRequest, index: number) => (
                          <Card key={request.id || index} data-testid={`regularization-request-${index}`}>
                            <CardContent className="p-4">
                              <div className="flex items-start justify-between">
                                <div className="space-y-2">
                                  <div className="flex items-center space-x-2">
                                    <span className="font-medium">
                                      {new Date(request.requestDate).toLocaleDateString()}
                                    </span>
                                    <Badge variant={(request.status ?? 'Pending').toLowerCase() === 'approved' ? 'default' : (request.status ?? 'Pending').toLowerCase() === 'pending' ? 'secondary' : 'destructive'}>
                                      {request.status ?? 'Pending'}
                                    </Badge>
                                  </div>
                                  <p className="text-sm text-gray-600">{request.comments || 'No comments provided'}</p>
                                  <div className="text-xs text-gray-500">
                                    {request.requestType} • Created {request.createdAt ? new Date(request.createdAt).toLocaleDateString() : 'Unknown'}
                                  </div>
                                </div>
                                <div className="text-right text-sm text-gray-500">
                                  {request.comments && (
                                    <div className="mt-2 p-2 bg-gray-50 rounded text-xs">
                                      <strong>Comments:</strong> {request.comments}
                                    </div>
                                  )}
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    )}

                    {/* Empty State */}
                    {regularizationRequests.length === 0 && (
                      <div className="text-center py-12">
                        <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                        <h3 className="text-lg font-medium text-gray-600 mb-2">No Regularization Requests</h3>
                        <p className="text-gray-500">You don't have any regularization requests yet.</p>
                        <CanModify menuKey="attendance_regularization_requests">
                          <Button 
                            className="mt-4 bg-blue-600 hover:bg-blue-700" 
                            data-testid="button-create-first-regularization"
                            onClick={() => setIsRegularizationModalOpen(true)}
                          >
                            <Plus className="h-4 w-4 mr-2" />
                            Create Your First Request
                          </Button>
                        </CanModify>
                      </div>
                    )}
                  </>
                )}
              </div>
            </TabsContent>

            <TabsContent value="working-method" className="p-6">
              <div className="space-y-6">
                {/* Create New Request Button */}
                <div className="flex justify-between items-center">
                  <h3 className="text-lg font-semibold">Working Method Requests</h3>
                  <CanModify menuKey="attendance_working_method_requests">
                    <Button 
                      className="bg-blue-600 hover:bg-blue-700" 
                      data-testid="button-create-working-method"
                      onClick={() => setIsWorkingMethodModalOpen(true)}
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Create Request
                    </Button>
                  </CanModify>
                </div>

                {/* Error Display for API Issues */}
                {workingMethodError && (
                  <div className="mb-6 p-4 border border-red-200 bg-red-50 rounded-lg">
                    <div className="flex items-center space-x-2">
                      <AlertCircle className="h-5 w-5 text-red-500" />
                      <span className="text-red-700 font-medium">Failed to load working method requests</span>
                    </div>
                    <p className="text-red-600 text-sm mt-1">Please try refreshing the page</p>
                  </div>
                )}

                {/* Loading State */}
                {isWorkingMethodLoading && (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
                    <span className="ml-2 text-gray-600">Loading requests...</span>
                  </div>
                )}

                {/* Content - Only show when not loading and no error */}
                {!isWorkingMethodLoading && !workingMethodError && (
                  <>
                    {/* Requests List */}
                    {workingMethodRequests.length > 0 && (
                      <div className="space-y-4">
                        {workingMethodRequests.map((request: WorkingMethodRequest, index: number) => (
                          <Card key={request.id || index} data-testid={`working-method-request-${index}`}>
                            <CardContent className="p-4">
                              <div className="flex items-start justify-between">
                                <div className="space-y-2">
                                  <div className="flex items-center space-x-2">
                                    <span className="font-medium">
                                      {new Date(request.startDate).toLocaleDateString()} - {new Date(request.endDate).toLocaleDateString()}
                                    </span>
                                    <Badge variant={(request.status ?? 'Pending').toLowerCase() === 'approved' ? 'default' : (request.status ?? 'Pending').toLowerCase() === 'pending' ? 'secondary' : 'destructive'}>
                                      {request.status ?? 'Pending'}
                                    </Badge>
                                  </div>
                                  <p className="text-sm text-gray-600">{request.reason || 'No reason provided'}</p>
                                  <div className="text-xs text-gray-500">
                                    {request.requestName || request.requestType} • Created {request.createdAt ? new Date(request.createdAt).toLocaleDateString() : 'Unknown'}
                                  </div>
                                </div>
                                <div className="text-right text-sm text-gray-500">
                                  {request.reason && (
                                    <div className="mt-2 p-2 bg-gray-50 rounded text-xs">
                                      <strong>Reason:</strong> {request.reason}
                                    </div>
                                  )}
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    )}

                    {/* Empty State */}
                    {workingMethodRequests.length === 0 && (
                      <div className="text-center py-12">
                        <Clock className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                        <h3 className="text-lg font-medium text-gray-600 mb-2">No Working Method Requests</h3>
                        <p className="text-gray-500">You don't have any working method requests yet.</p>
                        <CanModify menuKey="attendance_working_method_requests">
                          <Button 
                            className="mt-4 bg-blue-600 hover:bg-blue-700" 
                            data-testid="button-create-first-working-method"
                            onClick={() => setIsWorkingMethodModalOpen(true)}
                          >
                            <Plus className="h-4 w-4 mr-2" />
                            Create Your First Request
                          </Button>
                        </CanModify>
                      </div>
                    )}
                  </>
                )}
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Regularization Request Modal */}
      <Dialog open={isRegularizationModalOpen} onOpenChange={setIsRegularizationModalOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl font-semibold text-blue-600">
              Request Attendance Regularization
            </DialogTitle>
          </DialogHeader>

          <Form {...regularizationForm}>
            <form onSubmit={regularizationForm.handleSubmit(onRegularizationSubmit)} className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={regularizationForm.control}
                  name="requestDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Date</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} data-testid="input-regularization-date" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={regularizationForm.control}
                  name="requestType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Request Type</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-regularization-type">
                            <SelectValue placeholder="Select reason" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="late-in">Late In</SelectItem>
                          <SelectItem value="early-out">Early Out</SelectItem>
                          <SelectItem value="missed-punch">Missed Punch</SelectItem>
                          <SelectItem value="wrong-punch">Wrong Punch</SelectItem>
                          <SelectItem value="other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div>
                <h3 className="text-sm font-medium text-gray-700 mb-3">Recorded</h3>
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={regularizationForm.control}
                    name="clockInTime"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Clock In Time</FormLabel>
                        <FormControl>
                          <Input type="time" {...field} data-testid="input-recorded-clock-in" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={regularizationForm.control}
                    name="clockOutTime"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Clock Out Time</FormLabel>
                        <FormControl>
                          <Input type="time" {...field} data-testid="input-recorded-clock-out" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>

              <div>
                <h3 className="text-sm font-medium text-gray-700 mb-3">Request for change</h3>
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={regularizationForm.control}
                    name="newClockInTime"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>New Clock In Time</FormLabel>
                        <FormControl>
                          <Input type="time" {...field} data-testid="input-new-clock-in" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={regularizationForm.control}
                    name="newClockOutTime"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>New Clock Out Time</FormLabel>
                        <FormControl>
                          <Input type="time" {...field} data-testid="input-new-clock-out" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>

              <FormField
                control={regularizationForm.control}
                name="comments"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Comment</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Please provide reason for regularization..."
                        className="min-h-[100px]"
                        {...field}
                        data-testid="textarea-regularization-comments"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex justify-end space-x-3">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setIsRegularizationModalOpen(false)}
                  data-testid="button-regularization-clear"
                >
                  Clear
                </Button>
                <Button 
                  type="submit" 
                  className="bg-blue-600 hover:bg-blue-700"
                  disabled={createRegularizationMutation.isPending}
                  data-testid="button-regularization-submit"
                >
                  {createRegularizationMutation.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Submitting...
                    </>
                  ) : (
                    'Send Request'
                  )}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Working Method Request Modal */}
      <Dialog open={isWorkingMethodModalOpen} onOpenChange={setIsWorkingMethodModalOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl font-semibold text-blue-600">
              Request
            </DialogTitle>
          </DialogHeader>

          <Form {...workingMethodForm}>
            <form onSubmit={workingMethodForm.handleSubmit(onWorkingMethodSubmit)} className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={workingMethodForm.control}
                  name="requestName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Name</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="Enter request name"
                          {...field}
                          data-testid="input-working-method-name"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={workingMethodForm.control}
                  name="requestType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Request Type</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-working-method-type">
                            <SelectValue placeholder="Select type" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="Work From Home">Work From Home</SelectItem>
                          <SelectItem value="Remote Work">Remote Work</SelectItem>
                          <SelectItem value="Field Work">Field Work</SelectItem>
                          <SelectItem value="Project Site">Project Site</SelectItem>
                          <SelectItem value="Client Location">Client Location</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={workingMethodForm.control}
                  name="startDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Start Date</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} data-testid="input-working-method-start-date" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={workingMethodForm.control}
                  name="endDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>End Date</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} data-testid="input-working-method-end-date" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={workingMethodForm.control}
                name="reason"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Reason</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Please provide reason for this request..."
                        className="min-h-[100px]"
                        {...field}
                        data-testid="textarea-working-method-reason"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex justify-end space-x-3">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setIsWorkingMethodModalOpen(false)}
                  data-testid="button-working-method-clear"
                >
                  Clear
                </Button>
                <Button 
                  type="submit" 
                  className="bg-blue-600 hover:bg-blue-700"
                  disabled={createWorkingMethodMutation.isPending}
                  data-testid="button-working-method-submit"
                >
                  {createWorkingMethodMutation.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Submitting...
                    </>
                  ) : (
                    'Send Request'
                  )}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}