import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, Plus, ChevronRight, Edit, Trash2 } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Link, useLocation } from "wouter";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface WorkflowListItem {
  id: number;
  workflowName: string;
  effectiveDate: string;
  process: string;
  subProcess: string;
  description?: string;
  employeesInvolved?: string;
  createdAt: string;
  createdBy?: string;
  createdByName?: string;
  stepsCount?: number;
}

export default function Workflow() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedWorkflows, setSelectedWorkflows] = useState<number[]>([]);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [workflowToDelete, setWorkflowToDelete] = useState<WorkflowListItem | null>(null);
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  // Fetch workflows from API
  const { data: workflows = [], isLoading, error } = useQuery({
    queryKey: ['/api/workflows', searchTerm],
    queryFn: async (): Promise<WorkflowListItem[]> => {
      const searchParams = searchTerm ? `?search=${encodeURIComponent(searchTerm)}` : '';
      const response = await apiRequest('GET', `/api/workflows${searchParams}`);
      return response.json();
    },
  });

  // Delete workflow mutation
  const deleteWorkflowMutation = useMutation({
    mutationFn: async (workflowId: number) => {
      return apiRequest('DELETE', `/api/workflows/${workflowId}`);
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Workflow deleted successfully",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/workflows'] });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete workflow",
        variant: "destructive",
      });
    },
  });

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedWorkflows(workflows.map(w => w.id));
    } else {
      setSelectedWorkflows([]);
    }
  };

  const handleSelectWorkflow = (workflowId: number, checked: boolean) => {
    if (checked) {
      setSelectedWorkflows(prev => [...prev, workflowId]);
    } else {
      setSelectedWorkflows(prev => prev.filter(id => id !== workflowId));
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  };

  // Handle edit workflow
  const handleEditWorkflow = (workflowId: number) => {
    console.log('Edit workflow clicked:', workflowId);
    setLocation(`/workflow/create?edit=${workflowId}`);
  };

  // Handle view workflow (also opens in edit mode as requested)
  const handleViewWorkflow = (workflowId: number) => {
    console.log('View workflow clicked:', workflowId);
    setLocation(`/workflow/create?edit=${workflowId}`);
  };

  // Handle delete workflow - open modal
  const handleDeleteWorkflow = (workflow: WorkflowListItem) => {
    console.log('Delete workflow clicked:', workflow.id);
    setWorkflowToDelete(workflow);
    setDeleteModalOpen(true);
  };

  // Confirm delete workflow
  const confirmDeleteWorkflow = () => {
    if (workflowToDelete) {
      console.log('Confirming delete for workflow:', workflowToDelete.id);
      deleteWorkflowMutation.mutate(workflowToDelete.id);
      setDeleteModalOpen(false);
      setWorkflowToDelete(null);
    }
  };

  // Cancel delete workflow
  const cancelDeleteWorkflow = () => {
    setDeleteModalOpen(false);
    setWorkflowToDelete(null);
  };

  if (isLoading) {
    return (
      <div className="space-y-4 sm:space-y-6 px-4 sm:px-0">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-semibold text-gray-900 dark:text-gray-100">
              Workflow Management
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              Configure and manage approval workflows for attendance processes
            </p>
          </div>
        </div>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            <p className="text-sm text-gray-500 mt-2">Loading workflows...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-4 sm:space-y-6 px-4 sm:px-0">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-semibold text-gray-900 dark:text-gray-100">
              Workflow Management
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              Configure and manage approval workflows for attendance processes
            </p>
          </div>
        </div>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <p className="text-red-600 text-sm">Failed to load workflows</p>
            <p className="text-gray-500 text-xs mt-1">Please try refreshing the page</p>
          </div>
        </div>
      </div>
    );
  }

  // Empty state
  if (workflows.length === 0) {
    return (
      <div className="space-y-4 sm:space-y-6 px-4 sm:px-0">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-semibold text-gray-900 dark:text-gray-100">
              Workflow Management
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              Configure and manage approval workflows for attendance processes
            </p>
          </div>
        </div>
        
        <Card className="flex items-center justify-center h-96">
          <CardContent className="text-center py-12">
            <div className="mx-auto w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mb-4">
              <Search className="w-8 h-8 text-gray-400" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
              No Workflows Found
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-6 max-w-md">
              Get started by creating your first approval workflow for attendance-related processes like leave approvals and comp-off requests.
            </p>
            <Link href="/workflow/create">
              <Button data-testid="button-create-workflow-empty">
                <Plus className="w-4 h-4 mr-2" />
                Create Workflow
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6 px-4 sm:px-0">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 data-testid="page-title" className="text-xl sm:text-2xl font-semibold text-gray-900 dark:text-gray-100">
            Workflow Management
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Configure and manage approval workflows for attendance processes
          </p>
        </div>
        <Link href="/workflow/create">
          <Button data-testid="button-create-workflow" className="w-full sm:w-auto">
            <Plus className="w-4 h-4 mr-2" />
            Create Workflow
          </Button>
        </Link>
      </div>

      {/* Search and Actions */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
          <Input
            data-testid="input-search-workflows"
            placeholder="Search for Workflows"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        {selectedWorkflows.length > 0 && (
          <div className="text-sm text-gray-500">
            {selectedWorkflows.length} workflow{selectedWorkflows.length === 1 ? '' : 's'} selected
          </div>
        )}
      </div>

      {/* Workflows Table */}
      <Card>
        <CardContent className="p-0">
          {/* Desktop Table View */}
          <div className="hidden sm:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12">
                    <Checkbox
                      checked={selectedWorkflows.length === workflows.length}
                      onCheckedChange={handleSelectAll}
                      aria-label="Select all workflows"
                    />
                  </TableHead>
                  <TableHead className="text-xs sm:text-sm font-medium">Workflow Name</TableHead>
                  <TableHead className="text-xs sm:text-sm font-medium">Created on</TableHead>
                  <TableHead className="text-xs sm:text-sm font-medium">Created by</TableHead>
                  <TableHead className="text-xs sm:text-sm font-medium">Employees Involved</TableHead>
                  <TableHead className="text-xs sm:text-sm font-medium">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {workflows.map((workflow) => (
                  <TableRow key={workflow.id} className="hover:bg-gray-50 dark:hover:bg-gray-900/50">
                    <TableCell>
                      <Checkbox
                        checked={selectedWorkflows.includes(workflow.id)}
                        onCheckedChange={(checked) => handleSelectWorkflow(workflow.id, Boolean(checked))}
                        aria-label={`Select ${workflow.workflowName}`}
                      />
                    </TableCell>
                    <TableCell className="px-4 sm:px-6 py-4">
                      <div>
                        <div className="font-medium text-gray-900 dark:text-gray-100">
                          {workflow.workflowName}
                        </div>
                        {workflow.description && (
                          <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                            {workflow.description}
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="px-4 sm:px-6 py-4 text-sm text-gray-900 dark:text-gray-100">
                      {formatDate(workflow.createdAt)}
                    </TableCell>
                    <TableCell className="px-4 sm:px-6 py-4 text-sm text-gray-900 dark:text-gray-100">
                      {workflow.createdByName || 'Unknown'}
                    </TableCell>
                    <TableCell className="px-4 sm:px-6 py-4 text-sm text-gray-900 dark:text-gray-100">
                      {workflow.employeesInvolved || '12+ Employees'}
                    </TableCell>
                    <TableCell className="px-4 sm:px-6 py-4">
                      <div className="flex items-center gap-1">
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          onClick={() => handleEditWorkflow(workflow.id)}
                          data-testid={`button-edit-workflow-${workflow.id}`}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          onClick={() => handleDeleteWorkflow(workflow)}
                          data-testid={`button-delete-workflow-${workflow.id}`}
                          disabled={deleteWorkflowMutation.isPending}
                        >
                          <Trash2 className="w-4 h-4 text-red-600" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          onClick={() => handleViewWorkflow(workflow.id)}
                          data-testid={`button-view-workflow-${workflow.id}`}
                        >
                          <ChevronRight className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* Mobile Card View */}
          <div className="block sm:hidden space-y-4 p-4">
            {workflows.map((workflow) => (
              <Card key={workflow.id} className="border">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-start gap-3 flex-1">
                      <Checkbox
                        checked={selectedWorkflows.includes(workflow.id)}
                        onCheckedChange={(checked) => handleSelectWorkflow(workflow.id, Boolean(checked))}
                        aria-label={`Select ${workflow.workflowName}`}
                        className="mt-1"
                      />
                      <div className="flex-1">
                        <h3 className="font-medium text-sm text-gray-900 dark:text-gray-100">
                          {workflow.workflowName}
                        </h3>
                        {workflow.description && (
                          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                            {workflow.description}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        onClick={() => handleEditWorkflow(workflow.id)}
                        data-testid={`button-edit-workflow-mobile-${workflow.id}`}
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        onClick={() => handleDeleteWorkflow(workflow)}
                        data-testid={`button-delete-workflow-mobile-${workflow.id}`}
                        disabled={deleteWorkflowMutation.isPending}
                      >
                        <Trash2 className="w-4 h-4 text-red-600" />
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        onClick={() => handleViewWorkflow(workflow.id)}
                        data-testid={`button-view-workflow-mobile-${workflow.id}`}
                      >
                        <ChevronRight className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                  
                  <div className="space-y-2 text-xs text-gray-500 dark:text-gray-400">
                    <div className="flex justify-between">
                      <span>Created:</span>
                      <span>{formatDate(workflow.createdAt)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Created by:</span>
                      <span>{workflow.createdByName || 'Unknown'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Employees:</span>
                      <span>{workflow.employeesInvolved || '12+ Employees'}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Delete Confirmation Modal */}
      <Dialog open={deleteModalOpen} onOpenChange={setDeleteModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Workflow</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete the workflow "{workflowToDelete?.workflowName}"?
              This action cannot be undone and will permanently remove the workflow and all its associated steps.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={cancelDeleteWorkflow}>
              Cancel
            </Button>
            <Button 
              variant="destructive" 
              onClick={confirmDeleteWorkflow}
              disabled={deleteWorkflowMutation.isPending}
            >
              {deleteWorkflowMutation.isPending ? 'Deleting...' : 'Delete Workflow'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}