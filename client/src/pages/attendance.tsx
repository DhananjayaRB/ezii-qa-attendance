import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Calendar } from "@/components/ui/calendar";
import { 
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { 
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import Sidebar from "@/components/layout/sidebar";
import Header from "@/components/layout/header";
import { 
  Clock, 
  Calendar as CalendarIcon,
  Search,
  Download,
  Filter,
  Watch,
  TimerOff,
  Timer,
  MapPin,
  AlertCircle,
  CheckCircle2
} from "lucide-react";
import { useState } from "react";
import { format, addDays, subDays } from "date-fns";
import { cn } from "@/lib/utils";
import { formatDate as formatDateDDMMYYYY } from "@/lib/dateUtils";

export default function Attendance() {
  const [searchTerm, setSearchTerm] = useState("");
  const [dateRange, setDateRange] = useState({
    from: subDays(new Date(), 30),
    to: new Date(),
  });

  // Fetch attendance records
  const { data: attendanceRecords, isLoading } = useQuery({
    queryKey: ["/api/attendance/records", dateRange.from?.toISOString().split('T')[0], dateRange.to?.toISOString().split('T')[0]],
  });

  const formatTime = (date: string | null) => {
    if (!date) return "-";
    return new Date(date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const formatAttendanceDate = (date: string) => {
    return formatDateDDMMYYYY(date);
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      present: { variant: "default", icon: CheckCircle2, label: "Present" },
      absent: { variant: "destructive", icon: AlertCircle, label: "Absent" },
      late: { variant: "secondary", icon: Timer, label: "Late" },
      partial: { variant: "outline", icon: Clock, label: "Partial" },
      on_leave: { variant: "secondary", icon: Calendar, label: "On Leave" },
    };

    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.present;
    const IconComponent = config.icon;

    return (
      <Badge variant={config.variant as any} className="flex items-center gap-1">
        <IconComponent className="h-3 w-3" />
        {config.label}
      </Badge>
    );
  };

  const calculateDuration = (clockIn: string | null, clockOut: string | null) => {
    if (!clockIn || !clockOut) return "-";
    
    const start = new Date(clockIn);
    const end = new Date(clockOut);
    const duration = end.getTime() - start.getTime();
    const hours = Math.floor(duration / (1000 * 60 * 60));
    const minutes = Math.floor((duration % (1000 * 60 * 60)) / (1000 * 60));
    
    return `${hours}h ${minutes}m`;
  };

  const filteredRecords = (attendanceRecords as any[])?.filter((record: any) => {
    if (!searchTerm) return true;
    const searchLower = searchTerm.toLowerCase();
    return (
      formatAttendanceDate(record.date).toLowerCase().includes(searchLower) ||
      record.status?.toLowerCase().includes(searchLower)
    );
  }) || [];

  const stats = {
    totalDays: filteredRecords.length,
    presentDays: filteredRecords.filter((r: any) => r.status === 'present').length,
    lateDays: filteredRecords.filter((r: any) => r.status === 'late').length,
    totalHours: filteredRecords.reduce((sum: number, r: any) => sum + parseFloat(r.hoursWorked || '0'), 0),
  };

  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-slate-900">
      <Sidebar />
      
      <main className="flex-1 overflow-auto">
        <Header 
          title="Attendance Records" 
          subtitle="Track and manage your attendance history"
        />
        
        <div className="p-6 space-y-6">
          {/* Statistics Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
                      Total Days
                    </p>
                    <p className="text-3xl font-bold">{stats.totalDays}</p>
                  </div>
                  <CalendarIcon className="h-8 w-8 text-slate-400" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
                      Present Days
                    </p>
                    <p className="text-3xl font-bold text-green-600">{stats.presentDays}</p>
                  </div>
                  <CheckCircle2 className="h-8 w-8 text-green-500" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
                      Late Days
                    </p>
                    <p className="text-3xl font-bold text-orange-600">{stats.lateDays}</p>
                  </div>
                  <Timer className="h-8 w-8 text-orange-500" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
                      Total Hours
                    </p>
                    <p className="text-3xl font-bold text-blue-600">{stats.totalHours.toFixed(1)}h</p>
                  </div>
                  <Clock className="h-8 w-8 text-blue-500" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Filters and Controls */}
          <Card>
            <CardHeader>
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div>
                  <CardTitle>Attendance History</CardTitle>
                  <CardDescription>
                    Your attendance records for the selected period
                  </CardDescription>
                </div>
                
                <div className="flex flex-col sm:flex-row gap-3">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <Input
                      placeholder="Search records..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10 w-full sm:w-64"
                    />
                  </div>
                  
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" className="flex items-center gap-2">
                        <CalendarIcon className="h-4 w-4" />
                        {dateRange.from ? (
                          dateRange.to ? (
                            <>
                              {format(dateRange.from, "LLL dd")} - {format(dateRange.to, "LLL dd")}
                            </>
                          ) : (
                            format(dateRange.from, "LLL dd, y")
                          )
                        ) : (
                          <span>Pick a date range</span>
                        )}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="end">
                      <Calendar
                        initialFocus
                        mode="range"
                        defaultMonth={dateRange.from}
                        selected={dateRange}
                        onSelect={(range) => {
                          if (range) {
                            setDateRange({
                              from: range.from || new Date(),
                              to: range.to || new Date(),
                            });
                          }
                        }}
                        numberOfMonths={2}
                      />
                    </PopoverContent>
                  </Popover>
                  
                  <Button variant="outline" className="flex items-center gap-2">
                    <Download className="h-4 w-4" />
                    Export
                  </Button>
                </div>
              </div>
            </CardHeader>
          </Card>

          {/* Attendance Table - Desktop */}
          <Card className="hidden md:block">
            <CardContent className="p-0">
              {isLoading ? (
                <div className="p-6 text-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
                  <p className="mt-2 text-slate-600 dark:text-slate-400">Loading attendance records...</p>
                </div>
              ) : filteredRecords.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Clock In</TableHead>
                      <TableHead>Clock Out</TableHead>
                      <TableHead>Duration</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Location</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredRecords.map((record: any) => (
                      <TableRow key={record.id}>
                        <TableCell className="font-medium">
                          {formatAttendanceDate(record.date)}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Watch className="h-4 w-4 text-green-500" />
                            {formatTime(record.clockIn)}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <TimerOff className="h-4 w-4 text-red-500" />
                            {formatTime(record.clockOut)}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Timer className="h-4 w-4 text-blue-500" />
                            {calculateDuration(record.clockIn, record.clockOut)}
                          </div>
                        </TableCell>
                        <TableCell>
                          {getStatusBadge(record.status)}
                        </TableCell>
                        <TableCell>
                          {record.location ? (
                            <div className="flex items-center gap-2 text-sm text-slate-600">
                              <MapPin className="h-4 w-4" />
                              Verified
                            </div>
                          ) : (
                            <span className="text-slate-400">-</span>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="p-12 text-center">
                  <Clock className="h-12 w-12 text-slate-400 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No records found</h3>
                  <p className="text-slate-600 dark:text-slate-400">
                    {searchTerm 
                      ? "No attendance records match your search criteria"
                      : "No attendance records found for the selected period"
                    }
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Attendance Cards - Mobile */}
          <div className="md:hidden space-y-4">
            {isLoading ? (
              <div className="p-6 text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
                <p className="mt-2 text-slate-600 dark:text-slate-400">Loading attendance records...</p>
              </div>
            ) : filteredRecords.length > 0 ? (
              filteredRecords.map((record: any) => (
                <Card key={record.id} className="p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <div className="font-semibold text-slate-900 dark:text-slate-100">
                        {formatAttendanceDate(record.date)}
                      </div>
                      <div className="mt-1">
                        {getStatusBadge(record.status)}
                      </div>
                    </div>
                    {record.location && (
                      <div className="flex items-center gap-1 text-xs text-slate-600">
                        <MapPin className="h-3 w-3" />
                        Verified
                      </div>
                    )}
                  </div>
                  
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div className="flex items-center gap-2">
                      <Watch className="h-4 w-4 text-green-500" />
                      <div>
                        <div className="text-xs text-slate-500">Clock In</div>
                        <div className="font-medium">{formatTime(record.clockIn)}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <TimerOff className="h-4 w-4 text-red-500" />
                      <div>
                        <div className="text-xs text-slate-500">Clock Out</div>
                        <div className="font-medium">{formatTime(record.clockOut)}</div>
                      </div>
                    </div>
                  </div>
                  
                  <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-700">
                    <div className="flex items-center gap-2 text-sm">
                      <Timer className="h-4 w-4 text-blue-500" />
                      <span className="text-slate-500">Duration:</span>
                      <span className="font-medium">{calculateDuration(record.clockIn, record.clockOut)}</span>
                    </div>
                  </div>
                </Card>
              ))
            ) : (
              <div className="p-12 text-center">
                <Clock className="h-12 w-12 text-slate-400 mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">No records found</h3>
                <p className="text-slate-600 dark:text-slate-400">
                  {searchTerm 
                    ? "No attendance records match your search criteria"
                    : "No attendance records found for the selected period"
                  }
                </p>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
