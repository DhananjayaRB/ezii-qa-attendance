import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Search, Plus, Edit, Trash2 } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { FrameworkCreationWizard } from "@/components/framework-creation-wizard";

interface Framework {
  id: number;
  name: string;
  effectiveFrom: string;
  effectiveTo: string;
  workPattern: string;
  workSchedule: string;
  workingMethod: string;
  recordingMode: string;
  whoRecords: string;
  communication: string;
  assignedTo: string[];
  reportingManager: string;
  shiftType: string;
  publishedOn: string;
  status: 'Draft' | 'Sent for Approval' | 'Assign Employees' | 'Published' | 'Expired';
  employeeCount: number;
  shifts: string[];
}

export default function AttendanceFramework() {
  const [searchTerm, setSearchTerm] = useState("");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const { toast } = useToast();

  // Fetch frameworks from API  
  const { data: frameworksData = [], isLoading, error } = useQuery({
    queryKey: ["/api/frameworks"],
    retry: false,
  });

  // Use the authentic framework data from the system - ensure it's an array
  const frameworks: Framework[] = Array.isArray(frameworksData) ? frameworksData : [];

  // Get status badge styling
  const getStatusBadge = (status: Framework['status']) => {
    const statusStyles = {
      'Draft': 'bg-gray-100 text-gray-800',
      'Sent for Approval': 'bg-yellow-100 text-yellow-800',
      'Assign Employees': 'bg-blue-100 text-blue-800',
      'Published': 'bg-green-100 text-green-800',
      'Expired': 'bg-red-100 text-red-800'
    };
    return statusStyles[status] || 'bg-gray-100 text-gray-800';
  };

  // Filter frameworks
  const filteredFrameworks = frameworks.filter(framework =>
    framework.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Button handlers
  const handleCreateFramework = () => {
    setShowCreateModal(true);
    toast({
      title: "Framework Creation",
      description: "Opening framework creation wizard...",
    });
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      {/* Header matching RESOLVE design */}
      <div className="flex flex-col space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-6 h-6 bg-blue-600 rounded-full flex items-center justify-center">
                <span className="text-white text-xs font-bold">A</span>
              </div>
              <h1 className="text-xl font-semibold text-gray-900">Attendance Framework</h1>
            </div>
            <p className="text-sm text-gray-600">
              Configure and Manage Comprehensive Attendance Policies with Ease
            </p>
          </div>
          <Button
            onClick={handleCreateFramework}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white"
          >
            <Plus className="h-4 w-4" />
            Create Framework
          </Button>
        </div>

        {/* Controls matching RESOLVE design */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-6">
            {/* Calendar Year */}
            <div className="text-sm">
              <span className="font-medium text-gray-700">Calendar Year:</span>
              <span className="text-blue-600 ml-2">01 - January - 2024 to 31 - December - 2024</span>
            </div>

            {/* Shift Type */}
            <div className="text-sm">
              <span className="font-medium text-gray-700">Shift Type:</span>
              <span className="text-gray-600 ml-2">Multiple (3)</span>
            </div>

            {/* Status Counts */}
            <div className="flex items-center gap-4">
              <div className="text-sm">
                <span className="font-medium text-blue-600">Published (01)</span>
              </div>
              <div className="text-sm">
                <span className="font-medium text-gray-600">Draft (02)</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="Search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 w-64"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Framework List - Horizontal Layout */}
      <div className="space-y-4">
        {filteredFrameworks.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500 text-lg">No frameworks found</p>
            <p className="text-gray-400">Create your first attendance framework</p>
          </div>
        ) : (
          filteredFrameworks.map((framework) => {
            return (
              <Card key={framework.id} className="hover:shadow-lg transition-shadow duration-200">
                <CardContent className="p-6">
                  {/* Header with Name, Status and Actions */}
                  <div className="flex items-start justify-between mb-6">
                    <div className="flex items-center gap-4">
                      <h3 className="text-xl font-semibold text-gray-900">{framework.name}</h3>
                      <Badge className={`${getStatusBadge(framework.status)} text-xs`}>
                        {framework.status}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-sm text-gray-600">
                        <span className="font-medium">Effective from:</span> {framework.effectiveFrom} <span className="font-medium">to</span> {framework.effectiveTo}
                      </div>
                      <div className="flex gap-2">
                        <Button variant="ghost" size="sm" className="text-blue-600 hover:bg-blue-50">
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="sm" className="text-red-600 hover:bg-red-50">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>

                  {/* Main Content Grid */}
                  <div className="grid grid-cols-3 gap-8">
                    {/* Left Column */}
                    <div className="space-y-4">
                      <div>
                        <span className="font-medium text-gray-700">Work Pattern:</span>
                        <div className="text-gray-600 mt-1">{framework.workPattern}</div>
                      </div>
                      <div>
                        <span className="font-medium text-gray-700">Recording Mode:</span>
                        <div className="text-gray-600 mt-1">{framework.recordingMode}</div>
                      </div>
                      <div>
                        <span className="font-medium text-gray-700">Assigned to ({framework.employeeCount}):</span>
                        <div className="flex items-center gap-2 mt-2">
                          <div className="flex -space-x-2">
                            {framework.assignedTo.slice(0, 5).map((name, index) => (
                              <div 
                                key={index}
                                className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center text-white text-xs font-medium border-2 border-white"
                              >
                                {name.charAt(0)}
                              </div>
                            ))}
                            {framework.assignedTo.length > 5 && (
                              <div className="w-8 h-8 rounded-full bg-gray-400 flex items-center justify-center text-white text-xs font-medium border-2 border-white">
                                +{framework.assignedTo.length - 5}
                              </div>
                            )}
                          </div>
                          <span className="text-gray-600">{framework.assignedTo[0]}</span>
                        </div>
                      </div>
                    </div>

                    {/* Middle Column */}
                    <div className="space-y-4">
                      <div>
                        <span className="font-medium text-gray-700">Work Schedule:</span>
                        <div className="text-gray-600 mt-1">{framework.workSchedule}</div>
                      </div>
                      <div>
                        <span className="font-medium text-gray-700">Who Records:</span>
                        <div className="text-gray-600 mt-1">{framework.whoRecords}</div>
                      </div>
                      <div>
                        <span className="font-medium text-gray-700">Reporting Manager (02):</span>
                        <div className="flex items-center gap-2 mt-2">
                          <div className="w-8 h-8 rounded-full bg-gray-500 flex items-center justify-center text-white text-xs font-medium">
                            M
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Right Column */}
                    <div className="space-y-4">
                      <div>
                        <span className="font-medium text-gray-700">Working Method:</span>
                        <div className="text-gray-600 mt-1">{framework.workingMethod}</div>
                      </div>
                      <div>
                        <span className="font-medium text-gray-700">Communication:</span>
                        <div className="text-gray-600 mt-1">{framework.communication}</div>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-medium text-gray-700">{framework.shiftType}</div>
                        {framework.publishedOn && (
                          <div className="text-xs text-gray-500 mt-1">
                            <span className="font-medium">Published on:</span> {framework.publishedOn}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>

      {/* Framework Creation Wizard */}
      {showCreateModal && (
        <FrameworkCreationWizard 
          onClose={() => setShowCreateModal(false)} 
        />
      )}
    </div>
  );
}