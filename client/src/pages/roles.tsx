import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Plus, Edit, Trash2, Users } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { CreateRoleModal } from "@/components/create-role-modal";
import { EditRoleModal } from "@/components/edit-role-modal";
import { DeleteRoleModal } from "@/components/delete-role-modal";
import { useToast } from "@/hooks/use-toast";
import { formatDate } from "@/lib/dateUtils";


interface Role {
  id: number;
  name: string;
  permissions: Record<string, string>;
  applyRoleTo: any;
  assignedCount: number;
  isDefault: boolean;
  organizationId: number;
  createdBy: string | null;
  createdByName: string | null;
  createdAt: string;
  updatedAt: string;
}

export default function Roles() {
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Get current user role from localStorage
  const orgAuth = JSON.parse(localStorage.getItem('orgAuth') || '{}');
  const currentUserRole = orgAuth.roleName || '';

  // Fetch roles
  const { data: roles = [], isLoading } = useQuery<Role[]>({
    queryKey: ["/api/roles"],
    retry: false,
  });


  // Delete role mutation
  const deleteRoleMutation = useMutation({
    mutationFn: (roleId: number) => apiRequest("DELETE", `/api/roles/${roleId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/roles"] });
      toast({
        title: "Success",
        description: "Role deleted successfully",
      });
      setDeleteModalOpen(false);
      setSelectedRole(null);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete role",
        variant: "destructive",
      });
    },
  });

  const handleEdit = (role: Role) => {
    setSelectedRole(role);
    setEditModalOpen(true);
  };

  const handleDelete = (role: Role) => {
    if (role.isDefault) {
      toast({
        title: "Cannot Delete",
        description: "Default roles cannot be deleted",
        variant: "destructive",
      });
      return;
    }
    setSelectedRole(role);
    setDeleteModalOpen(true);
  };

  const confirmDelete = () => {
    if (selectedRole) {
      deleteRoleMutation.mutate(selectedRole.id);
    }
  };

  const getPermissionBadge = (permissions: Record<string, string>) => {
    const modifyCount = Object.values(permissions).filter(p => p === "Modify").length;
    const viewCount = Object.values(permissions).filter(p => p === "View").length;
    const totalCount = modifyCount + viewCount;
    
    return (
      <div className="flex gap-1">
        <Badge variant="outline" className="text-xs">
          {totalCount} menu{totalCount !== 1 ? 's' : ''}
        </Badge>
        {modifyCount > 0 && (
          <Badge variant="default" className="text-xs bg-blue-100 text-blue-800">
            {modifyCount} modify
          </Badge>
        )}
        {viewCount > 0 && (
          <Badge variant="secondary" className="text-xs">
            {viewCount} view
          </Badge>
        )}
      </div>
    );
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="h-64 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Roles</h1>
          <p className="text-gray-600 mt-1">Manage user roles and permissions</p>
        </div>
        <Button
          onClick={() => setCreateModalOpen(true)}
          className="flex items-center gap-2"
        >
          <Plus className="h-4 w-4" />
          Create Role
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Role Management
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Role Name</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Permissions</TableHead>
                <TableHead>Created By</TableHead>
                <TableHead>Created</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {roles.map((role: Role) => (
                <TableRow key={role.id}>
                  <TableCell className="font-medium">
                    <div className="flex items-center gap-2">
                      {role.name}
                      {role.isDefault && (
                        <Badge variant="outline" className="text-xs">
                          System
                        </Badge>
                      )}
                      {role.name === currentUserRole && (
                        <Badge variant="default" className="text-xs bg-green-100 text-green-800">
                          Your Role
                        </Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    {role.isDefault ? (
                      <Badge variant="secondary">Default</Badge>
                    ) : (
                      <Badge variant="outline">Custom</Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    {getPermissionBadge(role.permissions)}
                  </TableCell>
                  <TableCell className="text-gray-600">
                    {role.createdByName || "System"}
                  </TableCell>
                  <TableCell className="text-gray-500">
                    {formatDate(role.createdAt)}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEdit(role)}
                        className="h-8 w-8 p-0"
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      {!role.isDefault && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(role)}
                          className="h-8 w-8 p-0 text-red-600 hover:text-red-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {roles.length === 0 && (
            <div className="text-center py-8 text-gray-500">
              <Users className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <p>No roles found</p>
              <p className="text-sm">Create your first role to get started</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Modals */}
      <CreateRoleModal
        open={createModalOpen}
        onOpenChange={setCreateModalOpen}
      />

      {selectedRole && (
        <>
          <EditRoleModal
            open={editModalOpen}
            onOpenChange={setEditModalOpen}
            role={selectedRole}
          />

          <DeleteRoleModal
            open={deleteModalOpen}
            onOpenChange={setDeleteModalOpen}
            role={selectedRole}
            onConfirm={confirmDelete}
            isLoading={deleteRoleMutation.isPending}
          />
        </>
      )}
    </div>
  );
}