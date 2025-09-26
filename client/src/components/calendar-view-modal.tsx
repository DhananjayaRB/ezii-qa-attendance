import { useState, useEffect, useCallback } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

interface CalendarViewModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface WorkPatternData {
  date: string;
  dayType: 'working' | 'non-working' | 'optional-holiday' | 'mandatory-holiday';
  holidayName?: string;
  attendanceStatus?: 'present' | 'absent' | 'on-leave' | 'comp-off';
  clockIn?: string;
  clockOut?: string;
  hoursWorked?: string;
}

interface AttendanceData {
  date: string;
  status: 'present' | 'absent' | 'on-leave' | 'comp-off';
  clockIn?: string;
  clockOut?: string;
  hoursWorked?: string;
}

export default function CalendarViewModal({ isOpen, onClose }: CalendarViewModalProps) {
  const [currentMonth, setCurrentMonth] = useState(new Date().getMonth());
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear());
  const [calendarData, setCalendarData] = useState<WorkPatternData[]>([]);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const months = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  const weekDays = ["SUN", "MON", "TUE", "WED", "THUR", "FRI", "SAT"];

  // Get user info from localStorage for API calls
  const getUserInfo = () => {
    try {
      const orgAuth = localStorage.getItem('orgAuth');
      if (orgAuth) {
        const authData = JSON.parse(orgAuth);
        return {
          orgId: authData.org_id || authData.organizationId,
          employeeNumber: authData.user_id || authData.employee_number || authData.id,
          token: authData.token || authData.access_token
        };
      }
      return null;
    } catch (error) {
      console.error('Error parsing auth data:', error);
      return null;
    }
  };

  // Fetch work pattern data from external API
  const fetchWorkPatternData = async (month: number, year: number) => {
    const userInfo = getUserInfo();
    if (!userInfo) {
      toast({
        title: "Authentication Error",
        description: "Unable to fetch user information",
        variant: "destructive"
      });
      return [];
    }

    try {
      console.log(`🔄 Fetching work pattern for ${months[month]} ${year}...`);
      
      // Calculate date range for the month
      const startDate = new Date(year, month, 1).toISOString().split('T')[0];
      const endDate = new Date(year, month + 1, 0).toISOString().split('T')[0];

      const response = await fetch('https://qa-api.resolveindia.com/reports/work-pattern', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${userInfo.token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          org_id: userInfo.orgId,
          employee_number: userInfo.employeeNumber,
          start_date: startDate,
          end_date: endDate
        })
      });

      if (!response.ok) {
        throw new Error(`Work pattern API failed: ${response.status}`);
      }

      const data = await response.json();
      console.log('📅 Work pattern data received:', data);
      
      return data.work_pattern || data.data || [];
    } catch (error) {
      console.error('❌ Error fetching work pattern:', error);
      toast({
        title: "Data Fetch Error",
        description: "Failed to load work pattern data",
        variant: "destructive"
      });
      return [];
    }
  };

  // Fetch attendance data from internal API
  const fetchAttendanceData = async (month: number, year: number) => {
    try {
      console.log(`🔄 Fetching attendance for ${months[month]} ${year}...`);
      
      const startDate = new Date(year, month, 1).toISOString().split('T')[0];
      const endDate = new Date(year, month + 1, 0).toISOString().split('T')[0];

      const response = await fetch('/api/attendance/calendar-data', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          start_date: startDate,
          end_date: endDate
        })
      });

      if (!response.ok) {
        throw new Error(`Attendance API failed: ${response.status}`);
      }

      const data = await response.json();
      console.log('📊 Attendance data received:', data);
      
      return data.attendance || data.data || [];
    } catch (error) {
      console.error('❌ Error fetching attendance:', error);
      // Don't show error toast for attendance - work pattern is more important
      return [];
    }
  };

  // Combine work pattern and attendance data
  const combineCalendarData = (workPattern: any[], attendance: AttendanceData[]): WorkPatternData[] => {
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    const combinedData: WorkPatternData[] = [];

    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(currentYear, currentMonth, day).toISOString().split('T')[0];
      
      // Find work pattern for this date
      const workDay = workPattern.find((w: any) => w.date === date || w.work_date === date);
      
      // Find attendance for this date
      const attendanceDay = attendance.find((a: any) => a.date === date || a.attendance_date === date);

      // Determine day type
      let dayType: 'working' | 'non-working' | 'optional-holiday' | 'mandatory-holiday' = 'working';
      let holidayName: string | undefined;

      if (workDay) {
        if (workDay.is_holiday || workDay.holiday_type) {
          dayType = workDay.holiday_type === 'mandatory' ? 'mandatory-holiday' : 'optional-holiday';
          holidayName = workDay.holiday_name || workDay.name;
        } else if (workDay.is_working === false || workDay.day_type === 'non-working') {
          dayType = 'non-working';
        }
      } else {
        // If no work pattern data, assume working day
        const dayOfWeek = new Date(currentYear, currentMonth, day).getDay();
        dayType = (dayOfWeek === 0 || dayOfWeek === 6) ? 'non-working' : 'working';
      }

      combinedData.push({
        date,
        dayType,
        holidayName,
        attendanceStatus: attendanceDay?.status,
        clockIn: attendanceDay?.clockIn || (attendanceDay as any)?.clock_in,
        clockOut: attendanceDay?.clockOut || (attendanceDay as any)?.clock_out,
        hoursWorked: attendanceDay?.hoursWorked || (attendanceDay as any)?.hours_worked
      });
    }

    return combinedData;
  };

  // Load calendar data
  const loadCalendarData = async () => {
    setLoading(true);
    try {
      const [workPattern, attendance] = await Promise.all([
        fetchWorkPatternData(currentMonth, currentYear),
        fetchAttendanceData(currentMonth, currentYear)
      ]);

      const combined = combineCalendarData(workPattern, attendance);
      setCalendarData(combined);
    } catch (error) {
      console.error('Error loading calendar data:', error);
    } finally {
      setLoading(false);
    }
  };

  // Navigate months
  const navigateMonth = (direction: 'prev' | 'next') => {
    if (direction === 'prev') {
      if (currentMonth === 0) {
        setCurrentMonth(11);
        setCurrentYear(currentYear - 1);
      } else {
        setCurrentMonth(currentMonth - 1);
      }
    } else {
      if (currentMonth === 11) {
        setCurrentMonth(0);
        setCurrentYear(currentYear + 1);
      } else {
        setCurrentMonth(currentMonth + 1);
      }
    }
  };

  // Keyboard navigation
  const handleKeyDown = useCallback((event: KeyboardEvent) => {
    if (!isOpen) return;
    
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      navigateMonth('prev');
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      navigateMonth('next');
    }
  }, [isOpen]);

  // Setup keyboard listeners
  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  // Load data when month/year changes
  useEffect(() => {
    if (isOpen) {
      loadCalendarData();
    }
  }, [currentMonth, currentYear, isOpen]);

  // Generate calendar grid
  const generateCalendarGrid = () => {
    const firstDayOfMonth = new Date(currentYear, currentMonth, 1).getDay();
    const grid = [];
    
    // Add empty cells for days before month starts
    for (let i = 0; i < firstDayOfMonth; i++) {
      grid.push(null);
    }
    
    // Add days of the month
    calendarData.forEach(day => {
      grid.push(day);
    });
    
    return grid;
  };

  const calendarGrid = generateCalendarGrid();

  // Get day cell style based on day type
  const getDayCellStyle = (day: WorkPatternData | null) => {
    if (!day) return "bg-gray-50";
    
    switch (day.dayType) {
      case 'non-working':
        return "bg-gray-100 border-gray-200";
      case 'mandatory-holiday':
        return "bg-green-50 border-green-200";
      case 'optional-holiday':
        return "bg-blue-50 border-blue-200";
      default:
        return "bg-white border-gray-200";
    }
  };

  // Get attendance status pill
  const getAttendanceStatusPill = (status?: string) => {
    if (!status) return null;
    
    const statusConfig = {
      'present': { bg: 'bg-green-500', text: 'Present' },
      'absent': { bg: 'bg-red-500', text: 'Absent' },
      'on-leave': { bg: 'bg-orange-500', text: 'On Leave' },
      'comp-off': { bg: 'bg-blue-500', text: 'Comp-off' }
    };
    
    const config = statusConfig[status as keyof typeof statusConfig];
    if (!config) return null;
    
    return (
      <div className={`inline-block px-2 py-1 rounded text-xs text-white font-medium ${config.bg}`}>
        {config.text}
      </div>
    );
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-7xl max-h-[95vh] p-0 overflow-hidden">
        <DialogHeader className="p-4 pb-2 border-b flex-shrink-0">
          <div className="flex items-center justify-between">
            <DialogTitle className="text-xl font-semibold">
              Calendar
            </DialogTitle>
            <Button
              variant="ghost"
              size="icon"
              onClick={onClose}
              className="h-6 w-6"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </DialogHeader>

        <div className="p-4 overflow-y-auto flex-1">
          {/* Month Navigation */}
          <div className="flex items-center justify-between mb-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigateMonth('prev')}
              className="h-8 w-8"
              disabled={loading}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            
            <h2 className="text-lg font-semibold">
              {months[currentMonth]}, {currentYear}
            </h2>
            
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigateMonth('next')}
              className="h-8 w-8"
              disabled={loading}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>

          {/* Legend */}
          <div className="flex flex-wrap items-center justify-end gap-4 mb-4 text-xs">
            <div className="flex items-center space-x-1">
              <div className="w-3 h-3 bg-green-500 rounded-full"></div>
              <span>Present</span>
            </div>
            <div className="flex items-center space-x-1">
              <div className="w-3 h-3 bg-red-500 rounded-full"></div>
              <span>Absent</span>
            </div>
            <div className="flex items-center space-x-1">
              <div className="w-3 h-3 bg-orange-500 rounded-full"></div>
              <span>On Leave</span>
            </div>
            <div className="flex items-center space-x-1">
              <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
              <span>Comp-off</span>
            </div>
          </div>

          {loading && (
            <div className="flex justify-center items-center py-8">
              <div className="text-sm text-gray-500">Loading calendar data...</div>
            </div>
          )}

          {/* Calendar Grid */}
          <div className="border border-gray-200 rounded-lg overflow-hidden">
            {/* Week Day Headers */}
            <div className="grid grid-cols-7 bg-gray-50">
              {weekDays.map((day) => (
                <div key={day} className="p-3 text-center border-r border-gray-200 last:border-r-0">
                  <span className="text-sm font-medium text-gray-700">{day}</span>
                </div>
              ))}
            </div>

            {/* Calendar Days */}
            <div className="grid grid-cols-7">
              {Array.from({ length: Math.ceil(calendarGrid.length / 7) }, (_, weekIndex) => (
                calendarGrid.slice(weekIndex * 7, (weekIndex + 1) * 7).map((dayData: WorkPatternData | null, dayIndex: number) => (
                  <div
                    key={`${weekIndex}-${dayIndex}`}
                    className={cn(
                      "h-24 border-r border-b border-gray-200 last:border-r-0 relative",
                      getDayCellStyle(dayData)
                    )}
                  >
                    {dayData && (
                      <div className="p-2 h-full flex flex-col">
                        <div className="flex items-center justify-between mb-1">
                          <div className="text-sm font-medium text-gray-900">
                            {new Date(dayData.date).getDate()}
                          </div>
                          {/* Attendance Status Pill */}
                          {dayData.dayType === 'working' && dayData.attendanceStatus && 
                            getAttendanceStatusPill(dayData.attendanceStatus)
                          }
                        </div>

                        {/* Day Type Labels */}
                        {dayData.dayType === 'non-working' && (
                          <div className="text-xs text-gray-600 mb-1">Non-working</div>
                        )}
                        
                        {dayData.dayType === 'mandatory-holiday' && (
                          <div className="text-xs font-medium text-green-700 mb-1">
                            MANDATORY HOLIDAY
                            {dayData.holidayName && (
                              <div className="text-xs text-green-600">{dayData.holidayName}</div>
                            )}
                          </div>
                        )}
                        
                        {dayData.dayType === 'optional-holiday' && (
                          <div className="text-xs font-medium text-blue-700 mb-1">
                            OPTIONAL HOLIDAY
                            {dayData.holidayName && (
                              <div className="text-xs text-blue-600">{dayData.holidayName}</div>
                            )}
                          </div>
                        )}

                        {/* Clock In/Out Times and Hours */}
                        {dayData.dayType === 'working' && dayData.attendanceStatus === 'present' && (
                          <div className="text-xs text-gray-600 space-y-0.5 flex-1">
                            {dayData.clockIn && (
                              <div>In: {dayData.clockIn}</div>
                            )}
                            {dayData.clockOut && (
                              <div>Out: {dayData.clockOut}</div>
                            )}
                            {dayData.hoursWorked && (
                              <div>Hours: {dayData.hoursWorked}</div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))
              ))}
            </div>
          </div>
          
          <div className="text-xs text-gray-500 mt-2 text-center">
            Use ← → arrow keys to navigate between months
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}