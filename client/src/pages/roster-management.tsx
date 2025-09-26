import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Search, Filter, Edit, Plus, Trash, X } from "lucide-react";

export default function RosterManagement() {
  const [showNotification, setShowNotification] = useState(true);

  const rosterData = [
    {
      id: 1,
      employee: {
        name: "Michael Knight",
        designation: "Sr. designer",
        avatar: "/api/placeholder/32/32"
      },
      framework: {
        name: "Framework 1",
        effectiveDate: "02-02-2024",
        endDate: "02-02-2024"
      },
      workingMethod: {
        type: "Hybrid",
        details: "(In Office Mon, Tue)",
        startDate: "02-02-2024",
        endDate: "02-02-2024",
        requestAvailable: true
      }
    },
    {
      id: 2,
      employee: {
        name: "Michael Knight",
        designation: "Sr. designer",
        avatar: "/api/placeholder/32/32"
      },
      framework: {
        name: "Framework 1",
        effectiveDate: "02-02-2024",
        endDate: "05-02-2024"
      },
      workingMethod: {
        type: "Deemed",
        startDate: "02-02-2024",
        endDate: "02-02-2024",
        requestAvailable: true
      }
    },
    {
      id: 3,
      employee: {
        name: "Michael Knight",
        designation: "Sr. designer",
        avatar: "/api/placeholder/32/32"
      },
      framework: {
        name: "Framework 2",
        effectiveDate: "01-02-2024",
        endDate: "05-02-2024"
      },
      workingMethod: {
        type: "Hybrid",
        details: "(In Office Mon, Tue)",
        startDate: "02-02-2024",
        endDate: "02-02-2024",
        requestAvailable: true
      }
    },
    {
      id: 4,
      employee: {
        name: "Michael Knight",
        designation: "Sr. designer",
        avatar: "/api/placeholder/32/32"
      },
      framework: {
        name: "Framework 1",
        effectiveDate: "02-02-2024",
        endDate: "02-02-2024"
      },
      workingMethod: {
        type: "Assign"
      }
    },
    {
      id: 5,
      employee: {
        name: "Michael Knight",
        designation: "Sr. designer",
        avatar: "/api/placeholder/32/32"
      },
      framework: null,
      workingMethod: {
        type: "Assign"
      }
    }
  ];

  const summaryStats = {
    total: 100,
    selected: 0,
    notSelected: 100
  };

  return (
    <div className="flex-1 overflow-y-auto bg-[#F8F9FB]">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-8 py-6">
        <div className="flex items-center justify-between max-w-7xl">
          <div>
            <h1 className="text-2xl font-semibold text-gray-900 flex items-center gap-3">
              <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center">
                <Edit className="w-3 h-3 text-blue-600" />
              </div>
              Roster Management
            </h1>
            <p className="text-sm text-gray-500 mt-1">Manage Employee Rosters</p>
          </div>
        </div>
      </div>

      <div className="p-8 max-w-7xl">
        {/* Notification */}
        {showNotification && (
          <div className="mb-6 bg-blue-50 border border-blue-200 rounded-lg p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="text-blue-600 text-sm font-medium">
                4 employees hasn't been assigned to any framework.
              </div>
              <Button size="sm" variant="outline" className="border-blue-600 text-blue-600 hover:bg-blue-100">
                Notify
              </Button>
            </div>
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={() => setShowNotification(false)}
              className="text-gray-400 hover:text-gray-600"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        )}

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
            <Button variant="outline" className="border-blue-600 text-blue-600 hover:bg-blue-50">
              <Filter className="w-4 h-4 mr-2" />
              Filter
            </Button>
            <Button className="bg-blue-600 hover:bg-blue-700 text-white">
              Bulk Edit
            </Button>
          </div>

          {/* Summary Cards */}
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-600">Total</span>
              <Badge variant="outline" className="bg-blue-600 text-white border-blue-600 px-3 py-1">
                {summaryStats.total}
              </Badge>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-600">Selected</span>
              <Badge variant="outline" className="bg-blue-600 text-white border-blue-600 px-3 py-1">
                {summaryStats.selected}
              </Badge>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-600">Not selected</span>
              <Badge variant="outline" className="bg-blue-600 text-white border-blue-600 px-3 py-1">
                {summaryStats.notSelected}
              </Badge>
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
                    <th className="text-left py-4 px-6 text-sm font-medium text-gray-700">Designation</th>
                    <th className="text-left py-4 px-6 text-sm font-medium text-gray-700">Framework</th>
                    <th className="text-left py-4 px-6 text-sm font-medium text-gray-700">Working Method</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {rosterData.map((record) => (
                    <tr key={record.id} className="hover:bg-gray-50">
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
                      <td className="py-4 px-6 text-sm text-gray-900">{record.employee.designation}</td>
                      <td className="py-4 px-6">
                        {record.framework ? (
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="w-2 h-2 bg-red-500 rounded-full"></span>
                              <span className="text-sm font-medium text-blue-600">{record.framework.name}</span>
                              <div className="flex items-center gap-1">
                                <Button variant="ghost" size="sm" className="h-6 w-6 p-0 text-blue-600 hover:bg-blue-50">
                                  <Plus className="w-3 h-3" />
                                </Button>
                                <Button variant="ghost" size="sm" className="h-6 w-6 p-0 text-gray-600 hover:bg-gray-100">
                                  <Edit className="w-3 h-3" />
                                </Button>
                                <Button variant="ghost" size="sm" className="h-6 w-6 p-0 text-red-600 hover:bg-red-50">
                                  <Trash className="w-3 h-3" />
                                </Button>
                              </div>
                            </div>
                            <div className="text-xs text-gray-500">
                              Effective Date: {record.framework.effectiveDate} End Date: {record.framework.endDate}
                            </div>
                          </div>
                        ) : (
                          <span className="text-gray-400">Assign</span>
                        )}
                      </td>
                      <td className="py-4 px-6">
                        {record.workingMethod.type === "Assign" ? (
                          <span className="text-gray-400">Assign</span>
                        ) : (
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <Badge 
                                variant="outline" 
                                className={`${
                                  record.workingMethod.type === "Hybrid" 
                                    ? "bg-blue-100 text-blue-800 border-blue-200" 
                                    : "bg-gray-100 text-gray-800 border-gray-200"
                                }`}
                              >
                                {record.workingMethod.type}
                              </Badge>
                              {record.workingMethod.details && (
                                <span className="text-xs text-gray-500">{record.workingMethod.details}</span>
                              )}
                              <div className="flex items-center gap-1">
                                <Button variant="ghost" size="sm" className="h-6 w-6 p-0 text-gray-600 hover:bg-gray-100">
                                  <Edit className="w-3 h-3" />
                                </Button>
                                <Button variant="ghost" size="sm" className="h-6 w-6 p-0 text-red-600 hover:bg-red-50">
                                  <Trash className="w-3 h-3" />
                                </Button>
                              </div>
                            </div>
                            <div className="text-xs text-gray-500">
                              Start Date: {record.workingMethod.startDate} End Date: {record.workingMethod.endDate}
                              {record.workingMethod.requestAvailable && (
                                <span className="text-blue-600 ml-2">Request Available</span>
                              )}
                            </div>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}