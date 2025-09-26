import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Link } from "wouter";
import { 
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Search,
  Filter,
  Download,
  ArrowLeft,
  LayoutDashboard
} from "lucide-react";

export default function CheckInOut() {
  const [searchTerm, setSearchTerm] = useState("");
  const [startDate, setStartDate] = useState("02-05-2024");
  const [endDate, setEndDate] = useState("02-05-2024");
  const [selectedPeriod, setSelectedPeriod] = useState("Today");

  // Fetch attendance records
  const { data: attendanceRecords = [] } = useQuery({
    queryKey: ["/api/attendance/records"],
  });

  // Fetch real employee data from RESOLVE API
  const { data: employeeResponse, isLoading: employeesLoading } = useQuery({
    queryKey: ["/api/employees"],
    queryFn: async () => {
      const { fetchEmployeeData } = await import('@/lib/employeeApi');
      return fetchEmployeeData();
    },
    retry: false
  });

  // Transform API employee data to match component structure
  const employees = employeeResponse?.data?.data?.map(emp => ({
    id: parseInt(emp.user_id),
    name: `${emp.first_name} ${emp.middle_name || ''} ${emp.last_name}`.trim(),
    empId: emp.employee_number,
    avatar: "/api/placeholder/32/32",
    totalCheckIn: 0,
    earlyCheckIn: 0,
    onTimeCheckIn: 0,
    lateCheckIn: 0,
    checkInDevice: "Lorem",
    totalCheckOut: 0,
    lateCheckOut: 0,
    onTimeCheckOut: 0,
    earlyCheckOut: 0
  })) || [];

  const reportCategories = [
    { name: "Check In / Check Out", active: true },
    { name: "Mini Hours", active: false },
    { name: "Attendance Register", active: false },
    { name: "Attendance Log", active: false },
    { name: "Attendance Control", active: false },
    { name: "Attendance Workpost", active: false },
    { name: "Attendance Exception", active: false },
    { name: "Attendance Distance Travelled", active: false },
    { name: "Modification Attendance", active: false },
    { name: "Attendance Break", active: false },
    { name: "Employee Location", active: false },
    { name: "Attendance Movement", active: false },
    { name: "Attendance Business Hrs", active: false },
    { name: "Attendance Mode Access", active: false },
    { name: "Ap Usage", active: false },
    { name: "Absenteeism", active: false }
  ];

  return (
    <div className="flex-1 bg-white">
        {/* Header */}
        <div className="bg-white border-b border-gray-200 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center">
              <div className="w-3 h-3 bg-[#4F8EF7] rounded-full"></div>
            </div>
            <div>
              <h1 className="text-xl font-semibold text-gray-900">Check In / Check Out</h1>
              <p className="text-sm text-gray-500">Placeholder for test</p>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="p-6">
          {/* Date Range and Period Selection */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-4">
              <div>
                <label className="text-sm text-gray-600 block mb-1">Start Date</label>
                <Input
                  type="text"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-32 h-9 text-sm"
                />
              </div>
              <div>
                <label className="text-sm text-gray-600 block mb-1">End Date</label>
                <Input
                  type="text"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-32 h-9 text-sm"
                />
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <Button 
                variant={selectedPeriod === "Today" ? "default" : "outline"} 
                size="sm"
                onClick={() => setSelectedPeriod("Today")}
                className="h-9"
              >
                Today
              </Button>
              <Button 
                variant={selectedPeriod === "This Week" ? "default" : "outline"} 
                size="sm"
                onClick={() => setSelectedPeriod("This Week")}
                className="h-9"
              >
                This Week
              </Button>
              <Button 
                variant={selectedPeriod === "This Month" ? "default" : "outline"} 
                size="sm"
                onClick={() => setSelectedPeriod("This Month")}
                className="h-9"
              >
                This Month
              </Button>
            </div>
          </div>

          {/* Search and Filter */}
          <div className="flex items-center justify-between gap-4 mb-6">
            <div className="flex items-center gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  placeholder="Search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 w-64 h-9"
                />
              </div>
              <Button variant="outline" className="flex items-center gap-2 h-9">
                <Filter className="h-4 w-4" />
                Filter
              </Button>
            </div>
            
            <Button variant="outline" className="flex items-center gap-2 h-9">
              <Download className="h-4 w-4" />
              Export
            </Button>
          </div>

          {/* Employee Check In/Out Table */}
          <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50">
                  <TableHead className="text-left p-4 font-medium text-gray-700">Employee Name</TableHead>
                  <TableHead className="text-left p-4 font-medium text-gray-700">Emp#</TableHead>
                  <TableHead className="text-center p-4 font-medium text-gray-700">Total Check In</TableHead>
                  <TableHead className="text-center p-4 font-medium text-gray-700">Early Check In</TableHead>
                  <TableHead className="text-center p-4 font-medium text-gray-700">On Time Check In</TableHead>
                  <TableHead className="text-center p-4 font-medium text-gray-700">Late Check In</TableHead>
                  <TableHead className="text-center p-4 font-medium text-gray-700">Check-In Device</TableHead>
                  <TableHead className="text-center p-4 font-medium text-gray-700">Total Checkout</TableHead>
                  <TableHead className="text-center p-4 font-medium text-gray-700">Late Check Out</TableHead>
                  <TableHead className="text-center p-4 font-medium text-gray-700">On Time Check Out</TableHead>
                  <TableHead className="text-center p-4 font-medium text-gray-700">Early Check Out</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {employees.map((employee: any) => (
                  <TableRow key={employee.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <TableCell className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center">
                          <span className="text-xs font-medium text-gray-600">
                            {employee.name.split(' ').map((n: string) => n[0]).join('')}
                          </span>
                        </div>
                        <span className="font-medium text-gray-900">{employee.name}</span>
                      </div>
                    </TableCell>
                    <TableCell className="p-4 text-gray-700">{employee.empId}</TableCell>
                    <TableCell className="p-4 text-center text-gray-700">{employee.totalCheckIn}</TableCell>
                    <TableCell className="p-4 text-center text-gray-700">{employee.earlyCheckIn}</TableCell>
                    <TableCell className="p-4 text-center text-gray-700">{employee.onTimeCheckIn}</TableCell>
                    <TableCell className="p-4 text-center text-gray-700">{employee.lateCheckIn}</TableCell>
                    <TableCell className="p-4 text-center text-gray-700">{employee.checkInDevice}</TableCell>
                    <TableCell className="p-4 text-center text-gray-700">{employee.totalCheckOut}</TableCell>
                    <TableCell className="p-4 text-center text-gray-700">{employee.lateCheckOut}</TableCell>
                    <TableCell className="p-4 text-center text-gray-700">{employee.onTimeCheckOut}</TableCell>
                    <TableCell className="p-4 text-center text-gray-700">{employee.earlyCheckOut}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
    </div>
  );
}