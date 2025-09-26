import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { X, ChevronDown, ChevronUp, Plus, Filter, Search } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useEmployees } from "@/hooks/useEmployees";
import { useWorkerTypes } from "@/hooks/useWorkerTypes";
import { useAuth } from "@/hooks/useAuth";

interface Employee {
  user_id: string;
  first_name: string;
  last_name: string;
  designation_name: string;
  worker_type: string;
  user_role_name: string;
  type_id_0: string;
}

interface GeofenceEmployeeAssignmentProps {
  selectedEmployees: Set<string>;
  onEmployeesChange: (employees: Set<string>) => void;
  attributeConditions: Array<{
    id: string;
    attributeType: string;
    attributeValue: string;
  }>;
  onAttributeConditionsChange: (conditions: Array<{
    id: string;
    attributeType: string;
    attributeValue: string;
  }>) => void;
  manualOverrides: {
    added: Set<string>;
    removed: Set<string>;
  };
  onManualOverridesChange: (overrides: {
    added: Set<string>;
    removed: Set<string>;
  }) => void;
}

export function GeofenceEmployeeAssignment({
  selectedEmployees,
  onEmployeesChange,
  attributeConditions,
  onAttributeConditionsChange,
  manualOverrides,
  onManualOverridesChange
}: GeofenceEmployeeAssignmentProps) {
  const [assignmentMode, setAssignmentMode] = useState<'attribute' | 'employee'>('attribute');
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(20);
  const [isEmployeeListExpanded, setIsEmployeeListExpanded] = useState(false);

  const { orgAuth } = useAuth();
  
  // Fetch real employee data
  const employeeData = useEmployees();
  
  // Fetch worker types data - now returns string[]
  const workerTypesQuery = useWorkerTypes();
  const workerTypes = workerTypesQuery.data || [];

  // Fetch attribute list from RESOLVE API
  const { data: attributeListData, refetch: fetchAttributeList } = useQuery({
    queryKey: ["/api/organization/attribute-list"],
    queryFn: async () => {
      const token = orgAuth?.token;
      
      if (!token) {
        throw new Error("Authentication token not available");
      }

      const response = await fetch("https://qa-api.resolveindia.com/organization/attribute-list", {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (!response.ok) {
        throw new Error(`Failed to fetch attribute list: ${response.status} ${response.statusText}`);
      }
      
      const data = await response.json();
      return data;
    },
    enabled: false // Don't fetch on mount, only when manually triggered
  });

  // Helper function to get field mapping from API columns
  const getFieldMapping = (employeeApiData: any) => {
    const columns = employeeApiData?.data?.column;
    
    if (!columns) {
      return {};
    }
    
    const mapping: { [key: string]: string } = {};
    
    columns.forEach((column: any) => {
      const text = column.text?.toLowerCase();
      
      if (text === 'department') {
        mapping.department = column.dataField;
      } else if (text === 'location') {
        mapping.location = column.dataField;
      }
    });
    
    return mapping;
  };

  // Get dynamic field mapping
  const fieldMapping = employeeData?.data ? getFieldMapping(employeeData.data) : {};
  
  // Get employees list
  const employees = employeeData?.data?.data?.data || [];

  // Function to get employees that match current attribute conditions
  const getEmployeesMatchingAttributes = () => {
    if (!employees || employees.length === 0) return [];
    
    const validConditions = attributeConditions.filter(condition => 
      condition.attributeType && condition.attributeValue
    );
    
    if (validConditions.length === 0) return [];
    
    return employees.filter((employee: any) => {
      // Employee must match ALL conditions (AND logic)
      return validConditions.every(condition => {
        const normalizedType = normalizeAttribute(condition.attributeType);
        switch (normalizedType) {
          case 'department':
            const empDept = fieldMapping.department ? employee[fieldMapping.department] : employee.department_name || employee.department;
            return empDept === condition.attributeValue;
          case 'location':
            const empLocation = fieldMapping.location ? employee[fieldMapping.location] : employee.location;
            return empLocation === condition.attributeValue;
          case 'worker_type':
            return employee.worker_type === condition.attributeValue || employee.workerType === condition.attributeValue;
          default:
            return false;
        }
      });
    });
  };

  // Switch to employee mode and auto-select matching employees
  const switchToEmployeeMode = () => {
    if (assignmentMode === 'attribute') {
      const matchingEmployees = getEmployeesMatchingAttributes();
      const employeeIds = matchingEmployees
        .map((emp: any) => emp.employee_number || emp.user_name)
        .filter(id => id && id !== 'undefined');
      
      onEmployeesChange(new Set(employeeIds));
      // Reset manual overrides when switching modes
      onManualOverridesChange({
        added: new Set(),
        removed: new Set()
      });
    }
    setAssignmentMode('employee');
  };

  // Track manual overrides in employee mode
  const toggleEmployeeWithOverride = (employeeId: string) => {
    const matchingEmployees = getEmployeesMatchingAttributes();
    const matchingIds = new Set(
      matchingEmployees
        .map((emp: any) => emp.employee_number || emp.user_name)
        .filter(id => id && id !== 'undefined')
    );

    const isCurrentlySelected = selectedEmployees.has(employeeId);
    const wasAutoSelected = matchingIds.has(employeeId);

    // Update selected employees
    const newSelected = new Set(selectedEmployees);
    if (isCurrentlySelected) {
      newSelected.delete(employeeId);
    } else {
      newSelected.add(employeeId);
    }
    onEmployeesChange(newSelected);

    // Update manual overrides
    const newOverrides = { ...manualOverrides };
    
    if (wasAutoSelected) {
      if (isCurrentlySelected) {
        // Was auto-selected, now being removed -> add to removed
        newOverrides.removed.add(employeeId);
        newOverrides.added.delete(employeeId);
      } else {
        // Was auto-selected, was removed, now being added back -> remove from removed
        newOverrides.removed.delete(employeeId);
      }
    } else {
      if (isCurrentlySelected) {
        // Was not auto-selected, now being removed -> remove from added
        newOverrides.added.delete(employeeId);
      } else {
        // Was not auto-selected, now being added -> add to added
        newOverrides.added.add(employeeId);
      }
    }

    onManualOverridesChange(newOverrides);
  };

  const toggleEmployeeSelection = (employeeId: string) => {
    if (assignmentMode === 'employee') {
      toggleEmployeeWithOverride(employeeId);
    } else {
      const newSet = new Set(selectedEmployees);
      if (newSet.has(employeeId)) {
        newSet.delete(employeeId);
      } else {
        newSet.add(employeeId);
      }
      onEmployeesChange(newSet);
    }
  };

  // Attribute condition management functions
  const addAttributeCondition = () => {
    const newCondition = {
      id: Date.now().toString(),
      attributeType: '',
      attributeValue: ''
    };
    onAttributeConditionsChange([...attributeConditions, newCondition]);
  };

  const removeAttributeCondition = (id: string) => {
    onAttributeConditionsChange(attributeConditions.filter(condition => condition.id !== id));
  };

  const updateAttributeCondition = (id: string, field: string, value: string) => {
    const updated = attributeConditions.map(condition => 
      condition.id === id 
        ? { ...condition, [field]: value, ...(field === 'attributeType' ? { attributeValue: '' } : {}) }
        : condition
    );
    onAttributeConditionsChange(updated);
  };

  const getAttributeOptions = (currentIndex?: number) => {
    // Get all used attributes (excluding current one being edited)
    const usedAttributes = attributeConditions
      .map((condition, index) => index !== currentIndex ? condition.attributeType : null)
      .filter(attr => attr && attr !== '');
    
    let allOptions = [];
    
    // Use API data if available
    if (attributeListData && Array.isArray(attributeListData)) {
      allOptions = attributeListData.map((attr: any) => ({
        value: attr.name || attr.attribute || attr.key || attr.attribute_name,
        label: attr.displayName || attr.label || attr.name || attr.attribute || attr.display_name || attr.attribute_name
      }));
    } else if (attributeListData?.data && Array.isArray(attributeListData.data)) {
      allOptions = attributeListData.data.map((attr: any) => ({
        value: attr.name || attr.attribute || attr.key || attr.attribute_name,
        label: attr.displayName || attr.label || attr.name || attr.attribute || attr.display_name || attr.attribute_name
      }));
    } else {
      // Fallback options
      allOptions = [
        { value: 'department', label: 'Department' },
        { value: 'location', label: 'Location' },
        { value: 'worker_type', label: 'Worker Type' }
      ];
    }
    
    // Filter out already used attributes
    return allOptions.filter(option => !usedAttributes.includes(option.value));
  };

  // Normalize attribute keys to handle API variations
  const normalizeAttribute = (attr: string) => {
    if (!attr) return '';
    return attr.toLowerCase().replace(/\s+|-+/g, '_').replace('workertype', 'worker_type');
  };

  const getValueOptions = (attribute: string) => {
    const normalizedAttr = normalizeAttribute(attribute);
    if (normalizedAttr === 'worker_type') {
      // Use normalized string[] array directly
      return workerTypes.map((workerType: string) => ({
        value: workerType,
        label: workerType
      }));
    }

    if (!employees || employees.length === 0) return [];

    const uniqueValues = new Set<string>();

    // Use dynamic field mapping for department and location
    const dynamicFieldName = attribute === 'department' ? fieldMapping.department : 
                            attribute === 'location' ? fieldMapping.location : null;

    if (dynamicFieldName) {
      employees.forEach((emp: any) => {
        const value = emp[dynamicFieldName];
        if (value) uniqueValues.add(value);
      });
    } else {
      // Fallback to extracting unique values from employee data
      switch (attribute) {
        case 'location':
          employees.forEach((emp: any) => emp.location && uniqueValues.add(emp.location));
          break;
        case 'designation':
          employees.forEach((emp: any) => emp.designation_name && uniqueValues.add(emp.designation_name));
          break;
        case 'department':
          employees.forEach((emp: any) => emp.department_name && uniqueValues.add(emp.department_name));
          break;
        default:
          const fieldMap: { [key: string]: string } = {
            'employee_type': 'employee_type',
            'grade': 'grade',
            'band': 'band',
            'cost_center': 'cost_center',
            'reporting_manager': 'reporting_manager_name'
          };
          
          const fieldName = fieldMap[attribute] || attribute;
          employees.forEach((emp: any) => {
            const value = emp[fieldName];
            if (value) uniqueValues.add(value);
          });
          break;
      }
    }

    return Array.from(uniqueValues).map(value => ({ value, label: value }));
  };

  // Filter employees based on search term
  const filteredEmployees = employees.filter((employee: any) => {
    if (!searchTerm) return true;
    const fullName = `${employee.first_name || ''} ${employee.last_name || ''}`.toLowerCase();
    const designation = employee.designation_name?.toLowerCase() || '';
    const employeeId = employee.employee_number?.toLowerCase() || employee.user_name?.toLowerCase() || '';
    
    return fullName.includes(searchTerm.toLowerCase()) ||
           designation.includes(searchTerm.toLowerCase()) ||
           employeeId.includes(searchTerm.toLowerCase());
  });

  // Pagination
  const totalPages = Math.ceil(filteredEmployees.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentEmployees = filteredEmployees.slice(startIndex, endIndex);

  // Get matching employees count for attribute mode
  const matchingEmployeesCount = assignmentMode === 'attribute' ? getEmployeesMatchingAttributes().length : 0;

  return (
    <Card className="rounded-lg">
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold">Assign Employees to Geofence</h3>
          <div className="text-sm text-gray-600 bg-blue-50 px-3 py-1 rounded-lg">
            {(() => {
              if (assignmentMode === 'attribute') {
                const matchingEmployees = getEmployeesMatchingAttributes();
                return `${matchingEmployees.length} employees will be assigned`;
              } else {
                return `${selectedEmployees.size} employees selected`;
              }
            })()}
          </div>
        </div>
        
        {/* Assignment Mode Selection */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
          <div className="flex items-start gap-3">
            <div className="text-blue-600 mt-0.5">
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="flex-1">
              <h4 className="font-medium text-blue-900 mb-1">Recommended: Assign by Employee Attributes</h4>
              <p className="text-sm text-blue-700 mb-3">
                Assign employees automatically based on their department, location, or worker type. This includes existing employees and any who join later.
              </p>
              <div className="flex gap-3">
                <Button
                  variant={assignmentMode === 'attribute' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setAssignmentMode('attribute')}
                  className={assignmentMode === 'attribute' ? 'bg-blue-600 hover:bg-blue-700' : ''}
                >
                  Assign by Attributes
                </Button>
                <Button
                  variant={assignmentMode === 'employee' ? 'default' : 'outline'}
                  size="sm"
                  onClick={switchToEmployeeMode}
                >
                  Assign Individual Employees
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Attribute-based Assignment */}
        {assignmentMode === 'attribute' && (
          <div className="space-y-6">
            <div>
              <h4 className="font-medium mb-4">Define Employee Criteria</h4>
              <p className="text-sm text-gray-600 mb-4">
                Set attribute conditions using AND logic. All employees matching these criteria will be automatically assigned to this geofence.
              </p>
              
              <div className="space-y-4">
                {attributeConditions.map((condition, index) => (
                  <div key={condition.id} className="border rounded-lg p-4 bg-gray-50">
                    <div className="flex items-center gap-4">
                      {/* Condition Label */}
                      <div className="text-sm font-medium text-gray-600 min-w-[60px]">
                        {index === 0 ? 'Where' : 'AND'}
                      </div>
                      
                      {/* Attribute Type Dropdown */}
                      <div className="flex-1">
                        <Label className="text-xs text-gray-500 mb-1 block">Attribute Type</Label>
                        <Select
                          value={condition.attributeType}
                          onValueChange={(value) => updateAttributeCondition(condition.id, 'attributeType', value)}
                        >
                          <SelectTrigger className="h-9">
                            <SelectValue placeholder="Select attribute type" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="department">Department</SelectItem>
                            <SelectItem value="location">Location</SelectItem>
                            <SelectItem value="workerType">Worker Type</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      
                      <div className="text-sm text-gray-400">is</div>
                      
                      {/* Attribute Value Dropdown */}
                      <div className="flex-1">
                        <Label className="text-xs text-gray-500 mb-1 block">Attribute Value</Label>
                        <Select
                          value={condition.attributeValue}
                          onValueChange={(value) => updateAttributeCondition(condition.id, 'attributeValue', value)}
                          disabled={!condition.attributeType}
                        >
                          <SelectTrigger className="h-9">
                            <SelectValue placeholder={condition.attributeType ? "Select value" : "Select type first"} />
                          </SelectTrigger>
                          <SelectContent>
                            {getValueOptions(condition.attributeType).map((option) => (
                              <SelectItem key={option.value} value={option.value}>
                                {option.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      
                      {/* Remove Condition Button */}
                      {attributeConditions.length > 1 && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => removeAttributeCondition(condition.id)}
                          className="text-red-500 hover:text-red-700 p-1"
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
                
                {/* Add Condition Button */}
                <div className="flex justify-start">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={addAttributeCondition}
                    className="text-blue-600 border-blue-200 hover:bg-blue-50"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Add AND Condition
                  </Button>
                </div>
              </div>

              {/* Live Preview of Matching Employees */}
              {(() => {
                const matchingEmployees = getEmployeesMatchingAttributes();
                const validConditions = attributeConditions.filter(c => c.attributeType && c.attributeValue);
                
                if (validConditions.length > 0) {
                  return (
                    <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                      <h5 className="font-medium text-sm mb-2 text-blue-900">Matching Employees</h5>
                      <div className="flex items-center gap-2 mb-3">
                        <Badge variant="secondary" className="bg-blue-100 text-blue-800">
                          {matchingEmployees.length} employees match
                        </Badge>
                        {validConditions.map((condition, index) => (
                          <Badge key={condition.id} variant="outline" className="text-xs">
                            {condition.attributeType}: {condition.attributeValue}
                          </Badge>
                        ))}
                      </div>
                      {matchingEmployees.length > 0 && (
                        <div className="text-xs text-blue-700">
                          <strong>Sample employees:</strong> {matchingEmployees.slice(0, 3).map((emp: any) => 
                            `${emp.first_name || ''} ${emp.last_name || ''}`.trim() || emp.employee_number || emp.user_name
                          ).join(', ')}
                          {matchingEmployees.length > 3 && ` and ${matchingEmployees.length - 3} more...`}
                        </div>
                      )}
                    </div>
                  );
                }
                return null;
              })()}
            </div>
          </div>
        )}

        {/* Employee Selection Mode */}
        {assignmentMode === 'employee' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Label className="text-sm sm:text-base font-medium">
                Select Employees ({selectedEmployees.size} selected)
              </Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsEmployeeListExpanded(!isEmployeeListExpanded)}
                className="text-xs sm:text-sm"
              >
                {isEmployeeListExpanded ? (
                  <>
                    <ChevronUp className="w-3 h-3 sm:w-4 sm:h-4 mr-1" />
                    Hide List
                  </>
                ) : (
                  <>
                    <ChevronDown className="w-3 h-3 sm:w-4 sm:h-4 mr-1" />
                    Show List
                  </>
                )}
              </Button>
            </div>
            
            {isEmployeeListExpanded && (
              <div className="space-y-4">
                {/* Search */}
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <Input
                    placeholder="Search employees..."
                    value={searchTerm}
                    onChange={(e) => {
                      setSearchTerm(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="pl-10 text-sm"
                  />
                </div>
                
                {/* Employee List */}
                <div className="space-y-2 max-h-96 overflow-y-auto border rounded-lg p-3">
                  {currentEmployees.length === 0 ? (
                    <p className="text-sm text-gray-500 text-center py-4">No employees found</p>
                  ) : (
                    currentEmployees.map((employee: any) => {
                      const employeeId = employee.employee_number || employee.user_name;
                      const isSelected = selectedEmployees.has(employeeId);
                      
                      return (
                        <div
                          key={employeeId}
                          className="flex items-center space-x-3 p-2 border rounded cursor-pointer hover:bg-gray-50"
                          onClick={() => toggleEmployeeSelection(employeeId)}
                        >
                          <Checkbox
                            checked={isSelected}
                            readOnly
                          />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium truncate">
                              {employee.first_name} {employee.last_name}
                            </p>
                            <p className="text-xs text-gray-500 truncate">
                              {employee.designation_name} • ID: {employeeId}
                            </p>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
                
                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-2 text-sm">
                    <span className="text-gray-500">
                      Showing {startIndex + 1}-{Math.min(endIndex, filteredEmployees.length)} of {filteredEmployees.length}
                    </span>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                        disabled={currentPage === 1}
                      >
                        Previous
                      </Button>
                      <span className="self-center">
                        Page {currentPage} of {totalPages}
                      </span>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                        disabled={currentPage === totalPages}
                      >
                        Next
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}