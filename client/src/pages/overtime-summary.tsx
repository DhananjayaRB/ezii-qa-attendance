import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, Calendar, ChevronDown } from "lucide-react";

export default function OvertimeSummary() {
  const [payPeriod, setPayPeriod] = useState("Apr 2024");
  const [cutOffDate, setCutOffDate] = useState("02-02-2024");

  const overtimeData = [
    {
      id: 1,
      employee: {
        name: "Michael Knight",
        avatar: "/api/placeholder/32/32"
      },
      date: "02-02-2024",
      overtimeHours: "3 Hrs",
      status: "Approve"
    },
    {
      id: 2,
      employee: {
        name: "Michael Knight",
        avatar: "/api/placeholder/32/32"
      },
      date: "02-02-2024",
      overtimeHours: "0 Hrs",
      status: "Approve"
    },
    {
      id: 3,
      employee: {
        name: "Michael Knight",
        avatar: "/api/placeholder/32/32"
      },
      date: "02-02-2024",
      overtimeHours: "4 Hrs",
      status: "Rejected"
    },
    {
      id: 4,
      employee: {
        name: "Michael Knight",
        avatar: "/api/placeholder/32/32"
      },
      date: "02-02-2024",
      overtimeHours: "2 Hrs",
      status: "Approve"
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
              Overtime Summary
            </h1>
            <p className="text-sm text-gray-500 mt-1">Employee Overtime Summary</p>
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
            <Button className="bg-blue-600 hover:bg-blue-700 text-white">
              Approve Selected
            </Button>
            <Button variant="outline" className="border-red-600 text-red-600 hover:bg-red-50">
              Reject Selected
            </Button>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-600">Select Pay Period</span>
              <Select value={payPeriod} onValueChange={setPayPeriod}>
                <SelectTrigger className="w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Apr 2024">Apr 2024</SelectItem>
                  <SelectItem value="Mar 2024">Mar 2024</SelectItem>
                  <SelectItem value="Feb 2024">Feb 2024</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-600">Cut-Off Date</span>
              <div className="relative">
                <Input
                  type="date"
                  value={cutOffDate}
                  onChange={(e) => setCutOffDate(e.target.value)}
                  className="w-40"
                />
                <Calendar className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4 pointer-events-none" />
              </div>
            </div>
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
                    <th className="text-left py-4 px-6 text-sm font-medium text-gray-700">Date</th>
                    <th className="text-left py-4 px-6 text-sm font-medium text-gray-700">Overtime Hours</th>
                    <th className="text-left py-4 px-6 text-sm font-medium text-gray-700">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {overtimeData.map((record) => (
                    <tr key={record.id} className="hover:bg-gray-50">
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <Checkbox id={`overtime-${record.id}`} />
                          <img
                            src={record.employee.avatar}
                            alt={record.employee.name}
                            className="w-8 h-8 rounded-full object-cover"
                          />
                          <span className="font-medium text-gray-900">{record.employee.name}</span>
                        </div>
                      </td>
                      <td className="py-4 px-6 text-sm text-gray-900">{record.date}</td>
                      <td className="py-4 px-6">
                        <Input
                          value={record.overtimeHours}
                          readOnly
                          className="w-20 text-sm"
                        />
                      </td>
                      <td className="py-4 px-6">
                        <Select defaultValue={record.status}>
                          <SelectTrigger className={`w-32 ${
                            record.status === "Rejected" 
                              ? "border-red-200 text-red-600" 
                              : "border-blue-200 text-blue-600"
                          }`}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Approve">Approve</SelectItem>
                            <SelectItem value="Rejected">Rejected</SelectItem>
                            <SelectItem value="Pending">Pending</SelectItem>
                          </SelectContent>
                        </Select>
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
      </div>
    </div>
  );
}