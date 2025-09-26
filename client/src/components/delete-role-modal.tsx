import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, Users } from "lucide-react";

interface Role {
  id: number;
  name: string;
  permissions: Record<string, string>;
  applyRoleTo: any;
  assignedCount: number;
  isDefault: boolean;
  organizationId: number;
  createdAt: string;
  updatedAt: string;
}

interface DeleteRoleModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  role: Role;
  onConfirm: () => void;
  isLoading: boolean;
}

export function DeleteRoleModal({ open, onOpenChange, role, onConfirm, isLoading }: DeleteRoleModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-red-600">
            <AlertTriangle className="h-5 w-5" />
            Delete Role
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <span className="font-medium">Role:</span>
              <span>{role.name}</span>
              {role.isDefault && (
                <Badge variant="outline" className="text-xs">System</Badge>
              )}
            </div>
            
            {role.assignedCount > 0 && (
              <div className="flex items-center gap-2 text-sm text-red-700">
                <Users className="h-4 w-4" />
                <span>{role.assignedCount} employee{role.assignedCount !== 1 ? 's' : ''} currently assigned to this role</span>
              </div>
            )}
          </div>

          <div className="text-sm text-gray-600">
            <p className="font-medium mb-2">This action will:</p>
            <ul className="list-disc list-inside space-y-1 text-sm">
              <li>Permanently remove the role from the system</li>
              {role.assignedCount > 0 && (
                <li className="text-red-600">Unassign {role.assignedCount} employee{role.assignedCount !== 1 ? 's' : ''} from this role</li>
              )}
              <li>Remove the role from any workflow configurations</li>
              <li className="font-medium text-red-600">This action cannot be undone</li>
            </ul>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={onConfirm}
              disabled={isLoading}
            >
              {isLoading ? "Deleting..." : "Delete Role"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}