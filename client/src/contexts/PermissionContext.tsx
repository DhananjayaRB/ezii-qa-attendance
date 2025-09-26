import { createContext, useContext, ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import { type MenuKey } from '../types/shared';

// Permission types
type PermissionLevel = {
  canView: boolean;
  canModify: boolean;
};

type PermissionsMap = Record<MenuKey, PermissionLevel>;

interface PermissionContextType {
  permissions: PermissionsMap;
  isLoading: boolean;
  hasPermission: (menuKey: MenuKey, action?: 'view' | 'modify') => boolean;
  canView: (menuKey: MenuKey) => boolean;
  canModify: (menuKey: MenuKey) => boolean;
}

const PermissionContext = createContext<PermissionContextType | null>(null);

interface PermissionProviderProps {
  children: ReactNode;
}

export function PermissionProvider({ children }: PermissionProviderProps) {
  const { orgAuth } = useAuth();
  
  // Fetch roles to find the user's role by roleName from localStorage
  const { data: roles = [], isLoading: rolesLoading } = useQuery<any[]>({
    queryKey: ["/api/roles"],
    enabled: !!orgAuth?.roleName && !!orgAuth?.orgId,
    staleTime: 5 * 60 * 1000, // Cache roles for 5 minutes
    retry: 2,
  });

  // Find the user's role by matching roleName from localStorage
  const userRole = roles.find((role: any) => 
    role.name.toLowerCase() === orgAuth?.roleName?.toLowerCase()
  );

  // Fetch user permissions based on their role found by roleName
  const { data: permissions = {}, isLoading: permissionsLoading, error } = useQuery<PermissionsMap>({
    queryKey: [`/api/roles/${userRole?.id}/permissions`],
    enabled: !!userRole?.id && !!orgAuth?.orgId,
    staleTime: 5 * 60 * 1000, // Cache permissions for 5 minutes
    retry: 2,
    select: (rawData: unknown): PermissionsMap => {
      // The API returns the permissions object directly from Task 2
      console.debug('🔐 Raw permissions data received:', rawData);
      return rawData as PermissionsMap;
    },
  });

  const isLoading = rolesLoading || permissionsLoading;

  // Debug logging for permission provider state
  if (orgAuth) {
    console.debug('🔍 PermissionProvider state:', {
      roleName: orgAuth.roleName,
      matchedRole: userRole ? `${userRole.name} (ID: ${userRole.id})` : 'Not found',
      orgId: orgAuth.orgId,
      rolesCount: roles.length,
      enabled: !!userRole?.id && !!orgAuth?.orgId,
      isLoading,
      hasError: !!error,
      permissionCount: Object.keys(permissions || {}).length
    });
  }

  // Handle errors and success via useEffect instead of query callbacks
  if (error) {
    console.error('❌ Failed to fetch permissions:', error);
  }
  if (permissions && Object.keys(permissions).length > 0) {
    console.debug('✅ Permissions loaded successfully:', permissions);
  }

  // Permission check functions with MenuKey typing
  const hasPermission = (menuKey: MenuKey, action: 'view' | 'modify' = 'view'): boolean => {
    // Return false while loading to avoid flicker
    if (isLoading) return false;
    
    // Ensure permissions is properly typed as PermissionsMap
    const typedPermissions = permissions as PermissionsMap;
    const permission = typedPermissions[menuKey];
    if (!permission) return false;
    
    // canModify implies canView
    return action === 'view' 
      ? (permission.canView || permission.canModify)
      : permission.canModify;
  };

  const canView = (menuKey: MenuKey): boolean => {
    return hasPermission(menuKey, 'view');
  };

  const canModify = (menuKey: MenuKey): boolean => {
    return hasPermission(menuKey, 'modify');
  };

  const value: PermissionContextType = {
    permissions: permissions as PermissionsMap,
    isLoading,
    hasPermission,
    canView,
    canModify,
  };

  return (
    <PermissionContext.Provider value={value}>
      {children}
    </PermissionContext.Provider>
  );
}

export function usePermissions(): PermissionContextType {
  const context = useContext(PermissionContext);
  if (!context) {
    throw new Error('usePermissions must be used within a PermissionProvider');
  }
  return context;
}