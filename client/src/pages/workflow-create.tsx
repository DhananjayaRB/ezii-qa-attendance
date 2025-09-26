import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { 
  Plus, 
  Trash2, 
  Search,
  CheckCircle,
  Settings,
  Users,
  ArrowRight,
  ArrowLeft,
  X
} from "lucide-react";

interface Process {
  name: string;
  subProcesses: string[];
}

interface Role {
  id: number;
  name: string;
  organizationId: number;
  assignedCount?: number;
}

interface WorkflowStep {
  id?: number;
  title: string;
  assignedRoleIds: number[];
  forwardToNextReview: boolean;
  autoApproval: boolean;
  forwardAfterDays: number;
  forwardAfterHours: number;
}

interface WorkflowFormData {
  workflowName: string;
  effectiveDate: string;
  process: string;
  subProcess: string;
  description: string;
}

export default function WorkflowCreate() {
  const [location, setLocation] = useLocation();
  const { toast } = useToast();
  
  // Parse edit parameter from URL query string
  const search = typeof window !== 'undefined' ? window.location.search : '';
  const editWorkflowId = new URLSearchParams(search).get('edit');
  const isEditMode = Boolean(editWorkflowId);
  
  // Form state
  const [formData, setFormData] = useState<WorkflowFormData>({
    workflowName: "",
    effectiveDate: "",
    process: "",
    subProcess: "",
    description: ""
  });
  
  const [steps, setSteps] = useState<WorkflowStep[]>([]);
  const [currentStepIndex, setCurrentStepIndex] = useState<number | null>(null);
  const [isRoleModalOpen, setIsRoleModalOpen] = useState(false);
  const [selectedRoles, setSelectedRoles] = useState<number[]>([]);
  const [roleSearchTerm, setRoleSearchTerm] = useState("");
  const [isLoadingWorkflow, setIsLoadingWorkflow] = useState(false);

  // Fetch processes
  const { data: processes = [] } = useQuery({
    queryKey: ['/api/workflow-processes'],
    queryFn: async (): Promise<Process[]> => {
      const response = await apiRequest('GET', '/api/workflow-processes');
      return response.json();
    },
  });

  // Fetch roles
  const { data: roles = [] } = useQuery({
    queryKey: ['/api/roles'],
    queryFn: async (): Promise<Role[]> => {
      const response = await apiRequest('GET', '/api/roles');
      return response.json();
    },
  });

  // Filter roles based on search
  const filteredRoles = roles.filter(role =>
    role.name.toLowerCase().includes(roleSearchTerm.toLowerCase())
  );

  // Load existing workflow data when in edit mode
  useEffect(() => {
    if (isEditMode && editWorkflowId) {
      console.log('Loading workflow for edit:', editWorkflowId);
      setIsLoadingWorkflow(true);
      
      const loadWorkflow = async () => {
        try {
          const response = await apiRequest('GET', `/api/workflows/${editWorkflowId}`);
          const workflowData = await response.json();
          
          console.log('Loaded workflow data:', workflowData);
          
          // Populate form data
          setFormData({
            workflowName: workflowData.workflowName || '',
            effectiveDate: workflowData.effectiveDate || '',
            process: workflowData.process || '',
            subProcess: workflowData.subProcess || '',
            description: workflowData.description || ''
          });
          
          // Populate steps if they exist
          if (workflowData.steps && workflowData.steps.length > 0) {
            setSteps(workflowData.steps);
          }
          
        } catch (error) {
          console.error('Failed to load workflow:', error);
          toast({
            title: "Error",
            description: "Failed to load workflow for editing",
            variant: "destructive",
          });
        } finally {
          setIsLoadingWorkflow(false);
        }
      };
      
      loadWorkflow();
    }
  }, [isEditMode, editWorkflowId, toast]);

  // Create workflow mutation
  const createWorkflowMutation = useMutation({
    mutationFn: async (data: { workflow: WorkflowFormData; steps: WorkflowStep[] }) => {
      if (isEditMode && editWorkflowId) {
        return apiRequest('PUT', `/api/workflows/${editWorkflowId}`, data);
      } else {
        return apiRequest('POST', '/api/workflows', data);
      }
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: isEditMode ? "Workflow Updated Successfully" : "New Workflow Created",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/workflows'] });
      setLocation('/workflow');
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error?.message || (isEditMode ? "Failed to update workflow" : "Failed to create workflow"),
        variant: "destructive",
      });
    },
  });

  // Get selected process object
  const selectedProcess = processes.find(p => p.name === formData.process);

  // Add new step
  const addStep = () => {
    const newStep: WorkflowStep = {
      title: "",
      assignedRoleIds: [],
      forwardToNextReview: false,
      autoApproval: false,
      forwardAfterDays: 0,
      forwardAfterHours: 0
    };
    setSteps(prev => [...prev, newStep]);
  };

  // Remove step
  const removeStep = (index: number) => {
    setSteps(prev => prev.filter((_, i) => i !== index));
  };

  // Update step
  const updateStep = (index: number, updatedStep: Partial<WorkflowStep>) => {
    setSteps(prev => prev.map((step, i) => 
      i === index ? { ...step, ...updatedStep } : step
    ));
  };

  // Open role assignment modal
  const openRoleModal = (stepIndex: number) => {
    setCurrentStepIndex(stepIndex);
    setSelectedRoles(steps[stepIndex].assignedRoleIds);
    setIsRoleModalOpen(true);
    setRoleSearchTerm("");
  };

  // Assign roles to step
  const assignRoles = () => {
    if (currentStepIndex !== null) {
      updateStep(currentStepIndex, { assignedRoleIds: selectedRoles });
    }
    setIsRoleModalOpen(false);
    setCurrentStepIndex(null);
    setSelectedRoles([]);
  };

  // Get role names for display
  const getRoleNames = (roleIds: number[]) => {
    return roleIds.map(id => roles.find(r => r.id === id)?.name).filter(Boolean);
  };

  // Handle form submission
  const handleSubmit = () => {
    // Validation
    if (!formData.workflowName.trim()) {
      toast({
        title: "Validation Error",
        description: "Workflow name is required",
        variant: "destructive",
      });
      return;
    }

    if (!formData.effectiveDate) {
      toast({
        title: "Validation Error", 
        description: "Effective date is required",
        variant: "destructive",
      });
      return;
    }

    if (!formData.process || !formData.subProcess) {
      toast({
        title: "Validation Error",
        description: "Process and sub-process are required",
        variant: "destructive",
      });
      return;
    }

    if (steps.length === 0) {
      toast({
        title: "Validation Error",
        description: "At least one review step is required",
        variant: "destructive",
      });
      return;
    }

    // Validate each step
    for (let i = 0; i < steps.length; i++) {
      const step = steps[i];
      if (!step.title.trim()) {
        toast({
          title: "Validation Error",
          description: `Step ${i + 1} title is required`,
          variant: "destructive",
        });
        return;
      }
      if (step.assignedRoleIds.length === 0) {
        toast({
          title: "Validation Error", 
          description: `Step ${i + 1} must have at least one assigned role`,
          variant: "destructive",
        });
        return;
      }
    }

    // Submit workflow
    createWorkflowMutation.mutate({
      workflow: formData,
      steps: steps
    });
  };

  // Handle discard
  const handleDiscard = () => {
    setLocation('/workflow');
  };

  // Show loading state when loading existing workflow for editing
  if (isEditMode && isLoadingWorkflow) {
    return (
      <div className="space-y-4 sm:space-y-6 px-4 sm:px-0">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-semibold text-gray-900 dark:text-gray-100">
              Loading Workflow...
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              Please wait while we load the workflow data for editing
            </p>
          </div>
        </div>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            <p className="text-sm text-gray-500 mt-2">Loading workflow data...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6 px-4 sm:px-0">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setLocation('/workflow')}
            className="flex items-center gap-2"
            data-testid="button-back-to-workflows"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </Button>
          <div>
            <h1 data-testid="page-title" className="text-xl sm:text-2xl font-semibold text-gray-900 dark:text-gray-100">
              {isEditMode ? 'Edit Workflow' : 'New Workflow'}
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              {isEditMode ? 'Edit and update the approval workflow settings' : 'Configure approval workflow for attendance-related processes'}
            </p>
          </div>
        </div>
      </div>

      {/* Workflow Configuration */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-semibold">Workflow Configuration</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Workflow Name */}
            <div className="space-y-2">
              <Label htmlFor="workflowName">Workflow Name</Label>
              <Input
                id="workflowName"
                data-testid="input-workflow-name"
                placeholder="Leave Approval of Factory Employees"
                value={formData.workflowName}
                onChange={(e) => setFormData(prev => ({ ...prev, workflowName: e.target.value }))}
                maxLength={100}
              />
            </div>

            {/* Effective Date */}
            <div className="space-y-2">
              <Label htmlFor="effectiveDate">Effective date</Label>
              <Input
                id="effectiveDate"
                data-testid="input-effective-date"
                type="date"
                value={formData.effectiveDate}
                onChange={(e) => setFormData(prev => ({ ...prev, effectiveDate: e.target.value }))}
                min={new Date().toISOString().split('T')[0]}
              />
            </div>

            {/* Select Process */}
            <div className="space-y-2">
              <Label htmlFor="process">Select Process</Label>
              <Select 
                value={formData.process} 
                onValueChange={(value) => setFormData(prev => ({ ...prev, process: value, subProcess: "" }))}
              >
                <SelectTrigger data-testid="select-process">
                  <SelectValue placeholder="Select process" />
                </SelectTrigger>
                <SelectContent>
                  {processes.map((process) => (
                    <SelectItem key={process.name} value={process.name}>
                      {process.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Select Sub-process */}
            <div className="space-y-2">
              <Label htmlFor="subProcess">Select sub-process</Label>
              <Select 
                value={formData.subProcess} 
                onValueChange={(value) => setFormData(prev => ({ ...prev, subProcess: value }))}
                disabled={!formData.process}
              >
                <SelectTrigger data-testid="select-subprocess">
                  <SelectValue placeholder="Select sub-process" />
                </SelectTrigger>
                <SelectContent>
                  {selectedProcess?.subProcesses.map((subProcess) => (
                    <SelectItem key={subProcess} value={subProcess}>
                      {subProcess}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="description">Short Description</Label>
            <Textarea
              id="description"
              data-testid="textarea-description"
              placeholder="Some short description about the process / sub-process selected so that users know what they are supposed to do here and what the process is about"
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              rows={3}
            />
          </div>
        </CardContent>
      </Card>

      {/* Review Steps */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg font-semibold">Review Steps</CardTitle>
            <Button 
              onClick={addStep}
              variant="outline"
              size="sm"
              data-testid="button-add-review-step"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Review Step
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {/* Workflow Steps Flow */}
          <div className="space-y-6">
            {/* Start Node */}
            <div className="flex items-center gap-4">
              <div className="flex items-center justify-center w-8 h-8 bg-green-100 dark:bg-green-900 rounded-full">
                <div className="w-4 h-4 bg-green-600 rounded-full"></div>
              </div>
              <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                {formData.workflowName || 'New Workflow'}
              </div>
            </div>

            {/* Workflow Steps */}
            {steps.map((step, index) => (
              <div key={index} className="relative">
                {/* Connector Line */}
                <div className="absolute left-4 -top-3 w-0.5 h-3 bg-gray-300 dark:bg-gray-600"></div>
                
                <Card className="border-2 border-dashed border-gray-200 dark:border-gray-700">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between mb-4">
                      <h3 className="font-medium text-gray-900 dark:text-gray-100">
                        Review {index + 1}
                      </h3>
                      <Button
                        onClick={() => removeStep(index)}
                        variant="ghost"
                        size="sm"
                        className="text-red-600 hover:text-red-700"
                        data-testid={`button-delete-step-${index}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>

                    <div className="space-y-4">
                      {/* Step Title */}
                      <div className="space-y-2">
                        <Label htmlFor={`step-title-${index}`}>Title</Label>
                        <Input
                          id={`step-title-${index}`}
                          placeholder="eg. Review by Floor Supervisor"
                          value={step.title}
                          onChange={(e) => updateStep(index, { title: e.target.value })}
                          data-testid={`input-step-title-${index}`}
                        />
                      </div>

                      {/* Assign Roles */}
                      <div className="space-y-2">
                        <Label>Assigned to {step.assignedRoleIds.length} role{step.assignedRoleIds.length === 1 ? '' : 's'}</Label>
                        <div className="flex items-center gap-2">
                          {step.assignedRoleIds.length > 0 && (
                            <div className="flex flex-wrap gap-1">
                              {getRoleNames(step.assignedRoleIds).map((roleName, roleIndex) => (
                                <Badge key={roleIndex} variant="secondary" className="text-xs">
                                  {roleName}
                                </Badge>
                              ))}
                            </div>
                          )}
                          <Button
                            onClick={() => openRoleModal(index)}
                            variant="outline"
                            size="sm"
                            data-testid={`button-assign-roles-${index}`}
                          >
                            {step.assignedRoleIds.length > 0 ? 'Edit' : 'Assign Roles'}
                          </Button>
                        </div>
                      </div>

                      {/* Options */}
                      <div className="space-y-3">
                        {/* Forward to next review - Show for all steps except the last one */}
                        {index !== steps.length - 1 && (
                          <div className="flex items-center space-x-2">
                            <Checkbox
                              id={`forward-${index}`}
                              checked={step.forwardToNextReview}
                              onCheckedChange={(checked) => updateStep(index, { forwardToNextReview: Boolean(checked) })}
                              data-testid={`checkbox-forward-${index}`}
                            />
                            <Label htmlFor={`forward-${index}`} className="text-sm">
                              Forward to the next review
                            </Label>
                          </div>
                        )}

                        {/* Auto approval - Show only for the last step */}
                        {index === steps.length - 1 && (
                          <div className="flex items-center space-x-2">
                            <Checkbox
                              id={`auto-approval-${index}`}
                              checked={step.autoApproval}
                              onCheckedChange={(checked) => updateStep(index, { autoApproval: Boolean(checked) })}
                              data-testid={`checkbox-auto-approval-${index}`}
                            />
                            <Label htmlFor={`auto-approval-${index}`} className="text-sm">
                              Auto approval
                            </Label>
                          </div>
                        )}

                        {(step.forwardToNextReview || step.autoApproval) && (
                          <div className="grid grid-cols-2 gap-4 mt-2">
                            <div className="space-y-1">
                              <Label className="text-xs">
                                {step.autoApproval ? 'Approve after' : 'Forward after'}
                              </Label>
                              <div className="flex items-center gap-2">
                                <Input
                                  type="number"
                                  min="0"
                                  value={step.forwardAfterDays}
                                  onChange={(e) => updateStep(index, { forwardAfterDays: parseInt(e.target.value) || 0 })}
                                  className="text-sm"
                                  data-testid={`input-forward-days-${index}`}
                                />
                                <span className="text-xs text-gray-500">day(s)</span>
                              </div>
                            </div>
                            <div className="space-y-1">
                              <Label className="text-xs">&nbsp;</Label>
                              <div className="flex items-center gap-2">
                                <Input
                                  type="number"
                                  min="0"
                                  max="23"
                                  value={step.forwardAfterHours}
                                  onChange={(e) => updateStep(index, { forwardAfterHours: parseInt(e.target.value) || 0 })}
                                  className="text-sm"
                                  data-testid={`input-forward-hours-${index}`}
                                />
                                <span className="text-xs text-gray-500">hour(s)</span>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            ))}

            {/* End Node */}
            {steps.length > 0 && (
              <div className="relative">
                <div className="absolute left-4 -top-3 w-0.5 h-3 bg-gray-300 dark:bg-gray-600"></div>
                <div className="flex items-center gap-4">
                  <div className="flex items-center justify-center w-8 h-8 bg-red-100 dark:bg-red-900 rounded-full">
                    <div className="w-4 h-4 bg-red-600 rounded-full"></div>
                  </div>
                  <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                    Finish
                  </div>
                </div>
              </div>
            )}

            {/* Empty State */}
            {steps.length === 0 && (
              <div className="text-center py-8">
                <div className="mx-auto w-12 h-12 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mb-4">
                  <Settings className="w-6 h-6 text-gray-400" />
                </div>
                <h3 className="text-sm font-medium text-gray-900 dark:text-gray-100 mb-2">
                  No review steps added
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">
                  Add review steps to define the approval workflow
                </p>
                <Button onClick={addStep} size="sm" data-testid="button-add-first-step">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Review Step
                </Button>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Actions */}
      <div className="flex flex-col sm:flex-row gap-3 justify-end">
        <Button 
          variant="outline" 
          onClick={handleDiscard}
          data-testid="button-discard"
        >
          Discard
        </Button>
        <Button 
          onClick={handleSubmit}
          disabled={createWorkflowMutation.isPending || isLoadingWorkflow}
          data-testid="button-create-workflow"
        >
          {createWorkflowMutation.isPending 
            ? (isEditMode ? 'Updating...' : 'Creating...') 
            : (isEditMode ? 'Update Workflow' : 'Create Workflow')
          }
        </Button>
      </div>

      {/* Assign Roles Modal */}
      <Dialog open={isRoleModalOpen} onOpenChange={setIsRoleModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Assign to roles</DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                placeholder="Search for roles"
                value={roleSearchTerm}
                onChange={(e) => setRoleSearchTerm(e.target.value)}
                className="pl-10"
                data-testid="input-search-roles"
              />
            </div>

            {/* Roles List */}
            <div className="space-y-2 max-h-60 overflow-y-auto">
              <div className="text-sm font-medium text-gray-900 dark:text-gray-100 mb-2">
                Roles
              </div>
              {filteredRoles.map((role) => (
                <div key={role.id} className="flex items-center space-x-2">
                  <Checkbox
                    id={`role-${role.id}`}
                    checked={selectedRoles.includes(role.id)}
                    onCheckedChange={(checked) => {
                      if (checked) {
                        setSelectedRoles(prev => [...prev, role.id]);
                      } else {
                        setSelectedRoles(prev => prev.filter(id => id !== role.id));
                      }
                    }}
                    data-testid={`checkbox-role-${role.id}`}
                  />
                  <Label htmlFor={`role-${role.id}`} className="text-sm">
                    {role.name}
                  </Label>
                </div>
              ))}
            </div>

            {/* Selection Count */}
            <div className="text-sm text-gray-500">
              ({selectedRoles.length}) Role{selectedRoles.length === 1 ? '' : 's'} selected
            </div>

            {/* Actions */}
            <div className="flex gap-2">
              <Button 
                variant="outline" 
                onClick={() => setSelectedRoles([])}
                data-testid="button-clear-selection"
              >
                Clear Selection
              </Button>
              <Button 
                onClick={assignRoles}
                className="flex-1"
                data-testid="button-assign"
              >
                <CheckCircle className="w-4 h-4 mr-2" />
                Assign
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}