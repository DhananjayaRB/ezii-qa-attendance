import { ReactNode } from 'react';
import React from 'react';
import { usePermissions } from '@/contexts/PermissionContext';
import { type MenuKey } from '../../types/shared';

interface PermissionGateProps {
  children: ReactNode;
  menuKey: MenuKey;
  action?: 'view' | 'modify';
  fallback?: ReactNode;
}

// General permission gate component
export function PermissionGate({ 
  children, 
  menuKey, 
  action = 'view', 
  fallback = null 
}: PermissionGateProps) {
  const { hasPermission } = usePermissions();
  
  if (!hasPermission(menuKey, action)) {
    return <>{fallback}</>;
  }
  
  return <>{children}</>;
}

// Convenience components for common use cases
interface MenuPermissionProps {
  children: ReactNode;
  menuKey: MenuKey;
  fallback?: ReactNode;
}

export function CanView({ children, menuKey, fallback = null }: MenuPermissionProps) {
  return (
    <PermissionGate menuKey={menuKey} action="view" fallback={fallback}>
      {children}
    </PermissionGate>
  );
}

export function CanModify({ children, menuKey, fallback = null }: MenuPermissionProps) {
  return (
    <PermissionGate menuKey={menuKey} action="modify" fallback={fallback}>
      {children}
    </PermissionGate>
  );
}

// Disabled state wrapper for buttons/inputs when no permission
interface DisableableProps {
  children: ReactNode;
  menuKey: MenuKey;
  action?: 'view' | 'modify';
  disabledMessage?: string;
}

export function DisableIfNoPermission({ 
  children, 
  menuKey, 
  action = 'modify',
  disabledMessage = 'No permission' 
}: DisableableProps) {
  const { hasPermission } = usePermissions();
  const hasAccess = hasPermission(menuKey, action);
  
  // Clone children and add disabled prop if it's a React element
  if (!hasAccess && typeof children === 'object' && children !== null && 'props' in children) {
    const childElement = children as React.ReactElement;
    return React.cloneElement(childElement, {
      ...childElement.props,
      disabled: true,
      title: disabledMessage,
    });
  }
  
  return <>{children}</>;
}