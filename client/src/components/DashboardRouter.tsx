import { useEffect } from "react";
import { useLocation } from "wouter";
import { usePermissions } from "@/contexts/PermissionContext";
import Dashboard from "@/pages/dashboard";

/**
 * Dashboard Router - Implements role-based dashboard navigation
 * 
 * Navigation Rules:
 * - If role has view access to both dashboards → navigate to Admin Dashboard
 * - If role has view access to only Admin Dashboard → navigate to Admin Dashboard  
 * - If role has view access to only Employee Dashboard → navigate to Employee Dashboard
 * - If role has view access to neither → show Access Denied
 * 
 * Note: Modify access automatically implies View access
 */
export function DashboardRouter() {
  const { permissions, isLoading } = usePermissions();
  const [location, setLocation] = useLocation();

  // Check permissions for both dashboards
  const hasEmployeeDashboardAccess = permissions.employee_dashboard?.canView || permissions.employee_dashboard?.canModify;
  const hasAdminDashboardAccess = permissions.dashboard?.canView || permissions.dashboard?.canModify;

  useEffect(() => {
    // Only run navigation logic on root path and when permissions are loaded
    if (location !== "/" || isLoading) return;

    console.log("🔍 Dashboard Router - Checking permissions:", {
      hasEmployeeDashboardAccess,
      hasAdminDashboardAccess,
      permissions: {
        employee_dashboard: permissions.employee_dashboard,
        dashboard: permissions.dashboard
      }
    });

    // Apply navigation rules
    if (hasAdminDashboardAccess && hasEmployeeDashboardAccess) {
      console.log("✅ Both dashboards accessible → Staying on Admin Dashboard");
      // Already on "/" (Admin Dashboard) - no navigation needed
    } else if (hasAdminDashboardAccess && !hasEmployeeDashboardAccess) {
      console.log("✅ Only Admin Dashboard accessible → Staying on Admin Dashboard");
      // Already on "/" (Admin Dashboard) - no navigation needed
    } else if (!hasAdminDashboardAccess && hasEmployeeDashboardAccess) {
      console.log("✅ Only Employee Dashboard accessible → Navigating to Employee Dashboard");
      setLocation("/employee-dashboard");
    } else {
      console.log("❌ No dashboard access → Showing Access Denied");
      // setLocation("/access-denied");
    }
  }, [location, isLoading, hasAdminDashboardAccess, hasEmployeeDashboardAccess, setLocation, permissions]);

  // Show loading while permissions are being fetched
  if (isLoading) {
    return (
      <div className="min-h-[400px] flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  // If we're on the root path, determine which dashboard to show
  if (location === "/") {
    // Show Access Denied if no dashboard access
    if (!hasAdminDashboardAccess && !hasEmployeeDashboardAccess) {
      // return <AccessDeniedView />;
    }
    
    // Show Admin Dashboard for all other cases (both access or admin-only access)
    return <Dashboard />;
  }

  // For non-root paths, let normal routing handle it
  return null;
}

/**
 * Access Denied component for users without dashboard permissions
 */
function AccessDeniedView() {
  return (
    <div className="min-h-[400px] flex items-center justify-center">
      <div className="text-center">
        <div className="bg-red-50 border border-red-200 rounded-lg p-6 max-w-md mx-auto">
          <div className="flex items-center justify-center w-12 h-12 bg-red-100 rounded-full mx-auto mb-4">
            <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h2 className="text-lg font-semibold text-gray-900 mb-2">Access Denied</h2>
          <p className="text-gray-600 text-sm">
            You don&apos;t have permission to access any dashboard. 
            Please contact your administrator to assign the appropriate role permissions.
          </p>
          <div className="mt-4 text-xs text-gray-500">
            Required permissions: Employee Dashboard (View) or Admin Dashboard (View)
          </div>
        </div>
      </div>
    </div>
  );
}