import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Calendar, Search, Download, RotateCcw, Save, AlertCircle, CalendarIcon } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { format, addDays, startOfYear, endOfYear, eachMonthOfInterval } from "date-fns";
import { formatDate } from "@/lib/dateUtils";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCalendarYear } from "@/hooks/useCalendarYear";

interface PayPeriod {
  id: string;
  payPeriod: string;
  month: number;
  year: number;
  cutoffDate: string;
  graceDays: number;
  deadlineForRegistration: string;
}

export default function AttendanceCutoff() {
  const { user, isLoading } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: calendarYear, isLoading: isCalendarLoading } = useCalendarYear();
  const [searchTerm, setSearchTerm] = useState("");
  const [payPeriods, setPayPeriods] = useState<PayPeriod[]>([]);
  const [originalData, setOriginalData] = useState<PayPeriod[]>([]);
  const [attendanceYear, setAttendanceYear] = useState<{ start: Date; end: Date } | null>(null);
  const [hasEditPermissions, setHasEditPermissions] = useState(true); // Set based on user role

  // Fetch existing attendance cut-off data from database
  const { data: savedCutoffData, isLoading: isCutoffLoading } = useQuery({
    queryKey: ["/api/attendance-cutoff"],
    retry: false
  });

  // Initialize attendance year and pay periods using calendar year API
  useEffect(() => {
    if (calendarYear?.data) {
      // Parse dates from API response (DD-MMM-YYYY format)
      const parseDate = (dateStr: string) => {
        const [day, month, year] = dateStr.split('-');
        const monthMap: { [key: string]: number } = {
          'Jan': 0, 'Feb': 1, 'Mar': 2, 'Apr': 3, 'May': 4, 'Jun': 5,
          'Jul': 6, 'Aug': 7, 'Sep': 8, 'Oct': 9, 'Nov': 10, 'Dec': 11
        };
        return new Date(parseInt(year), monthMap[month], parseInt(day));
      };

      const startDate = parseDate(calendarYear.data.startDate);
      const endDate = parseDate(calendarYear.data.endDate);
      
      setAttendanceYear({
        start: startDate,
        end: endDate
      });

      // BR-3: Auto-generate monthly pay periods
      generatePayPeriods(startDate, endDate);
    }
  }, [calendarYear]);

  // Merge saved cut-off data with generated pay periods
  useEffect(() => {
    if (Array.isArray(savedCutoffData) && payPeriods.length > 0 && payPeriods[0]?.cutoffDate === "") {
      const updatedPeriods = payPeriods.map(period => {
        // Find matching saved data for this period
        const savedPeriod = savedCutoffData.find((saved: any) => 
          saved.month === period.month && saved.year === period.year
        );
        
        if (savedPeriod) {
          return {
            ...period,
            cutoffDate: savedPeriod.cutoff_date || savedPeriod.cutoffDate || "",
            graceDays: savedPeriod.grace_days || savedPeriod.graceDays || 0,
            deadlineForRegistration: savedPeriod.deadline_for_registration || savedPeriod.deadlineForRegistration || ""
          };
        }
        
        return period;
      });
      
      setPayPeriods(updatedPeriods);
      setOriginalData(JSON.parse(JSON.stringify(updatedPeriods)));
    }
  }, [savedCutoffData]);

  const generatePayPeriods = (startDate: Date, endDate: Date) => {
    const months = eachMonthOfInterval({ start: startDate, end: endDate });
    
    const periods: PayPeriod[] = months.map((month, index) => {
      const monthName = format(month, "MMM yyyy");
      
      return {
        id: `period-${index}`,
        payPeriod: monthName,
        month: month.getMonth(),
        year: month.getFullYear(),
        cutoffDate: "", // No default cutoff date - user must select
        graceDays: 0, // Default grace days is 0
        deadlineForRegistration: "" // Blank deadline when no cutoff date
      };
    });

    setPayPeriods(periods);
    setOriginalData(JSON.parse(JSON.stringify(periods))); // Deep copy for reset functionality
  };

  // BR-6: Calculate deadline dynamically - blank if no cutoff date
  const calculateDeadline = (cutoffDate: string, graceDays: number): string => {
    if (!cutoffDate || cutoffDate.trim() === "") return "";
    try {
      const deadline = addDays(new Date(cutoffDate), graceDays);
      return formatDate(deadline);
    } catch (error) {
      return "";
    }
  };

  // Update cutoff date
  const updateCutoffDate = (id: string, newDate: string) => {
    if (!hasEditPermissions) return;
    
    setPayPeriods(prev => prev.map(period => {
      if (period.id === id) {
        const deadline = calculateDeadline(newDate, period.graceDays);
        return {
          ...period,
          cutoffDate: newDate,
          deadlineForRegistration: deadline
        };
      }
      return period;
    }));
  };

  // Update grace days
  const updateGraceDays = (id: string, days: string) => {
    if (!hasEditPermissions) return;
    
    // BR-5: Only whole numbers allowed
    const graceDays = parseInt(days) || 0;
    
    setPayPeriods(prev => prev.map(period => {
      if (period.id === id) {
        const deadline = calculateDeadline(period.cutoffDate, graceDays);
        return {
          ...period,
          graceDays,
          deadlineForRegistration: deadline
        };
      }
      return period;
    }));
  };

  // BR-7: Filter by search term
  const filteredPeriods = payPeriods.filter(period =>
    period.payPeriod.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // BR-8: Export functionality
  const handleExport = (format: 'excel' | 'csv') => {
    const headers = ['Pay Period', 'Cut-off Date', 'Grace Days', 'Deadline for Regularization'];
    const data = filteredPeriods.map(period => [
      period.payPeriod,
      period.cutoffDate,
      period.graceDays.toString(),
      period.deadlineForRegistration
    ]);

    // Simple CSV export for demonstration
    if (format === 'csv') {
      const csvContent = [headers.join(','), ...data.map(row => row.join(','))].join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'attendance-cutoff.csv';
      a.click();
      URL.revokeObjectURL(url);
    }

    toast({
      title: "Export Successful",
      description: `Attendance cut-off data exported as ${format.toUpperCase()}`,
    });
  };

  // BR-9: Clear all changes
  const handleClear = () => {
    setPayPeriods(JSON.parse(JSON.stringify(originalData)));
    toast({
      title: "Changes Cleared",
      description: "All edits have been reverted to last saved state",
    });
  };

  // API mutation for saving cut-off data
  const saveMutation = useMutation({
    mutationFn: async (cutoffData: any[]) => {
      const { apiRequest } = await import("@/lib/queryClient");
      const response = await apiRequest('POST', '/api/attendance-cutoff', { cutoffData });

      if (!response.ok) {
        throw new Error('Failed to save cut-off data');
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/attendance-cutoff"] });
      setOriginalData(JSON.parse(JSON.stringify(payPeriods)));
      toast({
        title: "Changes Saved",
        description: "Cut-off dates and grace days have been updated successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Save Failed",
        description: "Failed to save cut-off data. Please try again.",
        variant: "destructive"
      });
    },
  });

  // BR-10: Submit changes
  const handleSubmit = () => {
    // Only save periods that have cutoff dates set
    const validPeriods = payPeriods.filter(p => p.cutoffDate && p.cutoffDate.trim() !== "");
    
    if (validPeriods.length === 0) {
      toast({
        title: "No Data to Save",
        description: "Please set at least one cut-off date before saving",
        variant: "destructive"
      });
      return;
    }

    // Prepare data for API - only include periods with valid cutoff dates
    const { orgAuth } = useAuth();
    const cutoffData = validPeriods.map(period => ({
      organizationId: parseInt(orgAuth?.orgId || '1'),
      payPeriod: period.payPeriod,
      month: period.month,
      year: period.year,
      cutoffDate: period.cutoffDate,
      graceDays: period.graceDays,
      deadlineForRegistration: period.deadlineForRegistration,
    }));

    // Send as nested object to match backend expectation
    saveMutation.mutate(cutoffData);
  };

  if (isLoading || isCalendarLoading || isCutoffLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-gray-600">Loading attendance cut-off settings...</p>
        </div>
      </div>
    );
  }

  // BR-2: Show error if attendance year not available
  if (!attendanceYear && !isCalendarLoading) {
    return (
      <div className="space-y-4 sm:space-y-6 px-4 sm:px-0">
        <div className="space-y-2">
          <h1 className="text-xl sm:text-2xl font-semibold text-gray-900 flex items-center gap-2 sm:gap-3">
            <AlertCircle className="w-5 h-5 sm:w-6 sm:h-6 text-red-500" />
            Attendance Cut-off
          </h1>
          <p className="text-sm text-gray-500">Configure cut-off dates and grace periods for attendance processing</p>
        </div>
        
        <Card className="border-red-200 bg-red-50">
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <AlertCircle className="h-5 w-5 text-red-500" />
              <div>
                <h3 className="font-medium text-red-900">Calendar Year Not Available</h3>
                <p className="text-sm text-red-700 mt-1">
                  Unable to load calendar year data from core module. Please check system configuration.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6 px-4 sm:px-0">
      {/* Header matching RESOLVE design */}
      <div className="space-y-2">
        <h1 className="text-xl sm:text-2xl font-semibold text-gray-900 flex items-center gap-2 sm:gap-3">
          <div className="w-5 h-5 sm:w-6 sm:h-6 bg-primary rounded-full flex items-center justify-center">
            <span className="text-primary-foreground text-xs font-bold">AC</span>
          </div>
          Attendance Cut-Off
        </h1>
        <p className="text-sm text-gray-500">
          Manage Attendance Cut-Off Dates
        </p>
      </div>

      {/* Attendance Year - matching exact design */}
      <div className="mb-2 sm:mb-4">
        <div className="text-base sm:text-lg font-medium text-gray-900 mb-2 sm:mb-4">
          <span className="text-gray-700">Attendance Year:</span>
          <span className="text-primary ml-2">
            {attendanceYear ? format(attendanceYear.start, "MMM yyyy") + " to " + format(attendanceYear.end, "MMM yyyy") : "Loading..."}
          </span>
        </div>
      </div>

      {/* Controls - simplified to match design */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-4 mb-4 sm:mb-6">
        {/* Search */}
        <div className="relative w-full sm:w-64">
          <Input
            placeholder="Search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full"
          />
          <Button
            size="sm"
            variant="ghost"
            className="absolute right-1 top-1 h-6 w-6 p-0"
          >
            <Search className="h-3 w-3" />
          </Button>
        </div>

        <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 w-full sm:w-auto">
          {/* Export Button */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleExport('csv')}
            className="w-full sm:w-auto"
          >
            Export
          </Button>

          {/* Submit Button */}
          <Button
            onClick={handleSubmit}
            disabled={!hasEditPermissions || saveMutation.isPending}
            className="flex items-center gap-2 w-full sm:w-auto"
          >
          {saveMutation.isPending ? (
            <>
              <div className="w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin"></div>
              Saving...
            </>
          ) : (
            <>
              <Save className="h-4 w-4" />
              Submit
            </>
          )}
          </Button>
        </div>
      </div>

      {/* Cut-off Table - matching exact design */}
      <Card className="overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 sm:px-6 py-3 text-left text-xs sm:text-sm font-medium text-gray-700 border-r border-gray-200">
                Pay Period
              </th>
              <th className="px-4 sm:px-6 py-3 text-left text-xs sm:text-sm font-medium text-gray-700 border-r border-gray-200">
                Cut-Off Date
              </th>
              <th className="px-4 sm:px-6 py-3 text-left text-xs sm:text-sm font-medium text-gray-700 border-r border-gray-200">
                Grace Days
              </th>
              <th className="px-4 sm:px-6 py-3 text-left text-xs sm:text-sm font-medium text-gray-700">
                Deadline for Regularization
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {filteredPeriods.map((period, index) => (
              <tr key={period.id} className={index % 2 === 0 ? "bg-white" : "bg-gray-50"}>
                <td className="px-4 sm:px-6 py-4 text-xs sm:text-sm text-gray-900 border-r border-gray-200">
                  {period.payPeriod}
                </td>
                <td className="px-4 sm:px-6 py-4 border-r border-gray-200">
                  <div className="flex items-center">
                    <Input
                      type="date"
                      value={period.cutoffDate}
                      onChange={(e) => updateCutoffDate(period.id, e.target.value)}
                      className="w-32 sm:w-36 h-8 text-xs sm:text-sm border-gray-300"
                      disabled={!hasEditPermissions}
                    />
                    <CalendarIcon className="h-4 w-4 text-gray-400 ml-2" />
                  </div>
                </td>
                <td className="px-4 sm:px-6 py-4 border-r border-gray-200">
                  <Input
                    type="number"
                    min="0"
                    value={period.graceDays.toString().padStart(2, '0')}
                    onChange={(e) => updateGraceDays(period.id, e.target.value)}
                    className="w-14 sm:w-16 h-8 text-xs sm:text-sm text-center border-gray-300"
                    disabled={!hasEditPermissions}
                  />
                </td>
                <td className="px-4 sm:px-6 py-4 text-xs sm:text-sm text-gray-900">
                  {period.deadlineForRegistration ? 
                    format(new Date(period.deadlineForRegistration), "dd-MM-yyyy") : 
                    "-"
                  }
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {filteredPeriods.length === 0 && (
          <div className="text-center py-12">
            <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-500 text-lg">No pay periods found</p>
            <p className="text-gray-400">Try adjusting your search criteria</p>
          </div>
        )}
      </Card>
    </div>
  );
}