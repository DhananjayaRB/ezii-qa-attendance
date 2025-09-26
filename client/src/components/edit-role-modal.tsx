import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Shield, Users, Settings } from "lucide-react";
import { ApplyRoleToSection, ApplyRoleToData } from "./ApplyRoleToSection";
import { adminViewItems, employeeViewItems } from "@/lib/permissionsCatalog";
import type { MenuKey } from "../types/shared";

interface Role {
  id: number;
  name: string;
  permissions: Record<string, string>;
  applyRoleTo: ApplyRoleToData;
  assignedCount: number;
  isDefault: boolean;
  organizationId: number;
  createdAt: string;
  updatedAt: string;
}

interface EditRoleModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  role: Role;
}

export function EditRoleModal({ open, onOpenChange, role }: EditRoleModalProps) {
  const [roleName, setRoleName] = useState("");
  const [permissions, setPermissions] = useState<Record<MenuKey, 'View' | 'Modify'>>({} as Record<MenuKey, 'View' | 'Modify'>);
  const [applyRoleTo, setApplyRoleTo] = useState<ApplyRoleToData>({ mode: "all" });
  const { toast } = useToast();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (role) {
      setRoleName(role.name);
      
      // Role.permissions from API has old format like { "Dashboard": "View" }
      // We need to convert this to the proper catalog format
      const convertedPermissions: Record<MenuKey, 'View' | 'Modify'> = {} as Record<MenuKey, 'View' | 'Modify'>;
      
      // If role.permissions is in old string format (from legacy data)
      Object.entries(role.permissions || {}).forEach(([key, value]) => {
        if (typeof value === 'string' && (value === 'View' || value === 'Modify')) {
          // Handle legacy key conversions
          if (key === 'Dashboard') {
            // Skip ambiguous Dashboard key - let user set proper permissions
            return;
          }
          convertedPermissions[key as MenuKey] = value;
        } else if (typeof value === 'object' && value !== null) {
          // Handle modern API format { canView: boolean, canModify: boolean }
          const permission = value as { canView: boolean; canModify: boolean };
          if (permission.canModify) {
            convertedPermissions[key as MenuKey] = 'Modify';
          } else if (permission.canView) {
            convertedPermissions[key as MenuKey] = 'View';
          }
        }
      });
      
      console.log('🔍 Converted permissions for form:', convertedPermissions);
      setPermissions(convertedPermissions);
      setApplyRoleTo(role.applyRoleTo || { mode: "all" });
    }
  }, [role]);

  const handlePermissionChange = (menuKey: MenuKey, permissionType: string) => {
    setPermissions(prev => {
      const newPermissions = { ...prev };
      
      if (permissionType === "Modify") {
        // If setting Modify, also set View implicitly
        newPermissions[menuKey] = "Modify";
      } else if (permissionType === "View") {
        // If setting View and it's already Modify, keep Modify
        if (newPermissions[menuKey] === "Modify") {
          return prev;
        }
        newPermissions[menuKey] = "View";
      } else {
        // Remove permission
        delete newPermissions[menuKey];
      }
      
      return newPermissions;
    });
  };

  const updateRoleMutation = useMutation({
    mutationFn: async (roleData: any) => {
      // First update the role basic info (name, applyRoleTo, etc.)
      const { permissions, ...roleInfo } = roleData;
      await apiRequest("PUT", `/api/roles/${role.id}`, roleInfo);
      
      // Define valid MenuKey values from our catalog
      const validMenuKeys = new Set([
        'dashboard', 'employee_dashboard', 'mark_attendance', 'optional_holidays',
        'modifications_approvals', 'roster_management', 'overtime_summary', 
        'attendance_for_payrun', 'provisional_attendance_data', 'attendance_biometric_records',
        'attendance_configuration', 'attendance_framework', 'attendance_cut_off',
        'geo_fence_configuration', 'roles', 'workflow', 'history_migration',
        'biometric_device_integration', 'reports'
      ]);

      // Then update permissions separately with correct format
      const permissionsPayload: Record<string, { canView: boolean; canModify: boolean }> = {};
      Object.entries(permissions).forEach(([menuKey, permission]) => {
        // Skip display labels that might have gotten into state
        if (menuKey === 'Dashboard' || menuKey === 'Mark Attendance' || 
            menuKey === 'Optional Holidays' || menuKey === 'Employee Dashboard' ||
            menuKey === 'Admin Dashboard') {
          console.log(`🚫 Skipping display label: "${menuKey}"`);
          return;
        }
        
        // Only send valid MenuKey values
        if (!validMenuKeys.has(menuKey)) {
          console.log(`🚫 Skipping invalid MenuKey: "${menuKey}"`);
          return;
        }
        
        permissionsPayload[menuKey] = {
          canView: permission === 'View' || permission === 'Modify',
          canModify: permission === 'Modify'
        };
      });
      
      console.log('📝 Sending permissions payload:', permissionsPayload);
      console.log('📝 Valid keys being sent:', Object.keys(permissionsPayload));
      
      await apiRequest("POST", `/api/roles/${role.id}/permissions`, permissionsPayload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/roles"] });
      queryClient.invalidateQueries({ queryKey: [`/api/roles/${role.id}/permissions`] });
      toast({
        title: "Success",
        description: "Role updated successfully",
      });
      onOpenChange(false);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update role",
        variant: "destructive",
      });
    },
  });


  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!roleName.trim()) {
      toast({
        title: "Validation Error",
        description: "Role name is required",
        variant: "destructive",
      });
      return;
    }

    console.log('🔍 Current permissions state:', permissions);
    console.log('🔍 Permission keys:', Object.keys(permissions));

    const roleData = {
      name: role.isDefault ? role.name : roleName.trim(),
      permissions,
      applyRoleTo,
      isDefault: role.isDefault
    };

    updateRoleMutation.mutate(roleData);
  };


  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Edit Role: {role.name}
            {role.isDefault && (
              <Badge variant="outline" className="text-xs">System Role</Badge>
            )}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Role Name */}
          <div className="space-y-2">
            <Label htmlFor="roleName">Role Name *</Label>
            <Input
              id="roleName"
              value={roleName}
              onChange={(e) => setRoleName(e.target.value)}
              placeholder="Enter role name"
              disabled={role.isDefault}
              required
            />
            {role.isDefault && (
              <p className="text-xs text-gray-500">Default role names cannot be changed</p>
            )}
          </div>

          {/* Role Permissions */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Settings className="h-5 w-5" />
                Role Permissions
              </CardTitle>
              <p className="text-sm text-gray-600">
                Select the menu access level for this role. Modify permission includes View access.
              </p>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {/* Admin View Screens */}
                <div>
                  <h4 className="font-medium text-sm sm:text-base text-gray-900 mb-3">Admin View</h4>
                  <p className="text-xs sm:text-sm text-gray-600 mb-4">
                    Admin Dashboard, Process screens, Setup screens, and Reports
                  </p>
                  <div className="grid grid-cols-1 gap-3">
                    {adminViewItems.map((item) => (
                      <div key={item.key} className="flex items-center justify-between p-3 sm:p-4 border rounded-lg" data-testid={`admin-permission-${item.key}`}>
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-sm sm:text-base">{item.label}</span>
                          {permissions[item.key] && (
                            <Badge variant={permissions[item.key] === "Modify" ? "default" : "secondary"} className="text-xs">
                              {permissions[item.key]}
                            </Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-3 sm:gap-4">
                          <div className="flex items-center gap-2">
                            <Switch
                              data-testid={`view-toggle-${item.key}`}
                              checked={permissions[item.key] === "View" || permissions[item.key] === "Modify"}
                              onCheckedChange={(checked) => 
                                handlePermissionChange(item.key, checked ? "View" : "none")
                              }
                            />
                            <Label className="text-xs sm:text-sm">View</Label>
                          </div>
                          <div className="flex items-center gap-2">
                            <Switch
                              data-testid={`modify-toggle-${item.key}`}
                              checked={permissions[item.key] === "Modify"}
                              onCheckedChange={(checked) => 
                                handlePermissionChange(item.key, checked ? "Modify" : "View")
                              }
                            />
                            <Label className="text-xs sm:text-sm">Modify</Label>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Employee View Screens */}
                <div>
                  <h4 className="font-medium text-sm sm:text-base text-gray-900 mb-3">Employee View</h4>
                  <p className="text-xs sm:text-sm text-gray-600 mb-4">
                    Employee Dashboard, Mark Attendance, and Optional Holidays
                  </p>
                  <div className="grid grid-cols-1 gap-3">
                    {employeeViewItems.map((item) => (
                      <div key={item.key} className="flex items-center justify-between p-3 sm:p-4 border rounded-lg" data-testid={`employee-permission-${item.key}`}>
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-sm sm:text-base">{item.label}</span>
                          {permissions[item.key] && (
                            <Badge variant={permissions[item.key] === "Modify" ? "default" : "secondary"} className="text-xs">
                              {permissions[item.key]}
                            </Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-3 sm:gap-4">
                          <div className="flex items-center gap-2">
                            <Switch
                              data-testid={`view-toggle-${item.key}`}
                              checked={permissions[item.key] === "View" || permissions[item.key] === "Modify"}
                              onCheckedChange={(checked) => 
                                handlePermissionChange(item.key, checked ? "View" : "none")
                              }
                            />
                            <Label className="text-xs sm:text-sm">View</Label>
                          </div>
                          <div className="flex items-center gap-2">
                            <Switch
                              data-testid={`modify-toggle-${item.key}`}
                              checked={permissions[item.key] === "Modify"}
                              onCheckedChange={(checked) => 
                                handlePermissionChange(item.key, checked ? "Modify" : "View")
                              }
                            />
                            <Label className="text-xs sm:text-sm">Modify</Label>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Apply Role To */}
          <ApplyRoleToSection
            value={applyRoleTo}
            onChange={setApplyRoleTo}
            roleName={roleName}
          />

          {/* Actions */}
          <div className="flex justify-end gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={updateRoleMutation.isPending}
            >
              {updateRoleMutation.isPending ? "Updating..." : "Update Role"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}