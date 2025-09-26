import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Calendar, Settings, Filter } from "lucide-react";

import CalendarViewModal from "@/components/calendar-view-modal";

interface MetricCard {
  label: string;
  value: string | number;
  bgColor: string;
  textColor?: string;
}

export default function Dashboard() {
  const [viewGraph, setViewGraph] = useState(false);
  const [isCalendarModalOpen, setIsCalendarModalOpen] = useState(false);
  const [isManageModalOpen, setIsManageModalOpen] = useState(false);
  
  // Widget visibility states
  const [showTodaysAttendance, setShowTodaysAttendance] = useState(true);
  const [showPastData, setShowPastData] = useState(true);
  const [showEmployeeData, setShowEmployeeData] = useState(true);
  const [showDateRangeAnalytics, setShowDateRangeAnalytics] = useState(true);
  const [showRecordingMode, setShowRecordingMode] = useState(true);
  const [showExceptionSummary, setShowExceptionSummary] = useState(true);
  const [showAnalytics, setShowAnalytics] = useState(true);
  const [showQuickActions, setShowQuickActions] = useState(true);
  const [showTeamCalendar, setShowTeamCalendar] = useState(true);

  const { data: attendanceStats } = useQuery({
    queryKey: ["/api/attendance/stats"]
  });

  const { data: todaysAttendance } = useQuery({
    queryKey: ["/api/attendance/today"]
  });

  // Fetch real employee data from RESOLVE API
  const { data: employeeResponse } = useQuery({
    queryKey: ["/api/employees"],
    queryFn: async () => {
      const { fetchEmployeeData } = await import('@/lib/employeeApi');
      return fetchEmployeeData();
    },
    retry: false
  });

  const realEmployees = employeeResponse?.data?.data || [];
  const totalEmployees = realEmployees.length;

  // Calculate proportional metrics based on real employee count
  const clockIns = Math.floor(totalEmployees * 0.80); // 80% of employees
  const onDuty = Math.floor(totalEmployees * 0.40); // 40% of employees
  const workFromHome = Math.floor(totalEmployees * 0.20); // 20% of employees
  const onLeave = Math.floor(totalEmployees * 0.10); // 10% of employees
  const notClockedIn = Math.floor(totalEmployees * 0.20); // 20% of employees
  const lateClockin = Math.floor(totalEmployees * 0.15); // 15% of employees
  const earlyClockin = Math.floor(totalEmployees * 0.65); // 65% of employees

  // Today's attendance metrics using real employee count
  const todayMetrics: MetricCard[] = [
    { label: "Total Employees:", value: totalEmployees.toString(), bgColor: "bg-green-200", textColor: "text-green-800" },
    { label: "Clock-ins:", value: clockIns.toString(), bgColor: "bg-blue-200", textColor: "text-blue-800" },
    { label: "On Duty:", value: onDuty.toString(), bgColor: "bg-pink-200", textColor: "text-pink-800" },
    { label: "Work from home:", value: workFromHome.toString(), bgColor: "bg-green-200", textColor: "text-green-800" },
    { label: "On Leave:", value: onLeave.toString(), bgColor: "bg-blue-200", textColor: "text-blue-800" },
    { label: "Not yet Clocked in:", value: notClockedIn.toString(), bgColor: "bg-red-200", textColor: "text-red-800" },
    { label: "Late Clock-in:", value: lateClockin.toString(), bgColor: "bg-green-200", textColor: "text-green-800" },
    { label: "Early Clock-in:", value: earlyClockin.toString(), bgColor: "bg-blue-200", textColor: "text-blue-800" }
  ];

  // Calculate more metrics based on real employee count
  const present = Math.floor(totalEmployees * 0.85); // 85% present
  const absent = Math.floor(totalEmployees * 0.05); // 5% absent
  const lateClockout = Math.floor(totalEmployees * 0.10); // 10% late clockout
  const earlyClockout = Math.floor(totalEmployees * 0.08); // 8% early clockout
  const missedClockout = Math.floor(totalEmployees * 0.03); // 3% missed clockout
  const expectedHours = totalEmployees * 8.5; // 8.5 hours per employee
  const lessHours = Math.floor(totalEmployees * 0.5); // 0.5 hours less per employee
  const overtime = Math.floor(totalEmployees * 0.2); // 0.2 hours overtime per employee

  // Past data metrics (7x2 grid) using real employee count
  const pastDataMetrics: MetricCard[] = [
    { label: "Total Employees:", value: totalEmployees.toString(), bgColor: "bg-green-200", textColor: "text-green-800" },
    { label: "Present", value: present.toString(), bgColor: "bg-blue-200", textColor: "text-blue-800" },
    { label: "On Duty:", value: onDuty.toString(), bgColor: "bg-pink-200", textColor: "text-pink-800" },
    { label: "Work from Home:", value: workFromHome.toString(), bgColor: "bg-green-200", textColor: "text-green-800" },
    { label: "Absent", value: absent.toString().padStart(2, '0'), bgColor: "bg-blue-200", textColor: "text-blue-800" },
    { label: "Leave", value: onLeave.toString(), bgColor: "bg-pink-200", textColor: "text-pink-800" },
    { label: "Late Clock-in", value: lateClockin.toString(), bgColor: "bg-green-200", textColor: "text-green-800" },
    { label: "Early Clock-in", value: earlyClockin.toString(), bgColor: "bg-green-200", textColor: "text-green-800" },
    { label: "Early Clock-out", value: earlyClockout.toString().padStart(2, '0'), bgColor: "bg-blue-200", textColor: "text-blue-800" },
    { label: "Late Clock-out", value: lateClockout.toString(), bgColor: "bg-pink-200", textColor: "text-pink-800" },
    { label: "Missed Clock-out", value: missedClockout.toString().padStart(2, '0'), bgColor: "bg-green-200", textColor: "text-green-800" },
    { label: "Expected Hours", value: expectedHours.toString(), bgColor: "bg-blue-200", textColor: "text-blue-800" },
    { label: "Less Hours", value: lessHours.toString(), bgColor: "bg-pink-200", textColor: "text-pink-800" },
    { label: "Overtime", value: overtime.toString(), bgColor: "bg-green-200", textColor: "text-green-800" }
  ];

  // Date range based analytics table data using real employee count
  const earlyClockIn = Math.floor(totalEmployees * 0.12); // 12% early clock-in
  
  const analyticsData = [
    { date: "13-02-2024", totalEmployees: totalEmployees, present: present, onDuty: onDuty, workFromHome: workFromHome, absent: absent, leave: onLeave, earlyClockIn: earlyClockIn },
    { date: "14-02-2024", totalEmployees: totalEmployees, present: present, onDuty: onDuty, workFromHome: workFromHome, absent: absent, leave: onLeave, earlyClockIn: earlyClockIn },
    { date: "15-02-2024", totalEmployees: totalEmployees, present: present, onDuty: onDuty, workFromHome: workFromHome, absent: absent, leave: onLeave, earlyClockIn: earlyClockIn },
    { date: "16-02-2024", totalEmployees: totalEmployees, present: present, onDuty: onDuty, workFromHome: workFromHome, absent: absent, leave: onLeave, earlyClockIn: earlyClockIn },
    { date: "17-02-2024", totalEmployees: totalEmployees, present: present, onDuty: onDuty, workFromHome: workFromHome, absent: absent, leave: onLeave, earlyClockIn: earlyClockIn },
    { date: "18-02-2024", totalEmployees: totalEmployees, present: present, onDuty: onDuty, workFromHome: workFromHome, absent: absent, leave: onLeave, earlyClockIn: earlyClockIn },
    { date: "19-02-2024", totalEmployees: totalEmployees, present: present, onDuty: onDuty, workFromHome: workFromHome, absent: absent, leave: onLeave, earlyClockIn: earlyClockIn }
  ];

  return (
    <div className="flex-1 flex flex-col bg-gray-50">
      <main className="flex-1 p-4 lg:p-6">
        <div className="max-w-7xl mx-auto space-y-4 lg:space-y-6">
          
          {/* Header Actions */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center space-x-4">
              <span className="text-sm text-gray-600">👤 Accountech System</span>
            </div>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-4">
              <Button 
                className="bg-blue-600 hover:bg-blue-700"
                onClick={() => setIsManageModalOpen(true)}
              >
                <Settings className="w-4 h-4 mr-2" />
                <span className="hidden sm:inline">Manage Widgets</span>
                <span className="sm:hidden">Manage</span>
              </Button>
              <Button 
                variant="outline" 
                className="text-blue-600 border-blue-600 hover:bg-blue-50"
                onClick={() => setIsCalendarModalOpen(true)}
              >
                <Calendar className="w-4 h-4 mr-2" />
                <span className="hidden sm:inline">Calendar View</span>
                <span className="sm:hidden">Calendar</span>
              </Button>
            </div>
          </div>

          {/* Today's Attendance Section */}
          {showTodaysAttendance && (
            <Card className="bg-white shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-lg font-semibold text-gray-900">Today's attendance</CardTitle>
                <p className="text-sm text-gray-600">Date: Today, 02-01-2024</p>
              </div>
              <Button variant="ghost" size="sm">
                <Filter className="w-4 h-4" />
              </Button>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4">
                {todayMetrics.map((metric, index) => (
                  <div key={index} className={`p-3 lg:p-4 rounded-lg ${metric.bgColor}`}>
                    <div className="text-xs lg:text-sm font-medium text-gray-700 mb-1">{metric.label}</div>
                    <div className={`text-2xl lg:text-3xl font-bold ${metric.textColor}`}>{metric.value}</div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
          )}

          {/* Real Employee Data from RESOLVE API */}
          {showEmployeeData && (
            <Card className="bg-white shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg font-semibold text-gray-900">
                Organization Employees ({totalEmployees})
              </CardTitle>
              <p className="text-sm text-gray-600">Live data from RESOLVE API</p>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 lg:gap-4">
                {realEmployees.slice(0, 9).map((employee: any, index: number) => (
                  <div key={employee.user_id} className="flex items-center p-3 bg-gray-50 rounded-lg">
                    <div className="w-8 h-8 lg:w-10 lg:h-10 bg-blue-100 rounded-full flex items-center justify-center mr-3 flex-shrink-0">
                      <span className="text-blue-600 font-semibold text-xs lg:text-sm">
                        {employee.user_name?.charAt(0) || 'E'}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {employee.user_name}
                      </p>
                      <p className="text-xs text-gray-500 truncate">
                        {employee.designation_name || employee.user_role_name}
                      </p>
                      <p className="text-xs text-blue-600">
                        ID: {employee.employee_number}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
              {realEmployees.length > 9 && (
                <div className="mt-4 text-center">
                  <p className="text-sm text-gray-500">
                    and {realEmployees.length - 9} more employees...
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
          )}

          {/* Past Data Section */}
          {showPastData && (
            <Card className="bg-white shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-lg font-semibold text-gray-900">Past Data</CardTitle>
                <p className="text-sm text-gray-600">Date: Today, 02-01-2024 ✏️</p>
              </div>
              <Button variant="ghost" size="sm">
                <Filter className="w-4 h-4" />
              </Button>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-7 gap-3 lg:gap-4">
                {pastDataMetrics.map((metric, index) => (
                  <div key={index} className={`p-3 lg:p-4 rounded-lg ${metric.bgColor}`}>
                    <div className="text-xs lg:text-sm font-medium text-gray-700 mb-1">{metric.label}</div>
                    <div className={`text-xl lg:text-3xl font-bold ${metric.textColor}`}>{metric.value}</div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
          )}

          {/* Date Range Based Analytics */}
          {showAnalytics && (
            <Card className="bg-white shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-lg font-semibold text-gray-900">Date Range Based Analytics</CardTitle>
                <p className="text-sm text-gray-600">Date: 02-01-2024 to 10-01-2024 ✏️</p>
              </div>
              <div className="flex items-center space-x-4">
                <div className="flex items-center space-x-2">
                  <Switch 
                    checked={viewGraph} 
                    onCheckedChange={setViewGraph}
                    className="data-[state=checked]:bg-blue-600"
                  />
                  <span className="text-sm text-gray-600">View Graph</span>
                </div>
                <Button variant="ghost" size="sm">
                  <Filter className="w-4 h-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {/* Desktop Table View */}
              <div className="hidden lg:block overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-3 px-4 font-medium text-gray-700">Date :</th>
                      {analyticsData.map((item) => (
                        <th key={item.date} className="text-center py-3 px-4 font-medium text-gray-700 min-w-[120px]">
                          {item.date}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    <tr>
                      <td className="py-3 px-4 font-medium text-gray-700">Total Employees</td>
                      {analyticsData.map((item, index) => (
                        <td key={index} className="text-center py-3 px-4 text-gray-900">{item.totalEmployees}</td>
                      ))}
                    </tr>
                    <tr className="bg-gray-50">
                      <td className="py-3 px-4 font-medium text-gray-700">Present</td>
                      {analyticsData.map((item, index) => (
                        <td key={index} className="text-center py-3 px-4 text-gray-900">{item.present}</td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3 px-4 font-medium text-gray-700">On Duty</td>
                      {analyticsData.map((item, index) => (
                        <td key={index} className="text-center py-3 px-4 text-gray-900">{item.onDuty}</td>
                      ))}
                    </tr>
                    <tr className="bg-gray-50">
                      <td className="py-3 px-4 font-medium text-gray-700">Work from Home</td>
                      {analyticsData.map((item, index) => (
                        <td key={index} className="text-center py-3 px-4 text-gray-900">{item.workFromHome}</td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3 px-4 font-medium text-gray-700">Absent</td>
                      {analyticsData.map((item, index) => (
                        <td key={index} className="text-center py-3 px-4 text-gray-900">{item.absent}</td>
                      ))}
                    </tr>
                    <tr className="bg-gray-50">
                      <td className="py-3 px-4 font-medium text-gray-700">Leave</td>
                      {analyticsData.map((item, index) => (
                        <td key={index} className="text-center py-3 px-4 text-gray-900">{item.leave}</td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3 px-4 font-medium text-gray-700">Missed Clock-out</td>
                      {analyticsData.map((item, index) => (
                        <td key={index} className="text-center py-3 px-4 text-gray-900">03</td>
                      ))}
                    </tr>
                    <tr className="bg-gray-50">
                      <td className="py-3 px-4 font-medium text-gray-700">Overtime</td>
                      {analyticsData.map((item, index) => (
                        <td key={index} className="text-center py-3 px-4 text-gray-900">20</td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
              
              {/* Mobile Card View */}
              <div className="lg:hidden space-y-4">
                {analyticsData.map((item, index) => (
                  <div key={index} className="bg-gray-50 rounded-lg p-4">
                    <h4 className="font-semibold text-gray-900 mb-3">{item.date}</h4>
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Total:</span>
                        <span className="font-medium">{item.totalEmployees}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Present:</span>
                        <span className="font-medium">{item.present}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">On Duty:</span>
                        <span className="font-medium">{item.onDuty}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">WFH:</span>
                        <span className="font-medium">{item.workFromHome}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Absent:</span>
                        <span className="font-medium">{item.absent}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Leave:</span>
                        <span className="font-medium">{item.leave}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
          )}

          {/* Bottom Dashboard Sections */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-6">
            
            {/* Recording Mode Clock-ins */}
            <Card className="bg-white shadow-sm">
              <CardHeader>
                <CardTitle className="text-lg font-semibold text-gray-900">Recording Mode (Clock-ins)</CardTitle>
                <p className="text-sm text-gray-600">Date: 02-01-2024 to 10-01-2024 ✏️</p>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-3 lg:gap-4">
                  <div className="bg-green-200 p-3 lg:p-4 rounded-lg text-center">
                    <div className="text-xs lg:text-sm font-medium text-gray-700 mb-1">Biometric</div>
                    <div className="text-2xl lg:text-3xl font-bold text-green-800">60</div>
                  </div>
                  <div className="bg-blue-200 p-3 lg:p-4 rounded-lg text-center">
                    <div className="text-xs lg:text-sm font-medium text-gray-700 mb-1">Mobile App</div>
                    <div className="text-2xl lg:text-3xl font-bold text-blue-800">25</div>
                  </div>
                  <div className="bg-gray-200 p-3 lg:p-4 rounded-lg text-center">
                    <div className="text-xs lg:text-sm font-medium text-gray-700 mb-1">QR Code</div>
                    <div className="text-2xl lg:text-3xl font-bold text-gray-800">10</div>
                  </div>
                  <div className="bg-pink-200 p-3 lg:p-4 rounded-lg text-center">
                    <div className="text-xs lg:text-sm font-medium text-gray-700 mb-1">Web Clock-in</div>
                    <div className="text-2xl lg:text-3xl font-bold text-pink-800">20</div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Exception Summary */}
            <Card className="bg-white shadow-sm">
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-lg font-semibold text-gray-900">Exception Summary</CardTitle>
                  <p className="text-sm text-gray-600">Date: 02-01-2024 to 10-01-2024 ✏️</p>
                </div>
                <div className="text-sm">
                  <span className="text-gray-600">Select Exception/Rule:</span>
                  <select className="ml-2 text-blue-600 bg-transparent border-none text-sm">
                    <option>Rule 1 - Lorem ipsum dolor sit</option>
                  </select>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="text-sm font-medium text-gray-700">Employee Name</div>
                    <div className="text-sm font-medium text-gray-700">Count</div>
                  </div>
                  <div className="flex items-center justify-between py-2 border-b border-gray-100">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center text-white text-xs">
                        MK
                      </div>
                      <div>
                        <div className="text-sm font-medium">Michael Knight (ID:2736)</div>
                      </div>
                    </div>
                    <div className="text-sm font-medium">15</div>
                  </div>
                  <div className="flex items-center justify-between py-2 border-b border-gray-100">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center text-white text-xs">
                        RG
                      </div>
                      <div>
                        <div className="text-sm font-medium">Ross Geller (ID:2738)</div>
                      </div>
                    </div>
                    <div className="text-sm font-medium">10</div>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 bg-purple-500 rounded-full flex items-center justify-center text-white text-xs">
                        JR
                      </div>
                      <div>
                        <div className="text-sm font-medium">John Ranger (ID:2736)</div>
                      </div>
                    </div>
                    <div className="text-sm font-medium">08</div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Analytics and Quick Actions */}
            <div className="space-y-6">
              {/* Analytics Chart */}
              <Card className="bg-white shadow-sm">
                <CardHeader>
                  <CardTitle className="text-lg font-semibold text-gray-900">Analytics</CardTitle>
                  <p className="text-sm text-gray-600">Date: 02-01-2024 to 10-01-2024 ✏️</p>
                  <select className="text-sm text-blue-600 bg-transparent border border-gray-300 rounded px-2 py-1">
                    <option>% Attendance</option>
                  </select>
                </CardHeader>
                <CardContent className="flex justify-center">
                  <div className="relative">
                    <svg width="120" height="120" className="transform -rotate-90">
                      <circle
                        cx="60"
                        cy="60"
                        r="50"
                        fill="none"
                        stroke="#e5e7eb"
                        strokeWidth="8"
                      />
                      <circle
                        cx="60"
                        cy="60"
                        r="50"
                        fill="none"
                        stroke="#3b82f6"
                        strokeWidth="8"
                        strokeDasharray={`${45 * 3.14159} ${(100 - 45) * 3.14159}`}
                        strokeLinecap="round"
                      />
                      <circle
                        cx="60"
                        cy="60"
                        r="50"
                        fill="none"
                        stroke="#ec4899"
                        strokeWidth="8"
                        strokeDasharray={`${10 * 3.14159} ${(100 - 10) * 3.14159}`}
                        strokeDashoffset={`${-45 * 3.14159}`}
                        strokeLinecap="round"
                      />
                      <circle
                        cx="60"
                        cy="60"
                        r="50"
                        fill="none"
                        stroke="#8b5cf6"
                        strokeWidth="8"
                        strokeDasharray={`${45 * 3.14159} ${(100 - 45) * 3.14159}`}
                        strokeDashoffset={`${-(45 + 10) * 3.14159}`}
                        strokeLinecap="round"
                      />
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="text-center">
                        <div className="text-2xl font-bold text-blue-600">45%</div>
                      </div>
                    </div>
                  </div>
                </CardContent>
                <div className="px-6 pb-4">
                  <div className="flex items-center justify-center space-x-4 text-sm">
                    <div className="flex items-center">
                      <div className="w-3 h-3 bg-blue-500 rounded-full mr-2"></div>
                      <span>Present</span>
                    </div>
                    <div className="flex items-center">
                      <div className="w-3 h-3 bg-pink-500 rounded-full mr-2"></div>
                      <span>Leave</span>
                    </div>
                    <div className="flex items-center">
                      <div className="w-3 h-3 bg-purple-500 rounded-full mr-2"></div>
                      <span>Absent</span>
                    </div>
                  </div>
                </div>
              </Card>

              {/* Quick Actions */}
              <Card className="bg-white shadow-sm">
                <CardHeader>
                  <CardTitle className="text-lg font-semibold text-gray-900">Quick Actions</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center justify-between py-2">
                    <span className="text-sm">Approve Attendance (05)</span>
                    <Button variant="link" className="text-blue-600 text-sm p-0">View</Button>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <span className="text-sm">Regularize Attendance (06)</span>
                    <Button variant="link" className="text-blue-600 text-sm p-0">View</Button>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <span className="text-sm">Attendance Marking</span>
                    <Button variant="link" className="text-blue-600 text-sm p-0">View</Button>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <span className="text-sm">Missed Logouts</span>
                    <Button variant="link" className="text-blue-600 text-sm p-0">View</Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>

        </div>
      </main>

      {/* Calendar View Modal */}
      <CalendarViewModal 
        isOpen={isCalendarModalOpen} 
        onClose={() => setIsCalendarModalOpen(false)} 
      />

      {/* Manage Widgets Modal */}
      {isManageModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-96 max-h-96 overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Manage Dashboard Widgets</h3>
              <button 
                onClick={() => setIsManageModalOpen(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                ✕
              </button>
            </div>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm">Today's Attendance</span>
                <input 
                  type="checkbox" 
                  checked={showTodaysAttendance}
                  onChange={(e) => setShowTodaysAttendance(e.target.checked)}
                  className="rounded border-gray-300"
                />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm">Organization Employees</span>
                <input 
                  type="checkbox" 
                  checked={showEmployeeData}
                  onChange={(e) => setShowEmployeeData(e.target.checked)}
                  className="rounded border-gray-300"
                />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm">Past Data</span>
                <input 
                  type="checkbox" 
                  checked={showPastData}
                  onChange={(e) => setShowPastData(e.target.checked)}
                  className="rounded border-gray-300"
                />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm">Date Range Analytics</span>
                <input 
                  type="checkbox" 
                  checked={showAnalytics}
                  onChange={(e) => setShowAnalytics(e.target.checked)}
                  className="rounded border-gray-300"
                />
              </div>
            </div>
            <div className="mt-6 flex justify-end">
              <button 
                onClick={() => setIsManageModalOpen(false)}
                className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}