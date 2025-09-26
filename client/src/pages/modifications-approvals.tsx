import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Search, Calendar, Upload, FileText, Check, X, Edit } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

export default function ModificationsApprovals() {
  const [activeTab, setActiveTab] = useState("Employees");
  const [startDate, setStartDate] = useState("02-02-2024");
  const [endDate, setEndDate] = useState("02-03-2024");

  // Fetch real employee data from RESOLVE API
  const { data: employeeResponse, isLoading } = useQuery({
    queryKey: ["/api/employees"],
    queryFn: async () => {
      const { fetchEmployeeData } = await import('@/lib/employeeApi');
      return fetchEmployeeData();
    },
    retry: false
  });

  const tabs = [
    { name: "Employees", count: employeeResponse?.data?.data?.length?.toString().padStart(2, '0') || "00" },
    { name: "Regularization Requests", count: "01" },
    { name: "Working Method Request", count: "01" },
    { name: "Optional Holiday Request", count: "01" }
  ];

  // Transform real employee data for display
  const attendanceData = employeeResponse?.data?.data?.slice(0, 10).map((emp: any, index: number) => ({
    id: index + 1,
    employee: {
      name: emp.user_name,
      designation: emp.designation_name || emp.user_role_name,
      avatar: emp.user_profile || "/api/placeholder/32/32",
      employeeNumber: emp.employee_number
    },
    date: "Fri 30, Aug 2024",
    attendanceMode: "Bio Metric",
    effectiveHours: "8:00 Hrs",
    logStatus: index % 2 === 0 ? "success" : "error",
    isPunctual: index % 3 === 0
  })) || [];

  return (
    <div className="flex-1 overflow-y-auto bg-[#F8F9FB]">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-8 py-6">
        <div className="flex items-center justify-between max-w-7xl">
          <div>
            <h1 className="text-2xl font-semibold text-gray-900 flex items-center gap-3">
              <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center">
                <FileText className="w-3 h-3 text-blue-600" />
              </div>
              Modifications & Approvals
            </h1>
            <p className="text-sm text-gray-500 mt-1">Edit and Update Attendance Records</p>
          </div>
        </div>
      </div>

      <div className="p-8 max-w-7xl">
        {/* Tabs */}
        <div className="mb-6">
          <div className="flex gap-1 bg-gray-100 p-1 rounded-lg w-fit">
            {tabs.map((tab) => (
              <button
                key={tab.name}
                onClick={() => setActiveTab(tab.name)}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-colors flex items-center gap-2 ${
                  activeTab === tab.name
                    ? "bg-white text-gray-900 shadow-sm"
                    : "text-gray-600 hover:text-gray-900"
                }`}
              >
                {tab.name}
                <span className={`px-2 py-1 rounded-full text-xs ${
                  activeTab === tab.name ? "bg-blue-100 text-blue-600" : "bg-gray-200 text-gray-600"
                }`}>
                  {tab.count}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Controls */}
        <div className="mb-6 space-y-4">
          {/* Search and Action Buttons */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                placeholder="Search"
                className="pl-10 w-full"
              />
            </div>
            <div className="flex flex-col sm:flex-row gap-2 sm:gap-4">
              <Button className="bg-blue-600 hover:bg-blue-700 text-white">
                <span className="hidden sm:inline">Mark Attendance Selected</span>
                <span className="sm:hidden">Mark Selected</span>
              </Button>
              <Button variant="outline" className="border-blue-600 text-blue-600 hover:bg-blue-50">
                <Upload className="w-4 h-4 mr-2" />
                <span className="hidden sm:inline">Bulk Upload</span>
                <span className="sm:hidden">Upload</span>
              </Button>
            </div>
          </div>

          {/* Date Range Controls */}
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-600 min-w-0">Start Date</span>
              <div className="relative">
                <Input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full sm:w-40"
                />
                <Calendar className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4 pointer-events-none" />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-600 min-w-0">End Date</span>
              <div className="relative">
                <Input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full sm:w-40"
                />
                <Calendar className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4 pointer-events-none" />
              </div>
            </div>
          </div>
        </div>

        {/* Table - Desktop View */}
        <Card className="hidden lg:block">
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="text-left py-4 px-6 text-sm font-medium text-gray-700">Employee</th>
                    <th className="text-left py-4 px-6 text-sm font-medium text-gray-700">Date</th>
                    <th className="text-left py-4 px-6 text-sm font-medium text-gray-700">Attendance Mode</th>
                    <th className="text-left py-4 px-6 text-sm font-medium text-gray-700">Effective Hours</th>
                    <th className="text-left py-4 px-6 text-sm font-medium text-gray-700">Log</th>
                    <th className="text-left py-4 px-6 text-sm font-medium text-gray-700">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {attendanceData.map((record) => (
                    <tr key={record.id} className="hover:bg-gray-50">
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <Checkbox id={`record-${record.id}`} />
                          <img
                            src={record.employee.avatar}
                            alt={record.employee.name}
                            className="w-8 h-8 rounded-full object-cover"
                          />
                          <div>
                            <div className="font-medium text-gray-900">{record.employee.name}</div>
                            <div className="text-sm text-gray-500">{record.employee.designation}</div>
                            {record.isPunctual && (
                              <div className="text-xs text-green-600">Swipe is punctual</div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-6 text-sm text-gray-900">{record.date}</td>
                      <td className="py-4 px-6 text-sm text-gray-900">{record.attendanceMode}</td>
                      <td className="py-4 px-6 text-sm text-gray-900">{record.effectiveHours}</td>
                      <td className="py-4 px-6">
                        {record.logStatus === "success" ? (
                          <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                            <Check className="w-4 h-4 text-green-600" />
                          </div>
                        ) : (
                          <div className="w-8 h-8 bg-red-100 rounded-full flex items-center justify-center">
                            <X className="w-4 h-4 text-red-600" />
                          </div>
                        )}
                      </td>
                      <td className="py-4 px-6">
                        <Button variant="ghost" size="sm" className="text-gray-600 hover:text-gray-900">
                          <Edit className="w-4 h-4" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex items-center justify-between px-6 py-4 bg-gray-50 border-t border-gray-200">
              <div className="text-sm text-gray-500">
                Show Per page: -1
              </div>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" className="w-8 h-8 p-0 bg-blue-600 text-white border-blue-600">
                  1
                </Button>
                <Button variant="outline" size="sm" className="w-8 h-8 p-0">
                  2
                </Button>
                <Button variant="outline" size="sm" className="w-8 h-8 p-0">
                  3
                </Button>
                <Button variant="outline" size="sm" className="w-8 h-8 p-0">
                  4
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Mobile Card View */}
        <div className="lg:hidden space-y-4">
          {attendanceData.map((record) => (
            <Card key={record.id} className="p-4">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <Checkbox id={`mobile-record-${record.id}`} />
                  <img
                    src={record.employee.avatar}
                    alt={record.employee.name}
                    className="w-10 h-10 rounded-full object-cover"
                  />
                  <div>
                    <div className="font-medium text-gray-900 text-sm">{record.employee.name}</div>
                    <div className="text-xs text-gray-500">{record.employee.designation}</div>
                    {record.isPunctual && (
                      <div className="text-xs text-green-600">Swipe is punctual</div>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {record.logStatus === "success" ? (
                    <div className="w-6 h-6 bg-green-100 rounded-full flex items-center justify-center">
                      <Check className="w-3 h-3 text-green-600" />
                    </div>
                  ) : (
                    <div className="w-6 h-6 bg-red-100 rounded-full flex items-center justify-center">
                      <X className="w-3 h-3 text-red-600" />
                    </div>
                  )}
                  <Button variant="ghost" size="sm" className="text-gray-600 hover:text-gray-900 h-8 w-8 p-0">
                    <Edit className="w-4 h-4" />
                  </Button>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-gray-500">Date:</span>
                  <div className="font-medium">{record.date}</div>
                </div>
                <div>
                  <span className="text-gray-500">Mode:</span>
                  <div className="font-medium">{record.attendanceMode}</div>
                </div>
                <div>
                  <span className="text-gray-500">Hours:</span>
                  <div className="font-medium">{record.effectiveHours}</div>
                </div>
              </div>
            </Card>
          ))}

          {/* Mobile Pagination */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4">
            <div className="text-sm text-gray-500 text-center sm:text-left">
              Show Per page: -1
            </div>
            <div className="flex items-center justify-center gap-2">
              <Button variant="outline" size="sm" className="w-8 h-8 p-0 bg-blue-600 text-white border-blue-600">
                1
              </Button>
              <Button variant="outline" size="sm" className="w-8 h-8 p-0">
                2
              </Button>
              <Button variant="outline" size="sm" className="w-8 h-8 p-0">
                3
              </Button>
              <Button variant="outline" size="sm" className="w-8 h-8 p-0">
                4
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}