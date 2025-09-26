import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { 
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { 
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  Search,
  Upload,
  CheckCircle,
  AlertCircle,
  Edit,
  Calendar
} from "lucide-react";

export default function Modifications() {
  const [searchTerm, setSearchTerm] = useState("");
  const [startDate, setStartDate] = useState("02-05-2024");
  const [endDate, setEndDate] = useState("02-05-2024");

  // Fetch attendance records for modifications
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
  const employees = employeeResponse?.data?.data?.map((emp, index) => ({
    id: parseInt(emp.user_id),
    name: `${emp.first_name} ${emp.middle_name || ''} ${emp.last_name}`.trim(),
    designation: emp.designation_name || "Not Specified",
    date: "Fri 30, Aug 2024",
    attendanceMode: "Bio Metric",
    effectiveHours: "8:00 Hrs",
    status: index % 2 === 0 ? "approved" : "pending",
    avatar: "/api/placeholder/32/32"
  })) || [];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-8 py-6">
        <div className="flex items-center justify-between max-w-7xl mx-auto">
          <div>
            <h1 className="text-2xl font-semibold text-gray-900 flex items-center gap-3">
              <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center">
                <div className="w-3 h-3 bg-blue-400 rounded-full"></div>
              </div>
              Modifications & Approvals
            </h1>
            <p className="text-sm text-gray-500 mt-1">Edit and update attendance records</p>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="px-8 py-8">
        <div className="max-w-7xl mx-auto">
          {/* Tabs */}
          <Tabs defaultValue="employees" className="mb-6">
            <TabsList className="grid w-full max-w-md grid-cols-4">
              <TabsTrigger value="employees">Employees (02)</TabsTrigger>
              <TabsTrigger value="regularization">Regularization Requests (01)</TabsTrigger>
              <TabsTrigger value="working-method">Working Method Request (01)</TabsTrigger>
              <TabsTrigger value="holiday">Optional Holiday Request (01)</TabsTrigger>
            </TabsList>

            <TabsContent value="employees" className="space-y-6">
              {/* Search and Filters */}
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-4 flex-1">
                  <div className="relative max-w-md">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                    <Input
                      placeholder="Search"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                  <Button className="bg-blue-600 hover:bg-blue-700">
                    Mark Attendance Selected
                  </Button>
                  <Button variant="outline" className="flex items-center gap-2">
                    <Upload className="h-4 w-4" />
                    Bulk Upload
                  </Button>
                </div>
                
                <div className="flex items-center gap-4">
                  <div>
                    <label className="text-sm text-gray-600 block mb-1">Start Date</label>
                    <Input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="w-40"
                    />
                  </div>
                  <div>
                    <label className="text-sm text-gray-600 block mb-1">End Date</label>
                    <Input
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="w-40"
                    />
                  </div>
                </div>
              </div>

              {/* Attendance Table */}
              <Card>
                <CardContent className="p-0">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-12">
                          <input type="checkbox" className="rounded" />
                        </TableHead>
                        <TableHead>Employee</TableHead>
                        <TableHead>Date</TableHead>
                        <TableHead>Attendance Mode</TableHead>
                        <TableHead>Effective Hours</TableHead>
                        <TableHead>Log</TableHead>
                        <TableHead>Action</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {employees.map((employee: any) => (
                        <TableRow key={employee.id}>
                          <TableCell>
                            <input type="checkbox" className="rounded" />
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <Avatar className="h-8 w-8">
                                <AvatarImage src={employee.avatar} />
                                <AvatarFallback>{employee.name.split(' ').map(n => n[0]).join('')}</AvatarFallback>
                              </Avatar>
                              <div>
                                <div className="font-medium">{employee.name}</div>
                                <div className="text-sm text-gray-500">{employee.designation}</div>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="text-sm">{employee.date}</div>
                          </TableCell>
                          <TableCell>
                            <div className="text-sm">{employee.attendanceMode}</div>
                          </TableCell>
                          <TableCell>
                            <div className="text-sm font-medium">{employee.effectiveHours}</div>
                          </TableCell>
                          <TableCell>
                            {employee.status === "approved" ? (
                              <CheckCircle className="h-5 w-5 text-green-500" />
                            ) : (
                              <AlertCircle className="h-5 w-5 text-orange-500" />
                            )}
                          </TableCell>
                          <TableCell>
                            <Button variant="ghost" size="sm">
                              <Edit className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>

              {/* Pagination */}
              <div className="flex items-center justify-between">
                <div className="text-sm text-gray-500">
                  Show Per page: 1
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm">1</Button>
                  <Button variant="ghost" size="sm">2</Button>
                  <Button variant="ghost" size="sm">3</Button>
                  <Button variant="ghost" size="sm">4</Button>
                  <Button variant="ghost" size="sm">5</Button>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="regularization">
              <div className="text-center py-12 text-gray-500">
                <Calendar className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                <p>No regularization requests found</p>
              </div>
            </TabsContent>

            <TabsContent value="working-method">
              <div className="text-center py-12 text-gray-500">
                <Calendar className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                <p>No working method requests found</p>
              </div>
            </TabsContent>

            <TabsContent value="holiday">
              <div className="text-center py-12 text-gray-500">
                <Calendar className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                <p>No holiday requests found</p>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}