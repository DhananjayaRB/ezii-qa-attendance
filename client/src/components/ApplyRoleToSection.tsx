import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useEmployees } from "@/hooks/useEmployees";
import { useWorkerTypes } from "@/hooks/useWorkerTypes";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { X, Users, Filter } from "lucide-react";

// Use the exact same field mapping function as geofence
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

export interface ApplyRoleToData {
  department?: string[];
  location?: string[];
  worker_type?: string[];
  [key: string]: string[] | undefined;
}

interface ApplyRoleToSectionProps {
  value: ApplyRoleToData;
  onChange: (value: ApplyRoleToData) => void;
  roleName: string;
  disabled?: boolean;
}

export function ApplyRoleToSection({ value, onChange, roleName, disabled = false }: ApplyRoleToSectionProps) {
  const [orgAuth, setOrgAuth] = useState<any>(null);

  // Get orgAuth from localStorage
  useEffect(() => {
    const auth = localStorage.getItem('orgAuth');
    if (auth) {
      setOrgAuth(JSON.parse(auth));
    }
  }, []);

  // Fetch attribute types from RESOLVE API
  const { data: attributeListData } = useQuery({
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
    enabled: !!orgAuth?.token && !disabled,
  });

  // Use the exact same hooks as geofence component - NO destructuring
  const employeeData = useEmployees();
  
  // Use normalized worker types string[] pattern
  const workerTypesQuery = useWorkerTypes();
  const workerTypes = workerTypesQuery.data || [];

  // Get available attributes with fallback
  const getAvailableAttributes = () => {
    let attributeTypes = [];
    
    // Use API data if available
    if (attributeListData && Array.isArray(attributeListData)) {
      attributeTypes = attributeListData.map((attr: any) => ({
        key: attr.name || attr.attribute || attr.key || attr.attribute_name,
        label: attr.displayName || attr.label || attr.name || attr.attribute || attr.display_name || attr.attribute_name
      }));
    } else if (attributeListData?.data && Array.isArray(attributeListData.data)) {
      attributeTypes = attributeListData.data.map((attr: any) => ({
        key: attr.name || attr.attribute || attr.key || attr.attribute_name,
        label: attr.displayName || attr.label || attr.name || attr.attribute || attr.display_name || attr.attribute_name
      }));
    } else {
      // Fallback attributes
      attributeTypes = [
        { key: 'department', label: 'Department' },
        { key: 'location', label: 'Location' }
      ];
    }
    
    // Always add worker_type
    attributeTypes.push({ key: 'worker_type', label: 'Worker Type' });
    
    return attributeTypes;
  };

  // Get field mapping and employee records - exact same as geofence
  const fieldMapping = employeeData?.data ? getFieldMapping(employeeData.data) : {};
  const employees = employeeData?.data?.data?.data || [];

  // Use exact same value extraction logic as geofence
  const getAttributeValues = (attributeKey: string) => {
    if (attributeKey === 'worker_type') {
      // Use normalized string[] array directly
      return workerTypes.map((workerType: string) => ({
        value: workerType,
        label: workerType
      }));
    }

    if (!employees || employees.length === 0) return [];

    const uniqueValues = new Set<string>();

    // Use dynamic field mapping for department and location - exact same as geofence
    const dynamicFieldName = attributeKey === 'department' ? fieldMapping.department : 
                            attributeKey === 'location' ? fieldMapping.location : null;

    if (dynamicFieldName) {
      employees.forEach((emp: any) => {
        const value = emp[dynamicFieldName];
        if (value) uniqueValues.add(value);
      });
    } else {
      // Fallback to extracting unique values from employee data
      switch (attributeKey) {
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
          break;
      }
    }

    return Array.from(uniqueValues).sort().map(value => ({
      value,
      label: value
    }));
  };

  // Handle attribute selection change
  const handleAttributeChange = (attributeKey: string, selectedValues: string[]) => {
    const newValue = {
      ...value,
      [attributeKey]: selectedValues.length > 0 ? selectedValues : undefined
    };
    
    // Clean up undefined values
    Object.keys(newValue).forEach(key => {
      if (newValue[key] === undefined) {
        delete newValue[key];
      }
    });
    
    onChange(newValue);
  };

  // Remove a specific value from an attribute
  const removeAttributeValue = (attributeKey: string, valueToRemove: string) => {
    const currentValues = value[attributeKey] || [];
    const newValues = currentValues.filter(val => val !== valueToRemove);
    handleAttributeChange(attributeKey, newValues);
  };

  // Special case: Disable for Reporting Manager
  const isReportingManager = roleName === "Reporting Manager";
  const shouldDisable = disabled || isReportingManager;
  const availableAttributes = getAvailableAttributes();

  if (shouldDisable) {
    return (
      <Card className={disabled ? "opacity-50" : ""}>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Users className="h-5 w-5" />
            Apply Role To
          </CardTitle>
          <p className="text-sm text-gray-600">
            {isReportingManager 
              ? "Data access is automatically derived from reporting structure for Reporting Manager role."
              : "Set data access filters for this role. Leave empty for full access."
            }
          </p>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-gray-500">
            {isReportingManager 
              ? "The Apply Role To section is disabled for Reporting Manager. Data visibility is controlled by the organizational reporting structure."
              : "Role-based data filtering is not available in this context."
            }
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <Users className="h-5 w-5" />
          Apply Role To
        </CardTitle>
        <p className="text-sm text-gray-600">
          Configure data access filters for this role. Select specific values or leave as "All" for full access.
        </p>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Attribute Filters */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-sm font-medium text-gray-700">
            <Filter className="h-4 w-4" />
            Employee Attributes
          </div>
          
          {availableAttributes.map(({ key, label }) => (
            <div key={key} className="space-y-2">
              <Label className="text-sm font-medium">{label}</Label>
              <AttributeMultiSelect
                attributeKey={key}
                attributeLabel={label}
                availableValues={getAttributeValues(key)}
                selectedValues={value[key] || []}
                onSelectionChange={(values) => handleAttributeChange(key, values)}
                onRemoveValue={(valueToRemove) => removeAttributeValue(key, valueToRemove)}
              />
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

// Multi-select Attribute Component
interface AttributeMultiSelectProps {
  attributeKey: string;
  attributeLabel: string;
  availableValues: { value: string; label: string }[];
  selectedValues: string[];
  onSelectionChange: (values: string[]) => void;
  onRemoveValue: (value: string) => void;
}

function AttributeMultiSelect({ 
  attributeKey, 
  attributeLabel,
  availableValues, 
  selectedValues, 
  onSelectionChange,
  onRemoveValue 
}: AttributeMultiSelectProps) {
  const [open, setOpen] = useState(false);

  const handleToggleValue = (value: string) => {
    const newSelection = selectedValues.includes(value)
      ? selectedValues.filter(v => v !== value)
      : [...selectedValues, value];
    onSelectionChange(newSelection);
  };

  const getDisplayText = () => {
    if (selectedValues.length === 0) {
      return "All";
    }
    if (selectedValues.length === 1) {
      return selectedValues[0];
    }
    return `${selectedValues.length} selected`;
  };

  return (
    <div className="space-y-3">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className="w-full justify-between"
            data-testid={`select-${attributeKey}-trigger`}
          >
            {getDisplayText()}
            <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-full p-0" align="start">
          <Command>
            <CommandInput placeholder={`Search ${attributeLabel.toLowerCase()}...`} data-testid={`search-${attributeKey}`} />
            <CommandList>
              <CommandEmpty>No {attributeLabel.toLowerCase()} found.</CommandEmpty>
              <CommandGroup>
                {availableValues.map((option) => (
                  <CommandItem
                    key={option.value}
                    value={option.value}
                    onSelect={() => handleToggleValue(option.value)}
                    data-testid={`${attributeKey}-option-${option.value.toLowerCase().replace(/\s+/g, '-')}`}
                  >
                    <Check
                      className={cn(
                        "mr-2 h-4 w-4",
                        selectedValues.includes(option.value) ? "opacity-100" : "opacity-0"
                      )}
                    />
                    {option.label}
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      
      {/* Selected Value Pills */}
      {selectedValues.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {selectedValues.map((value) => (
            <Badge
              key={value}
              variant="secondary"
              className="flex items-center gap-1 pr-1"
            >
              {value}
              <Button
                variant="ghost"
                size="sm"
                className="h-auto p-0 ml-1 hover:bg-transparent"
                onClick={() => onRemoveValue(value)}
                data-testid={`remove-${attributeKey}-${value.toLowerCase().replace(/\s+/g, '-')}`}
              >
                <X className="h-3 w-3" />
              </Button>
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}