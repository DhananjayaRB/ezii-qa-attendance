import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Search, Plus, Edit, Trash2, Filter, ArrowLeft, Download } from "lucide-react";
import CreateRecordingModeModal from "@/components/recording-mode-create-modal";
import RecordingModeDeleteModal from "@/components/recording-mode-delete-modal";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "@/hooks/use-toast";

interface RecordingMode {
  id: number;
  category: string;
  type: string;
  subType: string[];
}

export default function RecordingMode() {
  const [activeTab, setActiveTab] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<RecordingMode | null>(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deletingItem, setDeletingItem] = useState<RecordingMode | null>(null);
  const [selectedItems, setSelectedItems] = useState<Set<number>>(new Set());
  const { orgAuth } = useAuth();
  const queryClient = useQueryClient();
  const [, navigate] = useLocation();

  // Fetch recording modes from API
  const { data: recordingModeData = [], isLoading } = useQuery({
    queryKey: ["/api/recording-modes"],
    retry: false,
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      console.log("🗑️ Deleting recording mode:", id);
      const { apiRequest } = await import("@/lib/queryClient");
      const response = await apiRequest("DELETE", `/api/recording-modes/${id}`);
      if (!response.ok) {
        throw new Error(`Failed to delete recording mode: ${response.statusText}`);
      }
      const result = await response.json();
      console.log("✅ Delete response:", result);
      return result;
    },
    onSuccess: () => {
      console.log("🔄 Invalidating queries after delete");
      queryClient.invalidateQueries({ queryKey: ["/api/recording-modes"] });
      // Force refetch
      queryClient.refetchQueries({ queryKey: ["/api/recording-modes"] });
      toast({
        title: "Success",
        description: "Recording mode deleted successfully",
      });
    },
    onError: (error: Error) => {
      console.error("❌ Delete error:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to delete recording mode",
        variant: "destructive",
      });
    },
  });

  // Use real data from API
  const displayData = recordingModeData as RecordingMode[];

  // Get unique categories for dynamic tabs
  const uniqueCategories = Array.from(new Set(displayData.map(item => item.category)));
  const totalCount = displayData.length;

  // Create tabs dynamically based on categories
  const tabs = [
    { id: "all", label: `ALL (${String(totalCount).padStart(2, '0')})`, count: totalCount, category: undefined },
    ...uniqueCategories.map(category => {
      const count = displayData.filter(item => item.category === category).length;
      return {
        id: category.toLowerCase().replace(/\s+/g, '-'),
        label: `${category} (${String(count).padStart(2, '0')})`,
        count: count,
        category: category
      };
    })
  ];

  const filteredData = displayData.filter((item) => {
    const matchesSearch = item.type.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         item.category.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesTab = activeTab === "all" || 
      tabs.find(tab => tab.id === activeTab)?.category === item.category;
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
      'Category': item.category,
      'Type': item.type,
      'Sub Types': Array.isArray(item.subType) ? item.subType.join(', ') : '-'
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
    link.setAttribute('download', `recording-modes-${new Date().toISOString().split('T')[0]}.csv`);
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
            <h1 className="text-xl sm:text-2xl font-semibold text-gray-900">Recording Mode</h1>
            <p className="text-sm text-gray-600 mt-1">
              Configure attendance recording methods and validation systems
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
              <span className="hidden sm:inline">Add</span>
            </Button>
          </div>
        </div>

        {/* Dynamic tabs based on categories */}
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
              placeholder="Search recording modes..."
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
                No recording modes found
              </div>
              <p className="text-gray-400 text-sm">
                {searchQuery
                  ? `No results found for "${searchQuery}" in ${activeTab === "all" ? "all modes" : activeTab + " modes"}`
                  : `No ${activeTab === "all" ? "recording modes" : activeTab + " modes"} available yet`}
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
                        Category
                      </th>
                      <th className="px-3 xl:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Type
                      </th>
                      <th className="px-3 xl:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider hidden xl:table-cell">
                        Sub Type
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
                        <td className="px-3 xl:px-6 py-4 text-sm text-gray-500">
                          <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-xs">
                            {item.category}
                          </span>
                        </td>
                        <td className="px-3 xl:px-6 py-4">
                          <div className="text-sm font-medium text-gray-900">
                            {item.type}
                          </div>
                        </td>
                        <td className="px-3 xl:px-6 py-4 text-sm text-gray-500 hidden xl:table-cell">
                          {Array.isArray(item.subType) && item.subType.length > 0 
                            ? item.subType.join(', ') 
                            : 'N/A'}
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
                            onCheckedChange={(checked) => handleSelectItem(item.id, !!checked)}
                          />
                          <div>
                            <h3 className="text-sm font-medium text-gray-900">{item.type}</h3>
                            <p className="text-xs text-gray-500">{item.category}</p>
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
                          <span className="text-gray-500">Sub Types:</span>{" "}
                          <span className="text-gray-700">
                            {Array.isArray(item.subType) && item.subType.length > 0 
                              ? item.subType.join(', ') 
                              : 'N/A'}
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
            Total Modes: {String(filteredData.length).padStart(2, '0')}
          </div>
        </div>
      </div>

      {/* Create/Edit Modal */}
      <CreateRecordingModeModal 
        isOpen={isCreateModalOpen || !!editingItem}
        onClose={() => {
          setIsCreateModalOpen(false);
          setEditingItem(null);
        }}
        editingItem={editingItem}
      />

      {/* Delete Confirmation Modal */}
      <RecordingModeDeleteModal
        isOpen={isDeleteModalOpen}
        onClose={() => {
          setIsDeleteModalOpen(false);
          setDeletingItem(null);
        }}
        onConfirm={() => {
          if (deletingItem) {
            deleteMutation.mutate(deletingItem.id);
            setIsDeleteModalOpen(false);
            setDeletingItem(null);
          }
        }}
        recordingMode={deletingItem}
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
}