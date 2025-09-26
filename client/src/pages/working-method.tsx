import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Search, Plus, Edit, Trash2, ArrowLeft, Eye, Download } from "lucide-react";
import CreateWorkingMethodModal from "@/components/working-method-create-modal";
import ViewWorkingMethodModal from "@/components/working-method-view-modal";
import DeleteConfirmationDialog from "@/components/delete-confirmation-dialog";
import { useAuth } from "@/hooks/useAuth";

interface WorkingMethod {
  id: number;
  name: string;
  type: string;
  description: string;
  requiresApproval?: boolean;
  requires_approval?: boolean; // Backend field name
  isActive?: boolean;
  is_active?: boolean; // Backend field name
  hybridConfig?: {
    allowEmployeeChoice: boolean;
    minimumOfficeDays?: number;
    monthlyConfig?: Array<{
      days: string[];
      instances: string[];
      workingType: string;
      comment: string;
    }>;
  };
  hybrid_config?: { // Backend field name
    allowEmployeeChoice: boolean;
    minimumOfficeDays?: number;
    monthlyConfig?: Array<{
      days: string[];
      instances: string[];
      workingType: string;
      comment: string;
    }>;
  };
}

export default function WorkingMethod() {
  const [activeTab, setActiveTab] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<WorkingMethod | null>(null);
  const [viewingItem, setViewingItem] = useState<WorkingMethod | null>(null);
  const [deleteItem, setDeleteItem] = useState<WorkingMethod | null>(null);
  const [selectedItems, setSelectedItems] = useState<Set<number>>(new Set());
  const { orgAuth } = useAuth();
  const queryClient = useQueryClient();
  const [, navigate] = useLocation();

  // Fetch working methods from API
  const { data: workingMethodData = [], isLoading } = useQuery({
    queryKey: ["/api/working-methods"],
    retry: false,
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      const { apiRequest } = await import("@/lib/queryClient");
      const response = await apiRequest("DELETE", `/api/working-methods/${id}`);
      if (!response.ok) {
        throw new Error(`Failed to delete working method: ${response.statusText}`);
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/working-methods"] });
    },
  });

  // Use real data from API
  const displayData = workingMethodData as WorkingMethod[];

  // Get unique types for dynamic tabs
  const uniqueTypes = Array.from(new Set(displayData.map(item => item.type)));
  const totalCount = displayData.length;

  // Create tabs dynamically based on working method types
  const tabs = [
    { id: "all", label: `ALL (${String(totalCount).padStart(2, '0')})`, count: totalCount },
    ...uniqueTypes.map(type => {
      const count = displayData.filter(item => item.type === type).length;
      return {
        id: type.toLowerCase().replace(/\s+/g, '-'),
        label: `${type} (${String(count).padStart(2, '0')})`,
        count: count,
        type: type
      };
    })
  ];

  const filteredData = displayData.filter((item) => {
    const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase());
    const activeTabObj = tabs.find(tab => tab.id === activeTab);
    const matchesTab = activeTab === "all" || 
      (activeTabObj && 'type' in activeTabObj && activeTabObj.type === item.type);
    return matchesSearch && matchesTab;
  });

  // Handle checkbox selection
  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedItems(new Set(filteredData.map(item => item.id)));
    } else {
      setSelectedItems(new Set());
    }
  };

  const handleSelectItem = (id: number, checked: boolean) => {
    const newSelectedItems = new Set(selectedItems);
    if (checked) {
      newSelectedItems.add(id);
    } else {
      newSelectedItems.delete(id);
    }
    setSelectedItems(newSelectedItems);
  };

  const isAllSelected = filteredData.length > 0 && filteredData.every(item => selectedItems.has(item.id));
  const isIndeterminate = filteredData.some(item => selectedItems.has(item.id)) && !isAllSelected;

  // Export to Excel function - only selected items
  const exportToExcel = () => {
    const selectedData = filteredData.filter(item => selectedItems.has(item.id));
    
    if (selectedData.length === 0) {
      alert('Please select items to export');
      return;
    }

    const exportData = selectedData.map(item => ({
      'Name': item.name,
      'Type': item.type,
      'Description': item.description,
      'Requires Approval': (item.requiresApproval || item.requires_approval) ? 'Yes' : 'No',
      'Status': (item.isActive !== false && item.is_active !== false) ? 'Active' : 'Inactive'
    }));

    // Create CSV content
    const headers = Object.keys(exportData[0] || {});
    const csvContent = [
      headers.join(','),
      ...exportData.map(row => headers.map(header => `"${(row as any)[header] || ''}"`).join(','))
    ].join('\n');

    // Download file
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `working-methods-${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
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
            <h1 className="text-xl sm:text-2xl font-semibold text-gray-900">Working Method</h1>
            <p className="text-sm text-gray-600 mt-1">
              Define Work Methods by Time or Output for Efficient Tracking and Management
            </p>
          </div>
          <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
            <Button
              onClick={exportToExcel}
              size="sm"
              variant="outline"
              className="flex items-center gap-2"
              disabled={selectedItems.size === 0}
            >
              <Download className="h-4 w-4" />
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

        {/* Dynamic tabs based on working method types */}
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
              placeholder="Search working methods..."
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
                No working methods found
              </div>
              <p className="text-gray-400 text-sm">
                {searchQuery
                  ? `No results found for "${searchQuery}" in ${activeTab === "all" ? "all methods" : activeTab + " methods"}`
                  : `No ${activeTab === "all" ? "working methods" : activeTab + " methods"} available yet`}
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
                          checked={isAllSelected}
                          onCheckedChange={handleSelectAll}
                          ref={(el) => {
                            if (el) (el as any).indeterminate = isIndeterminate;
                          }}
                        />
                      </th>
                      <th className="px-3 xl:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Name
                      </th>
                      <th className="px-3 xl:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Type
                      </th>
                      <th className="px-3 xl:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider hidden xl:table-cell">
                        Description
                      </th>
                      <th className="px-3 xl:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Approval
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
                            onCheckedChange={(checked) => handleSelectItem(item.id, !!checked)}
                          />
                        </td>
                        <td className="px-3 xl:px-6 py-4">
                          <div className="text-sm font-medium text-gray-900">
                            {item.name}
                          </div>
                        </td>
                        <td className="px-3 xl:px-6 py-4 text-sm text-gray-500">
                          <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-xs">
                            {item.type}
                          </span>
                        </td>
                        <td className="px-3 xl:px-6 py-4 text-sm text-gray-500 max-w-xs truncate hidden xl:table-cell">
                          {item.description}
                        </td>
                        <td className="px-3 xl:px-6 py-4 text-sm text-gray-500">
                          <span className={`px-2 py-1 rounded-full text-xs ${
                            ((item as any).requires_approval ?? item.requiresApproval ?? false)
                              ? 'bg-orange-100 text-orange-800' 
                              : 'bg-green-100 text-green-800'
                          }`}>
                            {((item as any).requires_approval ?? item.requiresApproval ?? false) ? 'Yes' : 'No'}
                          </span>
                        </td>
                        <td className="px-3 xl:px-6 py-4 text-sm text-gray-500">
                          <div className="flex gap-2">
                            {/* Show view button for hybrid types */}
                            {item.type === "Hybrid" && (
                              <button 
                                onClick={() => setViewingItem(item)}
                                className="text-green-600 hover:text-green-900"
                                title="View Details"
                              >
                                <Eye className="h-4 w-4" />
                              </button>
                            )}
                            <button 
                              onClick={() => setEditingItem(item)}
                              className="text-blue-600 hover:text-blue-900"
                              title="Edit"
                            >
                              <Edit className="h-4 w-4" />
                            </button>
                            <button 
                              onClick={() => setDeleteItem(item)}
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
                            onCheckedChange={(checked) => handleSelectItem(item.id, !!checked)}
                          />
                          <div>
                            <h3 className="text-sm font-medium text-gray-900">{item.name}</h3>
                            <p className="text-xs text-gray-500">{item.type}</p>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          {/* Show view button for hybrid types */}
                          {item.type === "Hybrid" && (
                            <button 
                              onClick={() => setViewingItem(item)}
                              className="text-green-600 hover:text-green-900"
                              title="View Details"
                            >
                              <Eye className="h-4 w-4" />
                            </button>
                          )}
                          <button 
                            onClick={() => setEditingItem(item)}
                            className="text-blue-600 hover:text-blue-900"
                            title="Edit"
                          >
                            <Edit className="h-4 w-4" />
                          </button>
                          <button 
                            onClick={() => setDeleteItem(item)}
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
                          <span className="text-gray-500">Description:</span>{" "}
                          <span className="text-gray-700">{item.description}</span>
                        </div>
                        <div>
                          <span className="text-gray-500">Requires Approval:</span>{" "}
                          <span className={`px-2 py-1 rounded-full text-xs ${
                            ((item as any).requires_approval ?? item.requiresApproval ?? false)
                              ? 'bg-orange-100 text-orange-800' 
                              : 'bg-green-100 text-green-800'
                          }`}>
                            {((item as any).requires_approval ?? item.requiresApproval ?? false) ? 'Yes' : 'No'}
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
            Total Methods: {String(filteredData.length).padStart(2, '0')}
          </div>
        </div>
      </div>

      {/* Create/Edit Modal */}
      <CreateWorkingMethodModal 
        isOpen={isCreateModalOpen || !!editingItem}
        onClose={() => {
          setIsCreateModalOpen(false);
          setEditingItem(null);
        }}
        editingItem={editingItem}
      />

      {/* View Modal */}
      <ViewWorkingMethodModal 
        isOpen={!!viewingItem}
        onClose={() => setViewingItem(null)}
        workingMethod={viewingItem}
      />

      {/* Delete Confirmation Dialog */}
      <DeleteConfirmationDialog
        isOpen={!!deleteItem}
        onClose={() => setDeleteItem(null)}
        onConfirm={() => {
          if (deleteItem) {
            deleteMutation.mutate(deleteItem.id);
            setDeleteItem(null);
          }
        }}
        title="Delete Working Method"
        description="Are you sure you want to delete this working method? This action cannot be undone."
        itemName={deleteItem?.name || ""}
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
}