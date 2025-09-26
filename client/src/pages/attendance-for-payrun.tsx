import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Search, Calendar, Download, Edit } from "lucide-react";

export default function AttendanceForPayrun() {
  const [payPeriod, setPayPeriod] = useState("Jan 2024");
  const [startDate, setStartDate] = useState("14-02-2024");
  const [endDate, setEndDate] = useState("14-02-2024");
  const [activeTab, setActiveTab] = useState("Approved");

  const tabs = [
    { name: "Approved", count: "05" },
    { name: "Unapproved", count: "03" }
  ];

  const attendanceData = [
    {
      id: 1,
      employee: {
        name: "Michael Knight",
        avatar: "/api/placeholder/32/32"
      },
      attendanceSummary: {
        present: 16,
        absent: 3,
        positiveOvertime: 50
      },
      totalDays: 31,
      workingDays: 21,
      nonWorkingDays: 5,
      leaveDays: 2,
      absentLopDays: 3
    },
    {
      id: 2,
      employee: {
        name: "Michael Knight",
        avatar: "/api/placeholder/32/32"
      },
      attendanceSummary: {
        present: 15,
        absent: 3,
        negative: 30
      },
      totalDays: 1,
      workingDays: 10,
      nonWorkingDays: 1,
      leaveDays: 1,
      absentLopDays: 3
    },
    {
      id: 3,
      employee: {
        name: "Michael Knight",
        avatar: "/api/placeholder/32/32"
      },
      attendanceSummary: {
        present: 16,
        absent: 3,
        negative: 60
      },
      totalDays: 2,
      workingDays: 14,
      nonWorkingDays: 2,
      leaveDays: 2,
      absentLopDays: 3
    },
    {
      id: 4,
      employee: {
        name: "Michael Knight",
        avatar: "/api/placeholder/32/32"
      },
      attendanceSummary: {
        present: 16,
        absent: 3,
        negativeOvertime: 80
      },
      totalDays: 1,
      workingDays: 20,
      nonWorkingDays: 1,
      leaveDays: 1,
      absentLopDays: 3
    }
  ];

  return (
    <div className="flex-1 overflow-y-auto bg-[#F8F9FB]">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-8 py-6">
        <div className="flex items-center justify-between max-w-7xl">
          <div>
            <h1 className="text-2xl font-semibold text-gray-900 flex items-center gap-3">
              <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center">
                <Calendar className="w-3 h-3 text-blue-600" />
              </div>
              Attendance For Payrun
            </h1>
            <p className="text-sm text-gray-500 mt-1">Review/Manage Employee Attendance</p>
          </div>
        </div>
      </div>

      <div className="p-8 max-w-7xl">
        {/* Controls */}
        <div className="mb-6 flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                placeholder="Search"
                className="pl-10 w-64"
              />
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-600">Select Pay Period</span>
              <Select value={payPeriod} onValueChange={setPayPeriod}>
                <SelectTrigger className="w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Jan 2024">Jan 2024</SelectItem>
                  <SelectItem value="Feb 2024">Feb 2024</SelectItem>
                  <SelectItem value="Mar 2024">Mar 2024</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-600">Start Date</span>
              <div className="relative">
                <Input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-40"
                />
                <Calendar className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4 pointer-events-none" />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-600">End Date</span>
              <div className="relative">
                <Input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-40"
                />
                <Calendar className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4 pointer-events-none" />
              </div>
            </div>
          </div>
        </div>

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

        {/* Table */}
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="text-left py-4 px-6 text-sm font-medium text-gray-700">Employee Name</th>
                    <th className="text-left py-4 px-6 text-sm font-medium text-gray-700">Attendance Summary</th>
                    <th className="text-left py-4 px-6 text-sm font-medium text-gray-700">Total Days</th>
                    <th className="text-left py-4 px-6 text-sm font-medium text-gray-700">Working Days</th>
                    <th className="text-left py-4 px-6 text-sm font-medium text-gray-700">Non Working Days</th>
                    <th className="text-left py-4 px-6 text-sm font-medium text-gray-700">Leave Days</th>
                    <th className="text-left py-4 px-6 text-sm font-medium text-gray-700">Absent/LOP Days</th>
                    <th className="text-left py-4 px-6 text-sm font-medium text-gray-700">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {attendanceData.map((record) => (
                    <tr key={record.id} className="hover:bg-gray-50">
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <Checkbox id={`payrun-${record.id}`} />
                          <img
                            src={record.employee.avatar}
                            alt={record.employee.name}
                            className="w-8 h-8 rounded-full object-cover"
                          />
                          <span className="font-medium text-gray-900">{record.employee.name}</span>
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <div className="space-y-1">
                          <div className="text-sm">
                            <span className="font-medium">{record.attendanceSummary.present} Present</span>
                            <span className="text-red-600 ml-2">{record.attendanceSummary.absent} Absent</span>
                          </div>
                          <div className="text-sm">
                            {record.attendanceSummary.positiveOvertime && (
                              <span className="text-green-600">{record.attendanceSummary.positiveOvertime} Positive</span>
                            )}
                            {record.attendanceSummary.negative && (
                              <span className="text-red-600">{record.attendanceSummary.negative} Negative</span>
                            )}
                            {record.attendanceSummary.negativeOvertime && (
                              <span className="text-red-600">{record.attendanceSummary.negativeOvertime} Hrs</span>
                            )}
                          </div>
                          <div className="text-xs text-gray-500">
                            {record.attendanceSummary.positiveOvertime && "Overtime 50 Hrs"}
                            {record.attendanceSummary.negativeOvertime && "Overtime 80 Hrs"}
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-6 text-sm text-gray-900">{record.totalDays} Days</td>
                      <td className="py-4 px-6 text-sm text-gray-900">{record.workingDays} Days</td>
                      <td className="py-4 px-6 text-sm text-gray-900">{record.nonWorkingDays} Days</td>
                      <td className="py-4 px-6 text-sm text-gray-900">{record.leaveDays} Days</td>
                      <td className="py-4 px-6 text-sm text-gray-900">{record.absentLopDays} Days</td>
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-2">
                          <Button variant="ghost" size="sm" className="text-gray-600 hover:text-gray-900">
                            <Download className="w-4 h-4" />
                          </Button>
                          <Button variant="ghost" size="sm" className="text-gray-600 hover:text-gray-900">
                            <Edit className="w-4 h-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between px-6 py-4 bg-gray-50 border-t border-gray-200">
              <div className="text-sm text-gray-500">
                Show Per Page: -1
              </div>
              <div className="flex items-center gap-4">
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
                <Button className="bg-blue-600 hover:bg-blue-700 text-white">
                  Re - Submit
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}