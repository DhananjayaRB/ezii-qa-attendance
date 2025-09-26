import { useState } from "react";
import { Calendar, Download, Filter, Search, ChevronRight, Clock, Users, MapPin, AlertTriangle, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import Header from "@/components/layout/header";

export default function Reports() {
  const [selectedReport, setSelectedReport] = useState<string | null>("Check In / Check Out");
  const [dateRange, setDateRange] = useState("This Month");
  const [searchTerm, setSearchTerm] = useState("");

  const reportCategories = [
    {
      title: "Check In / Check Out",
      icon: Clock,
      description: "Employee check-in and check-out records",
      color: "bg-blue-500"
    },
    {
      title: "Man Hours",
      icon: TrendingUp,
      description: "Track working hours and productivity",
      color: "bg-green-500"
    },
    {
      title: "Attendance Register",
      icon: Users,
      description: "Complete attendance register view",
      color: "bg-purple-500"
    },
    {
      title: "Attendance Log",
      icon: Clock,
      description: "Detailed attendance logs and history",
      color: "bg-orange-500"
    },
    {
      title: "Attendance Control",
      icon: AlertTriangle,
      description: "Monitor attendance compliance",
      color: "bg-red-500"
    },
    {
      title: "Attendance WorkSpot",
      icon: MapPin,
      description: "Location-based attendance tracking",
      color: "bg-teal-500"
    },
    {
      title: "Attendance Exception",
      icon: AlertTriangle,
      description: "Track attendance anomalies",
      color: "bg-yellow-500"
    },
    {
      title: "Attendance Distance Travelled",
      icon: MapPin,
      description: "Employee movement and distance reports",
      color: "bg-indigo-500"
    },
    {
      title: "Modification Attendance",
      icon: Clock,
      description: "Attendance modification history",
      color: "bg-pink-500"
    },
    {
      title: "Attendance Break",
      icon: Clock,
      description: "Break time analysis and reports",
      color: "bg-cyan-500"
    },
    {
      title: "Employee Exception",
      icon: Users,
      description: "Employee-specific exception reports",
      color: "bg-rose-500"
    },
    {
      title: "Attendance Movement",
      icon: TrendingUp,
      description: "Track attendance patterns and trends",
      color: "bg-emerald-500"
    },
    {
      title: "Attendance Business Hrs",
      icon: Clock,
      description: "Business hours compliance reports",
      color: "bg-violet-500"
    },
    {
      title: "Attendance Mode Access",
      icon: Users,
      description: "Access mode usage statistics",
      color: "bg-lime-500"
    },
    {
      title: "Api Usage",
      icon: TrendingUp,
      description: "API usage analytics and metrics",
      color: "bg-slate-500"
    },
    {
      title: "Absenteeism",
      icon: AlertTriangle,
      description: "Employee absenteeism analysis",
      color: "bg-amber-500"
    }
  ];

  const sampleReportData = [
    {
      employee: "John Doe",
      department: "Engineering",
      checkIn: "09:15 AM",
      checkOut: "06:30 PM",
      totalHours: "9h 15m",
      status: "Present",
      location: "Bangalore Office"
    },
    {
      employee: "Jane Smith",
      department: "HR",
      checkIn: "09:00 AM",
      checkOut: "05:45 PM",
      totalHours: "8h 45m",
      status: "Present",
      location: "Delhi Office"
    },
    {
      employee: "Mike Johnson",
      department: "Finance",
      checkIn: "09:30 AM",
      checkOut: "06:15 PM",
      totalHours: "8h 45m",
      status: "Late",
      location: "Mumbai Office"
    },
    {
      employee: "Sarah Wilson",
      department: "Marketing",
      checkIn: "--",
      checkOut: "--",
      totalHours: "--",
      status: "Absent",
      location: "--"
    }
  ];

  const getStatusColor = (status: string) => {
    switch (status) {
      case "Present": return "bg-green-100 text-green-800";
      case "Late": return "bg-yellow-100 text-yellow-800";
      case "Absent": return "bg-red-100 text-red-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  const renderReportContent = () => {
    if (!selectedReport) {
      return (
        <div className="text-center py-12">
          <Users className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-gray-900 mb-2">Select a Report</h3>
          <p className="text-gray-600">Choose a report type from the menu to view detailed analytics</p>
        </div>
      );
    }

    return (
      <div className="space-y-6">
        {/* Report Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">{selectedReport}</h2>
            <p className="text-gray-600 mt-1">Comprehensive attendance analytics and insights</p>
          </div>
          <div className="flex items-center space-x-3">
            <Button variant="outline" className="flex items-center space-x-2">
              <Filter className="w-4 h-4" />
              <span>Filter</span>
            </Button>
            <Button className="bg-blue-600 hover:bg-blue-700 flex items-center space-x-2">
              <Download className="w-4 h-4" />
              <span>Export</span>
            </Button>
          </div>
        </div>

        {/* Filters Row */}
        <div className="flex items-center space-x-4 bg-gray-50 p-4 rounded-lg">
          <div className="flex items-center space-x-2">
            <Calendar className="w-4 h-4 text-gray-500" />
            <select className="border border-gray-300 rounded-md px-3 py-2 text-sm">
              <option>This Month</option>
              <option>Last Month</option>
              <option>This Quarter</option>
              <option>Custom Range</option>
            </select>
          </div>
          <div className="flex items-center space-x-2">
            <Users className="w-4 h-4 text-gray-500" />
            <select className="border border-gray-300 rounded-md px-3 py-2 text-sm">
              <option>All Departments</option>
              <option>Engineering</option>
              <option>HR</option>
              <option>Finance</option>
              <option>Marketing</option>
            </select>
          </div>
          <div className="flex items-center space-x-2">
            <MapPin className="w-4 h-4 text-gray-500" />
            <select className="border border-gray-300 rounded-md px-3 py-2 text-sm">
              <option>All Locations</option>
              <option>Bangalore Office</option>
              <option>Delhi Office</option>
              <option>Mumbai Office</option>
            </select>
          </div>
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <Input
              type="text"
              placeholder="Search employees..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Total Employees</p>
                  <p className="text-2xl font-bold text-gray-900">156</p>
                </div>
                <Users className="w-8 h-8 text-blue-500" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Present Today</p>
                  <p className="text-2xl font-bold text-green-600">142</p>
                </div>
                <Clock className="w-8 h-8 text-green-500" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Late Arrivals</p>
                  <p className="text-2xl font-bold text-yellow-600">8</p>
                </div>
                <AlertTriangle className="w-8 h-8 text-yellow-500" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Absent</p>
                  <p className="text-2xl font-bold text-red-600">6</p>
                </div>
                <AlertTriangle className="w-8 h-8 text-red-500" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Data Table */}
        <Card>
          <CardHeader>
            <CardTitle>Attendance Records</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-3 px-4 font-medium text-gray-700">Employee</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-700">Department</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-700">Check In</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-700">Check Out</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-700">Total Hours</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-700">Status</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-700">Location</th>
                  </tr>
                </thead>
                <tbody>
                  {sampleReportData.map((record, index) => (
                    <tr key={index} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="py-3 px-4 font-medium text-gray-900">{record.employee}</td>
                      <td className="py-3 px-4 text-gray-600">{record.department}</td>
                      <td className="py-3 px-4 text-gray-600">{record.checkIn}</td>
                      <td className="py-3 px-4 text-gray-600">{record.checkOut}</td>
                      <td className="py-3 px-4 text-gray-600">{record.totalHours}</td>
                      <td className="py-3 px-4">
                        <Badge className={getStatusColor(record.status)}>
                          {record.status}
                        </Badge>
                      </td>
                      <td className="py-3 px-4 text-gray-600">{record.location}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  };

  return (
    <div className="flex-1 flex flex-col bg-gray-50">
      <Header 
        title="Reports" 
        subtitle="Comprehensive attendance analytics and insights" 
      />
      
      <main className="flex-1 p-6">
        <div className="max-w-7xl mx-auto">
          <Card className="bg-white shadow-sm">
            <CardContent className="p-6">
              {renderReportContent()}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}