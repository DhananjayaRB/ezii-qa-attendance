import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Search, Filter, Calendar, Eye } from "lucide-react";

export default function ProvisionalAttendanceData() {
  const [startDateTime, setStartDateTime] = useState("14-02-2024, 08:00 PM");
  const [endDateTime, setEndDateTime] = useState("14-02-2024, 08:00 PM");

  const attendanceData = [
    {
      id: 1,
      empNo: "2343",
      employee: {
        name: "Michael Knight",
        avatar: "/api/placeholder/32/32"
      },
      date: "13-02-2024",
      clockIn: "9:00 AM",
      clockOut: "6:00 PM",
      breakTime: "1.5 Hrs",
      totalHours: "7.5 Hrs",
      status: "Present"
    },
    {
      id: 2,
      empNo: "2345",
      employee: {
        name: "Ross Geller",
        avatar: "/api/placeholder/32/32"
      },
      date: "13-02-2024",
      clockIn: "10:00 AM",
      clockOut: "3:30 PM",
      breakTime: "1.0 Hrs",
      totalHours: "4.5 Hrs",
      status: "Half Day"
    },
    {
      id: 3,
      empNo: "2346",
      employee: {
        name: "Joey",
        avatar: "/api/placeholder/32/32"
      },
      date: "13-02-2024",
      clockIn: "-",
      clockOut: "-",
      breakTime: "-",
      totalHours: "-",
      status: "Absent"
    }
  ];

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "Present":
        return <Badge className="bg-green-100 text-green-800 border-green-200">{status}</Badge>;
      case "Half Day":
        return <Badge className="bg-yellow-100 text-yellow-800 border-yellow-200">{status}</Badge>;
      case "Absent":
        return <Badge className="bg-red-100 text-red-800 border-red-200">{status}</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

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
              Provisional Attendance Data
            </h1>
            <p className="text-sm text-gray-500 mt-1">Unprocessed Attendance Data for Verification</p>
          </div>
        </div>
      </div>

      <div className="p-4 lg:p-8 max-w-7xl">
        {/* Controls */}
        <div className="mb-6 space-y-4">
          {/* Search and Filter */}
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                placeholder="Search by Emp No or Employee Name"
                className="pl-10 w-full"
              />
            </div>
            <Button variant="outline" className="border-blue-600 text-blue-600 hover:bg-blue-50 w-full sm:w-auto">
              <Filter className="w-4 h-4 mr-2" />
              Filter
            </Button>
          </div>

          {/* Date Range Controls */}
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2">
              <span className="text-sm text-gray-600 min-w-0 shrink-0">Start Date and Time</span>
              <Input
                value={startDateTime}
                onChange={(e) => setStartDateTime(e.target.value)}
                className="w-full sm:w-52"
              />
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center gap-2">
              <span className="text-sm text-gray-600 min-w-0 shrink-0">End Date and Time</span>
              <Input
                value={endDateTime}
                onChange={(e) => setEndDateTime(e.target.value)}
                className="w-full sm:w-52"
              />
            </div>
          </div>
        </div>

        {/* Desktop Table */}
        <Card className="hidden lg:block">
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="text-left py-4 px-6 text-sm font-medium text-gray-700">Emp No</th>
                    <th className="text-left py-4 px-6 text-sm font-medium text-gray-700">Employee Name</th>
                    <th className="text-left py-4 px-6 text-sm font-medium text-gray-700">Date</th>
                    <th className="text-left py-4 px-6 text-sm font-medium text-gray-700">Clock In</th>
                    <th className="text-left py-4 px-6 text-sm font-medium text-gray-700">Clock Out</th>
                    <th className="text-left py-4 px-6 text-sm font-medium text-gray-700">Break Time</th>
                    <th className="text-left py-4 px-6 text-sm font-medium text-gray-700">Total Hours</th>
                    <th className="text-left py-4 px-6 text-sm font-medium text-gray-700">Status</th>
                    <th className="text-left py-4 px-6 text-sm font-medium text-gray-700">Logs</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {attendanceData.map((record) => (
                    <tr key={record.id} className="hover:bg-gray-50">
                      <td className="py-4 px-6 text-sm text-gray-900">{record.empNo}</td>
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <img
                            src={record.employee.avatar}
                            alt={record.employee.name}
                            className="w-8 h-8 rounded-full object-cover"
                          />
                          <span className="font-medium text-gray-900">{record.employee.name}</span>
                        </div>
                      </td>
                      <td className="py-4 px-6 text-sm text-gray-900">{record.date}</td>
                      <td className="py-4 px-6 text-sm text-gray-900">{record.clockIn}</td>
                      <td className="py-4 px-6 text-sm text-gray-900">{record.clockOut}</td>
                      <td className="py-4 px-6 text-sm text-gray-900">{record.breakTime}</td>
                      <td className="py-4 px-6 text-sm text-gray-900">{record.totalHours}</td>
                      <td className="py-4 px-6">
                        {getStatusBadge(record.status)}
                      </td>
                      <td className="py-4 px-6">
                        <Button variant="ghost" size="sm" className="text-blue-600 hover:bg-blue-50">
                          <Eye className="w-4 h-4 mr-1" />
                          View
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Footer */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between px-6 py-4 bg-gray-50 border-t border-gray-200 gap-4">
              <div className="text-sm text-gray-500">
                Data Shown <span className="font-medium">Feb 12, 2024, 12:30 AM IST</span> to <span className="font-medium">Feb 13, 2024, 12:30 PM IST</span>
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                <div className="text-sm text-gray-500">
                  Process data before: <span className="font-medium">Feb 20, 2024, 5:00 PM IST</span>
                </div>
                <Button className="bg-blue-600 hover:bg-blue-700 text-white">
                  Process Data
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
                  <img
                    src={record.employee.avatar}
                    alt={record.employee.name}
                    className="w-10 h-10 rounded-full object-cover"
                  />
                  <div>
                    <div className="font-medium text-gray-900 text-sm">{record.employee.name}</div>
                    <div className="text-xs text-gray-500">#{record.empNo}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {getStatusBadge(record.status)}
                  <Button variant="ghost" size="sm" className="text-blue-600 hover:bg-blue-50 h-8 w-8 p-0">
                    <Eye className="w-4 h-4" />
                  </Button>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-gray-500">Date:</span>
                  <div className="font-medium">{record.date}</div>
                </div>
                <div>
                  <span className="text-gray-500">Clock In:</span>
                  <div className="font-medium">{record.clockIn}</div>
                </div>
                <div>
                  <span className="text-gray-500">Clock Out:</span>
                  <div className="font-medium">{record.clockOut}</div>
                </div>
                <div>
                  <span className="text-gray-500">Break:</span>
                  <div className="font-medium">{record.breakTime}</div>
                </div>
                <div className="col-span-2">
                  <span className="text-gray-500">Total Hours:</span>
                  <div className="font-medium">{record.totalHours}</div>
                </div>
              </div>
            </Card>
          ))}

          {/* Mobile Footer */}
          <div className="bg-gray-50 p-4 rounded-lg border space-y-3">
            <div className="text-xs text-gray-500 text-center">
              Data Shown <span className="font-medium">Feb 12, 2024, 12:30 AM IST</span> to <span className="font-medium">Feb 13, 2024, 12:30 PM IST</span>
            </div>
            <div className="text-xs text-gray-500 text-center">
              Process data before: <span className="font-medium">Feb 20, 2024, 5:00 PM IST</span>
            </div>
            <Button className="bg-blue-600 hover:bg-blue-700 text-white w-full">
              Process Data
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}