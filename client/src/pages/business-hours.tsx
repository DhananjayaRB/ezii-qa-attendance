import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Search, Plus, Edit, Trash2, ArrowLeft, Download } from "lucide-react";
import CreateBusinessHoursModal from "@/components/business-hours-create-modal";
import DeleteConfirmationDialog from "@/components/delete-confirmation-dialog";
import { useAuth } from "@/hooks/useAuth";

interface BusinessHoursItem {
  id: number;
  name: string;
  type: string;
  unitsOfMeasure?: string;
  quantity?: number;
  startTime?: string;
  endTime?: string;
}

export default function BusinessHours() {
  const [activeTab, setActiveTab] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<BusinessHoursItem | null>(null);
  const [deleteItem, setDeleteItem] = useState<BusinessHoursItem | null>(null);
  const [selectedItems, setSelectedItems] = useState<Set<number>>(new Set());
  const { orgAuth } = useAuth();
  const queryClient = useQueryClient();
  const [, navigate] = useLocation();

  // Fetch business hours from API
  const { data: businessHoursData = [], isLoading } = useQuery({
    queryKey: ["/api/business-hours"],
    retry: false,
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await apiRequest("DELETE", `/api/business-hours/${id}`);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/business-hours"] });
    },
  });

  // Use real data from API
  const displayData = businessHoursData as BusinessHoursItem[];

  // Calculate dynamic counts
  const businessHoursCount = displayData.filter(item => item.type === "business-hours").length;
  const quantityCount = displayData.filter(item => item.type === "quantity").length;
  const customCount = displayData.filter(item => item.type === "timing-hours" || item.type === "custom").length;
  const totalCount = displayData.length;

  const tabs = [
    { id: "all", label: `ALL (${String(totalCount).padStart(2, '0')})`, count: totalCount },
    { id: "business-hours", label: `Business hours (${String(businessHoursCount).padStart(2, '0')})`, count: businessHoursCount },
    { id: "quantity", label: `Quantity (${String(quantityCount).padStart(2, '0')})`, count: quantityCount },
    { id: "custom", label: `Custom (${String(customCount).padStart(2, '0')})`, count: customCount },
  ];

  const filteredData = displayData.filter((item) => {
    const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesTab = activeTab === "all" || 
      (activeTab === "business-hours" && item.type === "business-hours") ||
      (activeTab === "quantity" && item.type === "quantity") ||
      (activeTab === "custom" && (item.type === "timing-hours" || item.type === "custom"));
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
      'Units of Measure': item.unitsOfMeasure || '-',
      'Quantity': item.quantity || '-',
      'Start Time': item.startTime || '-',
      'End Time': item.endTime || '-'
    }));

    // Create CSV content
    const headers = Object.keys(exportData[0] || {});
    const csvContent = [
      headers.join(','),
      ...exportData.map(row => headers.map(header => `"${row[header] || ''}"`).join(','))
    ].join('\n');

    // Download file
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `business-hours-${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-4 sm:space-y-6 max-w-7xl mx-auto px-4 sm:px-0">
      {/* Header matching RESOLVE design */}
      <div className="flex flex-col space-y-3 sm:space-y-4">
        <div className="flex items-center gap-4 mb-2 sm:mb-4">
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
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="min-w-0 flex-1">
            <h1 className="text-xl sm:text-2xl font-semibold text-gray-900 break-words">Business Hours and Quantity Management</h1>
            <p className="text-sm text-gray-600 mt-1">
              Configure and manage operational hours, off periods, and time-blocked sessions for your business.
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
              <span className="sm:hidden">({selectedItems.size})</span>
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

        {/* Tabs matching RESOLVE design */}
        <div className="flex items-center gap-3 sm:gap-6 border-b border-gray-200 overflow-x-auto">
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
              <span className="hidden sm:inline">{tab.label}</span>
              <span className="sm:hidden">{tab.label.split(' ')[0]} ({tab.count.toString().padStart(2, '0')})</span>
            </button>
          ))}
        </div>

        {/* Search controls */}
        <div className="flex items-center">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search"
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
          {filteredData.length === 0 ? (
            <div className="text-center py-8 sm:py-12 px-4">
              <div className="text-gray-500 text-base sm:text-lg mb-2">No records found</div>
              <p className="text-gray-400 text-sm">
                {searchQuery 
                  ? `No results found for "${searchQuery}" in ${activeTab === "all" ? "all records" : activeTab}`
                  : `No ${activeTab === "all" ? "business hours configurations" : activeTab + " records"} available yet`
                }
              </p>
            </div>
          ) : (
            <>
              {/* Desktop Table View */}
              <div className="hidden md:block">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200 bg-gray-50">
                      <th className="px-3 lg:px-6 py-3 text-left">
                        <Checkbox 
                          checked={isAllSelected}
                          onCheckedChange={handleSelectAll}
                          ref={(el) => {
                            if (el) el.indeterminate = isIndeterminate;
                          }}
                        />
                      </th>
                      <th className="px-3 lg:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Name
                      </th>
                      <th className="px-3 lg:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Type
                      </th>
                      <th className="px-3 lg:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider hidden lg:table-cell">
                        Units of Measure
                      </th>
                      <th className="px-3 lg:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider hidden lg:table-cell">
                        Quantity
                      </th>
                      <th className="px-3 lg:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider hidden xl:table-cell">
                        Start Time
                      </th>
                      <th className="px-3 lg:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider hidden xl:table-cell">
                        End Time
                      </th>
                      <th className="px-3 lg:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {filteredData.map((item) => (
                      <tr key={item.id} className="hover:bg-gray-50">
                        <td className="px-3 lg:px-6 py-4">
                          <Checkbox 
                            checked={selectedItems.has(item.id)}
                            onCheckedChange={(checked) => handleSelectItem(item.id, !!checked)}
                          />
                        </td>
                        <td className="px-3 lg:px-6 py-4">
                          <div className="text-sm font-medium text-gray-900">
                            {item.name}
                          </div>
                          <div className="md:hidden text-xs text-gray-500 mt-1">
                            {item.type.replace('-', ' ')} | {item.quantity || '-'} | {item.startTime || '-'} - {item.endTime || '-'}
                          </div>
                        </td>
                        <td className="px-3 lg:px-6 py-4 text-sm text-gray-500 capitalize">
                          {item.type.replace('-', ' ')}
                        </td>
                        <td className="px-3 lg:px-6 py-4 text-sm text-gray-500 hidden lg:table-cell">
                          {item.unitsOfMeasure || '-'}
                        </td>
                        <td className="px-3 lg:px-6 py-4 text-sm text-gray-500 hidden lg:table-cell">
                          {item.quantity || '-'}
                        </td>
                        <td className="px-3 lg:px-6 py-4 text-sm text-gray-500 hidden xl:table-cell">
                          {item.startTime || '-'}
                        </td>
                        <td className="px-3 lg:px-6 py-4 text-sm text-gray-500 hidden xl:table-cell">
                          {item.endTime || '-'}
                        </td>
                        <td className="px-3 lg:px-6 py-4 text-sm text-gray-500">
                          <div className="flex gap-2">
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

              {/* Mobile Card View */}
              <div className="md:hidden">
                <div className="space-y-3 p-4">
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
                            <p className="text-xs text-gray-500 capitalize">{item.type.replace('-', ' ')}</p>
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
                            onClick={() => setDeleteItem(item)}
                            className="text-red-600 hover:text-red-900"
                            title="Delete"
                            disabled={deleteMutation.isPending}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div>
                          <span className="text-gray-500">Units:</span> {item.unitsOfMeasure || '-'}
                        </div>
                        <div>
                          <span className="text-gray-500">Quantity:</span> {item.quantity || '-'}
                        </div>
                        <div>
                          <span className="text-gray-500">Start:</span> {item.startTime || '-'}
                        </div>
                        <div>
                          <span className="text-gray-500">End:</span> {item.endTime || '-'}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-6 py-3 sm:py-4 border-t bg-gray-50">
          <div className="flex items-center justify-between">
            <div className="text-sm text-gray-500">
              Total Sessions: <span className="font-medium text-blue-600">{String(filteredData.length).padStart(2, '0')}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Create/Edit Modal */}
      <CreateBusinessHoursModal 
        isOpen={isCreateModalOpen || !!editingItem}
        onClose={() => {
          setIsCreateModalOpen(false);
          setEditingItem(null);
        }}
        editingItem={editingItem}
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
        title="Delete Business Hours"
        description="Are you sure you want to delete this business hours configuration? This action cannot be undone."
        itemName={deleteItem?.name || ""}
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
}