import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Search, Plus, Edit, Trash2 } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { FrameworkCreationWizard } from "@/components/framework-creation-wizard";
import { apiRequest } from "@/lib/queryClient";
import { useCalendarYear } from "@/hooks/useCalendarYear";
import { format } from "date-fns";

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
  assignedEmployeeIds: string[];
  reportingManager: string;
  shiftType: string;
  publishedOn: string;
  status: 'Draft' | 'Sent for Approval' | 'Assign Employees' | 'Published' | 'Expired';
  employeeCount: number;
  shifts: string[];
}

export default function AttendanceFramework() {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<'Published' | 'Draft'>('Published');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingFramework, setEditingFramework] = useState<Framework | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // Fetch calendar year from core module (same as Set Period & Shift)
  const { data: calendarYear, isLoading: isCalendarLoading } = useCalendarYear();

  // Fetch frameworks from API  
  const { data: frameworksData = [], isLoading, error } = useQuery({
    queryKey: ["/api/frameworks"],
    retry: false,
  });

  // Use the authentic framework data from the system - ensure it's an array
  const frameworks: Framework[] = Array.isArray(frameworksData) ? frameworksData : [];

  // Helper function to format dates to DD-MMM-YYYY
  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'Not specified';
    try {
      const date = new Date(dateString);
      return format(date, 'dd-MMM-yyyy');
    } catch (error) {
      return dateString; // Return original if formatting fails
    }
  };

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      const { apiRequest } = await import("@/lib/queryClient");
      const response = await apiRequest("DELETE", `/api/frameworks/${id}`, null);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/frameworks"] });
      toast({
        title: "Success",
        description: "Framework deleted successfully",
      });
      setDeleteConfirmId(null);
    },
    onError: () => {
      toast({
        title: "Error", 
        description: "Failed to delete framework",
        variant: "destructive",
      });
    },
  });

  // Handle confirm delete
  const confirmDelete = () => {
    if (deleteConfirmId) {
      deleteMutation.mutate(deleteConfirmId);
    }
  };

  // Get status badge styling
  const getStatusBadge = (status: Framework['status']) => {
    const statusStyles = {
      'Draft': 'bg-gray-100 text-gray-800',
      'draft': 'bg-gray-100 text-gray-800',
      'Sent for Approval': 'bg-yellow-100 text-yellow-800',
      'Assign Employees': 'bg-blue-100 text-blue-800',
      'Published': 'bg-green-100 text-green-800',
      'published': 'bg-green-100 text-green-800',
      'Expired': 'bg-red-100 text-red-800'
    };
    return statusStyles[status] || 'bg-gray-100 text-gray-800';
  };

  // Filter frameworks by search term and status
  const filteredFrameworks = frameworks.filter(framework => {
    const searchLower = searchTerm.toLowerCase();
    const matchesSearch = searchTerm === "" || 
      framework.name.toLowerCase().includes(searchLower) ||
      framework.status.toLowerCase().includes(searchLower) ||
      framework.effectiveFrom.toLowerCase().includes(searchLower) ||
      framework.effectiveTo.toLowerCase().includes(searchLower) ||
      (framework.workPattern && framework.workPattern.toLowerCase().includes(searchLower)) ||
      (framework.recordingMode && framework.recordingMode.toLowerCase().includes(searchLower)) ||
      (framework.breakType && framework.breakType.toLowerCase().includes(searchLower)) ||
      (framework.shifts && framework.shifts.some(shift => shift.toLowerCase().includes(searchLower)));
    
    return matchesSearch && framework.status.toLowerCase() === statusFilter.toLowerCase();
  });

  // Button handlers
  const handleCreateFramework = () => {
    setShowCreateModal(true);
    toast({
      title: "Framework Creation",
      description: "Opening framework creation wizard...",
    });
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4 lg:p-6">
      {/* Header matching RESOLVE design */}
      <div className="flex flex-col space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-6 h-6 bg-blue-600 rounded-full flex items-center justify-center">
                <span className="text-white text-xs font-bold">A</span>
              </div>
              <h1 className="text-lg lg:text-xl font-semibold text-gray-900">Attendance Framework</h1>
            </div>
            <p className="text-sm text-gray-600">
              Configure and Manage Comprehensive Attendance Policies with Ease
            </p>
          </div>
          <Button
            onClick={handleCreateFramework}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white w-full lg:w-auto"
          >
            <Plus className="h-4 w-4" />
            Create Framework
          </Button>
        </div>

        {/* Controls matching RESOLVE design */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 lg:gap-6">
            {/* Calendar Year */}
            <div className="text-sm">
              <span className="font-medium text-gray-700">Calendar Year:</span>
              {isCalendarLoading ? (
                <span className="text-gray-400 ml-2 text-xs lg:text-sm">Loading...</span>
              ) : calendarYear?.data ? (
                <span className="text-blue-600 ml-2 text-xs lg:text-sm">
                  {calendarYear.data.startDate} to {calendarYear.data.endDate}
                </span>
              ) : (
                <span className="text-gray-400 ml-2 text-xs lg:text-sm">01-Jan-2025 to 31-Dec-2025</span>
              )}
            </div>

            {/* Status Filters */}
            <div className="flex items-center gap-4">
              <button
                onClick={() => setStatusFilter('Published')}
                className={`text-sm font-medium transition-colors ${
                  statusFilter === 'Published' 
                    ? 'text-blue-600 border-b-2 border-blue-600 pb-1' 
                    : 'text-gray-600 hover:text-blue-600'
                }`}
              >
                Published ({frameworks.filter(f => f.status.toLowerCase() === 'published').length})
              </button>
              <button
                onClick={() => setStatusFilter('Draft')}
                className={`text-sm font-medium transition-colors ${
                  statusFilter === 'Draft' 
                    ? 'text-blue-600 border-b-2 border-blue-600 pb-1' 
                    : 'text-gray-600 hover:text-blue-600'
                }`}
              >
                Draft ({frameworks.filter(f => f.status.toLowerCase() === 'draft').length})
              </button>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="Search frameworks..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 w-full lg:w-64"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Spacing after controls */}
      <div className="pb-4"></div>

      {/* Framework List - Responsive Layout */}
      <div className="space-y-4">
        {isLoading ? (
          <div className="text-center py-12">
            <p className="text-gray-500 text-lg">Loading frameworks...</p>
          </div>
        ) : error ? (
          <div className="text-center py-12">
            <p className="text-red-500 text-lg">Error loading frameworks</p>
          </div>
        ) : filteredFrameworks.length === 0 ? (
          <div className="text-center py-12">
            <div className="max-w-md mx-auto">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Plus className="h-8 w-8 text-gray-400" />
              </div>
              <p className="text-gray-500 text-lg font-medium mb-2">
                No {statusFilter.toLowerCase()} frameworks found
              </p>
              <p className="text-gray-400 mb-6">
                {statusFilter === 'Published' 
                  ? 'No published attendance frameworks available. Create and publish your first framework.'
                  : 'No draft frameworks available. Create a new framework to get started.'
                }
              </p>
              <Button
                onClick={handleCreateFramework}
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                <Plus className="h-4 w-4 mr-2" />
                Create Your First Framework
              </Button>
            </div>
          </div>
        ) : (
          filteredFrameworks.map((framework) => {
            return (
              <Card key={framework.id} className="hover:shadow-lg transition-shadow duration-200">
                <CardContent className="p-4 lg:p-6">
                  {/* Header with Name, Status and Actions */}
                  <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 mb-4">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
                      <h3 className="text-lg font-semibold text-gray-900">{framework.name}</h3>
                      <Badge className={`${getStatusBadge(framework.status)} text-xs w-fit`}>
                        {framework.status.charAt(0).toUpperCase() + framework.status.slice(1)}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-sm text-gray-600">
                        <span className="font-medium">Period:</span> {formatDate(framework.effectiveDate)} to {formatDate(framework.endDate)}
                      </div>
                      <div className="flex gap-2">
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="text-blue-600 hover:bg-blue-50"
                          onClick={() => setEditingFramework(framework)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="text-red-600 hover:bg-red-50"
                          onClick={() => setDeleteConfirmId(framework.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>

                  {/* Compact Summary Grid */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
                    <div>
                      <span className="font-medium text-gray-700">Shift:</span>
                      <div className="text-gray-600 mt-1">{framework.shiftName || 'Not specified'}</div>
                    </div>
                    <div>
                      <span className="font-medium text-gray-700">Working Methods:</span>
                      <div className="text-gray-600 mt-1">
                        {framework.selectedWorkingMethods?.length || framework.workingMethodIds?.length ? 
                          `${framework.selectedWorkingMethods?.length || framework.workingMethodIds?.length} selected` : 'None'}
                      </div>
                    </div>
                    <div>
                      <span className="font-medium text-gray-700">Recording Modes:</span>
                      <div className="text-gray-600 mt-1">
                        {framework.recordingModes?.length ? `${framework.recordingModes.length} modes` : 'None'}
                      </div>
                    </div>
                    <div>
                      <span className="font-medium text-gray-700">Employees:</span>
                      <div className="text-gray-600 mt-1">
                        {(() => {
                          if (framework.assignmentMode === 'attribute' && framework.selectedAttributes?.length) {
                            const attr = framework.selectedAttributes[0];
                            const attrText = attr.attributeType ? `${attr.attributeType}${attr.attributeValue ? `: ${attr.attributeValue}` : ''}` : 'Attribute-based';
                            return `${attrText} (${framework.employeeCount || 0})`;
                          } else {
                            return `${framework.employeeCount || 0} employees`;
                          }
                        })()}
                      </div>
                    </div>
                  </div>

                  {/* Additional Details Row */}
                  {(framework.businessHours || framework.attendanceScheduler || true) && (
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-sm mt-4 pt-4 border-t border-gray-100">
                      {framework.businessHours && (
                        <div>
                          <span className="font-medium text-gray-700">Business Hours:</span>
                          <div className="text-gray-600 mt-1">{framework.businessHours}</div>
                        </div>
                      )}
                      <div>
                        <span className="font-medium text-gray-700">Breaks:</span>
                        <div className="text-gray-600 mt-1">
                          {framework.breaks?.length ? `${framework.breaks.length} configured` : '0 configured'}
                        </div>
                      </div>
                      {framework.attendanceScheduler && (
                        <div>
                          <span className="font-medium text-gray-700">Process Scheduler:</span>
                          <div className="text-gray-600 mt-1">{framework.attendanceScheduler}</div>
                        </div>
                      )}
                    </div>
                  )}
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

      {/* Edit Framework Wizard */}
      {editingFramework && (
        <FrameworkCreationWizard 
          onClose={() => setEditingFramework(null)}
          editingFramework={editingFramework}
          onSave={(updatedFramework: any) => {
            // Handle framework update
            setEditingFramework(null);
            toast({
              title: "Success",
              description: "Framework updated successfully",
            });
          }}
        />
      )}

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteConfirmId} onOpenChange={() => setDeleteConfirmId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Framework</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this framework? This action cannot be undone.
              {deleteConfirmId && (
                <div className="mt-2 font-medium">
                  Framework: {frameworks.find(f => f.id === deleteConfirmId)?.name}
                </div>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setDeleteConfirmId(null)}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction 
              onClick={confirmDelete}
              className="bg-red-600 hover:bg-red-700"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}