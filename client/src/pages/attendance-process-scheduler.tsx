import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Search, FileDown, Plus, Edit, Trash2, Filter, ArrowLeft } from "lucide-react";
import SchedulerCreateModal from "@/components/scheduler-create-modal";
import RecordingModeDeleteModal from "@/components/recording-mode-delete-modal";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "@/hooks/use-toast";

interface AttendanceScheduler {
  id: number;
  name: string;
  type: string;
  frequency: number;
  dayOfWeek?: string[];
  slots: Array<{
    hour: number;
    minute: number;
    period: string;
  }>;
  optionalCheckbox: boolean;
}

export default function AttendanceProcessScheduler() {
  const [activeTab, setActiveTab] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<AttendanceScheduler | null>(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deletingItem, setDeletingItem] = useState<AttendanceScheduler | null>(null);
  const [selectedItems, setSelectedItems] = useState<Set<number>>(new Set());
  const [selectAll, setSelectAll] = useState(false);
  const { orgAuth } = useAuth();
  const queryClient = useQueryClient();
  const [, navigate] = useLocation();

  // Fetch attendance schedulers from API
  const { data: schedulerData = [], isLoading } = useQuery({
    queryKey: ["/api/attendance-process-scheduler"],
    retry: false,
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      const { apiRequest } = await import("@/lib/queryClient");
      const response = await apiRequest("DELETE", `/api/attendance-process-scheduler/${id}`);
      if (!response.ok) {
        throw new Error(`Failed to delete scheduler: ${response.statusText}`);
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/attendance-process-scheduler"] });
      queryClient.refetchQueries({ queryKey: ["/api/attendance-process-scheduler"] });
      toast({
        title: "Success",
        description: "Scheduler deleted successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete scheduler",
        variant: "destructive",
      });
    },
  });

  // Use real data from API
  const displayData = schedulerData as AttendanceScheduler[];

  // Get unique types for dynamic tabs (Daily, Weekly)
  const uniqueTypes = [...new Set(displayData.map(item => item.type))].sort();
  const totalCount = displayData.length;

  // Create tabs dynamically based on scheduler types
  const tabs = [
    { id: "all", label: `ALL (${String(totalCount).padStart(2, '0')})`, count: totalCount },
    ...uniqueTypes.map(type => {
      const count = displayData.filter(item => item.type === type).length;
      return {
        id: type.toLowerCase(),
        label: `${type} (${String(count).padStart(2, '0')})`,
        count: count,
        type: type
      };
    })
  ];

  const filteredData = displayData.filter((item) => {
    if (!searchQuery) return true; // Show all if no search term
    
    const searchTerm = searchQuery.toLowerCase();
    
    // Debug logging for the problematic row
    if (item.name === "Test Weekly Dup" && (searchTerm === "2" || searchTerm === "da")) {
      const dayOfWeekMatch = item.dayOfWeek && item.dayOfWeek.some(day => day.toLowerCase().includes(searchTerm));
      console.log(`🔍 FOUND THE ISSUE - "${item.name}" matching "${searchTerm}":`, {
        dayOfWeek: item.dayOfWeek,
        dayOfWeekMatch: dayOfWeekMatch,
        whichDayMatches: item.dayOfWeek?.filter(day => day.toLowerCase().includes(searchTerm))
      });
    }
    
    const matchesSearch = (
      // Name search - partial match
      item.name.toLowerCase().includes(searchTerm) ||
      // Type search - partial match
      item.type.toLowerCase().includes(searchTerm) ||
      // Frequency search - exact match only
      item.frequency.toString() === searchTerm ||
      // Days of week search - only match if searching for actual day names, not partial matches
      (item.dayOfWeek && searchTerm.length > 2 && item.dayOfWeek.some(day => day.toLowerCase().includes(searchTerm))) ||
      // Time slots search - prevent single digit matches in time slots
      (searchTerm.length > 1 && item.slots.some(slot => {
        const timeStr = `${slot.hour}:${slot.minute.toString().padStart(2, '0')} ${slot.period}`;
        return timeStr.toLowerCase().includes(searchTerm);
      })) ||
      // Provisional attendance search
      (item.optionalCheckbox ? 'enabled' : 'disabled').includes(searchTerm) ||
      (item.optionalCheckbox ? 'yes' : 'no').includes(searchTerm)
    );
    
    const matchesTab = activeTab === "all" || 
      tabs.find(tab => tab.id === activeTab)?.type === item.type;
    return matchesSearch && matchesTab;
  });

  // Excel export function
  const exportToExcel = () => {
    if (selectedItems.size === 0) {
      toast({
        title: "No items selected",
        description: "Please select at least one scheduler to export",
        variant: "destructive",
      });
      return;
    }

    const selectedData = filteredData.filter(item => selectedItems.has(item.id));
    
    // Create CSV content
    const headers = ['Name', 'Type', 'Frequency', 'Days of Week', 'Time Slots', 'Provisional Attendance'];
    const csvContent = [
      headers.join(','),
      ...selectedData.map(item => [
        `"${item.name}"`,
        item.type,
        item.frequency,
        `"${(item.dayOfWeek || []).join('; ')}"`,
        `"${item.slots.map(slot => `${slot.hour}:${slot.minute.toString().padStart(2, '0')} ${slot.period}`).join('; ')}"`,
        item.optionalCheckbox ? 'Yes' : 'No'
      ].join(','))
    ].join('\n');

    // Download CSV file
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `attendance-schedulers-${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    window.URL.revokeObjectURL(url);

    toast({
      title: "Export completed",
      description: `Exported ${selectedData.length} schedulers to Excel`,
    });
  };

  // Handle select all functionality
  const handleSelectAll = (checked: boolean) => {
    setSelectAll(checked);
    if (checked) {
      setSelectedItems(new Set(filteredData.map(item => item.id)));
    } else {
      setSelectedItems(new Set());
    }
  };

  // Handle individual row selection
  const handleRowSelect = (id: number, checked: boolean) => {
    const newSelected = new Set(selectedItems);
    if (checked) {
      newSelected.add(id);
    } else {
      newSelected.delete(id);
    }
    setSelectedItems(newSelected);
    setSelectAll(newSelected.size === filteredData.length && filteredData.length > 0);
  };

  return (
    <div className="space-y-4 sm:space-y-6 px-4 sm:px-0">
      {/* Header matching RESOLVE design */}
      <div className="flex flex-col space-y-4">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate("/configuration")}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-900"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">Back to Configuration</span>
            <span className="sm:hidden">Back</span>
          </Button>
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-semibold text-gray-900">Attendance Process Scheduler</h1>
            <p className="text-sm text-gray-600 mt-1">
              Set clock-in/out frequency for employees
            </p>
          </div>
          <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
            <Button
              variant="outline"
              size="sm"
              onClick={exportToExcel}
              disabled={selectedItems.size === 0}
              className="flex items-center gap-2 text-gray-600 border-gray-300 disabled:opacity-50"
            >
              <FileDown className="h-4 w-4" />
              <span className="hidden sm:inline">Export ({selectedItems.size})</span>
              <span className="sm:hidden">Export</span>
            </Button>
            <Button
              onClick={() => setIsCreateModalOpen(true)}
              size="sm"
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white"
            >
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">Create</span>
            </Button>
          </div>
        </div>

        {/* Dynamic tabs based on scheduler types */}
        <div className="flex items-center gap-4 sm:gap-6 border-b border-gray-200 overflow-x-auto">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`pb-2 px-1 font-medium text-sm transition-colors duration-200 border-b-2 whitespace-nowrap ${
                activeTab === tab.id
                  ? "text-blue-600 border-blue-600"
                  : "text-gray-500 border-transparent hover:text-gray-700"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Search controls */}
        <div className="flex items-center">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search schedulers..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 w-full"
            />
          </div>
        </div>
      </div>

      {/* Table matching RESOLVE design */}
      <div className="bg-white rounded-lg border border-gray-200">
        <div className="overflow-x-auto">
          {isLoading ? (
            <div className="text-center py-8 sm:py-12 px-4">
              <div className="text-gray-500">Loading...</div>
            </div>
          ) : filteredData.length === 0 ? (
            <div className="text-center py-8 sm:py-12 px-4">
              <div className="text-gray-500 text-base sm:text-lg mb-2">
                No schedulers found
              </div>
              <p className="text-gray-400 text-sm">
                {searchQuery
                  ? `No results found for "${searchQuery}" in ${activeTab === "all" ? "all schedulers" : activeTab + " schedulers"}`
                  : `No ${activeTab === "all" ? "schedulers" : activeTab + " schedulers"} available yet`}
              </p>
            </div>
          ) : (
            <>
              {/* Desktop Table View */}
              <div className="hidden lg:block">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200 bg-gray-50">
                      <th className="px-3 xl:px-6 py-3 text-left">
                        <Checkbox 
                          checked={selectAll}
                          onCheckedChange={handleSelectAll}
                        />
                      </th>
                      <th className="px-3 xl:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Name
                      </th>
                      <th className="px-3 xl:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Type
                      </th>
                      <th className="px-3 xl:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider hidden xl:table-cell">
                        Frequency
                      </th>
                      <th className="px-3 xl:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider hidden xl:table-cell">
                        Time Slots
                      </th>
                      <th className="px-3 xl:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Status
                      </th>
                      <th className="px-3 xl:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {filteredData.map((item) => (
                      <tr key={item.id} className="hover:bg-gray-50">
                        <td className="px-3 xl:px-6 py-4">
                          <Checkbox 
                            checked={selectedItems.has(item.id)}
                            onCheckedChange={(checked) => handleRowSelect(item.id, checked as boolean)}
                          />
                        </td>
                        <td className="px-3 xl:px-6 py-4">
                          <div>
                            <div className="text-sm font-medium text-gray-900">{item.name}</div>
                            <div className="text-xs text-gray-500 xl:hidden">{item.frequency}</div>
                          </div>
                        </td>
                        <td className="px-3 xl:px-6 py-4 text-sm text-gray-500">
                          <span className={`px-2 py-1 rounded-full text-xs ${
                            item.type === 'Daily' 
                              ? 'bg-green-100 text-green-800' 
                              : 'bg-blue-100 text-blue-800'
                          }`}>
                            {item.type}
                          </span>
                        </td>
                        <td className="px-3 xl:px-6 py-4 text-sm text-gray-500 hidden xl:table-cell">
                          {item.frequency}
                        </td>
                        <td className="px-3 xl:px-6 py-4 text-sm text-gray-500 hidden xl:table-cell">
                          {item.slots && item.slots.length > 0 
                            ? `${item.slots.length} slot${item.slots.length > 1 ? 's' : ''}`
                            : 'No slots'
                          }
                        </td>
                        <td className="px-3 xl:px-6 py-4 text-sm">
                          <span className={`px-2 py-1 rounded-full text-xs ${
                            item.optionalCheckbox
                              ? 'bg-green-100 text-green-800'
                              : 'bg-gray-100 text-gray-800'
                          }`}>
                            {item.optionalCheckbox ? 'Enabled' : 'Disabled'}
                          </span>
                        </td>
                        <td className="px-3 xl:px-6 py-4 text-sm text-gray-500">
                          <div className="flex gap-2">
                            <button 
                              onClick={() => setEditingItem(item)}
                              className="text-blue-600 hover:text-blue-900"
                              title="Edit"
                            >
                              <Edit className="h-4 w-4" />
                            </button>
                            <button 
                              onClick={() => {
                                setDeletingItem(item);
                                setIsDeleteModalOpen(true);
                              }}
                              className="text-red-600 hover:text-red-900"
                              title="Delete"
                              disabled={deleteMutation.isPending}
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile and Tablet Card View */}
              <div className="lg:hidden">
                <div className="space-y-4 p-4">
                  {filteredData.map((item) => (
                    <div key={item.id} className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <Checkbox 
                            checked={selectedItems.has(item.id)}
                            onCheckedChange={(checked) => handleRowSelect(item.id, checked as boolean)}
                          />
                          <div>
                            <h3 className="text-sm font-medium text-gray-900">{item.name}</h3>
                            <div className="flex items-center gap-2 mt-1">
                              <span className={`px-2 py-1 rounded-full text-xs ${
                                item.type === 'Daily' 
                                  ? 'bg-green-100 text-green-800' 
                                  : 'bg-blue-100 text-blue-800'
                              }`}>
                                {item.type}
                              </span>
                              <span className={`px-2 py-1 rounded-full text-xs ${
                                item.optionalCheckbox
                                  ? 'bg-green-100 text-green-800'
                                  : 'bg-gray-100 text-gray-800'
                              }`}>
                                {item.optionalCheckbox ? 'Enabled' : 'Disabled'}
                              </span>
                            </div>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <button 
                            onClick={() => setEditingItem(item)}
                            className="text-blue-600 hover:text-blue-900"
                            title="Edit"
                          >
                            <Edit className="h-4 w-4" />
                          </button>
                          <button 
                            onClick={() => {
                              setDeletingItem(item);
                              setIsDeleteModalOpen(true);
                            }}
                            className="text-red-600 hover:text-red-900"
                            title="Delete"
                            disabled={deleteMutation.isPending}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                      <div className="space-y-2 text-xs">
                        <div>
                          <span className="text-gray-500">Frequency:</span>{" "}
                          <span className="text-gray-700">{item.frequency}</span>
                        </div>
                        <div>
                          <span className="text-gray-500">Time Slots:</span>{" "}
                          <span className="text-gray-700">
                            {item.slots && item.slots.length > 0 
                              ? `${item.slots.length} slot${item.slots.length > 1 ? 's' : ''}`
                              : 'No slots'
                            }
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer with data count */}
        <div className="px-6 py-3 border-t border-gray-200 bg-gray-50">
          <div className="text-sm text-gray-500">
            Total Schedulers: {String(filteredData.length).padStart(2, '0')}
          </div>
        </div>
      </div>

      {/* Create/Edit Modal */}
      <SchedulerCreateModal 
        isOpen={isCreateModalOpen || !!editingItem}
        onClose={() => {
          setIsCreateModalOpen(false);
          setEditingItem(null);
        }}
        editingItem={editingItem}
      />

      {/* Delete Confirmation Modal */}
      {deletingItem && (
        <RecordingModeDeleteModal
          isOpen={isDeleteModalOpen}
          onClose={() => {
            setIsDeleteModalOpen(false);
            setDeletingItem(null);
          }}
          item={{
            category: "Scheduler",
            type: deletingItem.name,
            subType: [`Type: ${deletingItem.type}`, `Frequency: ${deletingItem.frequency}`]
          }}
          onConfirm={() => {
            deleteMutation.mutate(deletingItem.id);
            setIsDeleteModalOpen(false);
            setDeletingItem(null);
          }}
          isDeleting={deleteMutation.isPending}
        />
      )}
    </div>
  );
}