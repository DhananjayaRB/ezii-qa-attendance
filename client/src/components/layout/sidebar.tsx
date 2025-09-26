import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/useAuth";
import { usePermissions } from "@/contexts/PermissionContext";
import { MenuKey } from "../../types/shared";
import { 
  Clock,
  LayoutDashboard,
  Users,
  Calendar,
  FileChartColumn,
  Settings,
  UserCheck,
  MapPin,
  LogOut,
  ChevronDown,
  ChevronRight,
  Building2,
  Activity,
  BarChart3,
  MessageSquare,
  User,
  Bell,
  Fingerprint,
  Globe
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useState, useMemo, useEffect } from "react";

interface SidebarProps {
  onNavigate?: () => void;
}

export function Sidebar({ onNavigate }: SidebarProps = {}) {
  const [location, navigate] = useLocation();
  const { user } = useAuth();
  const { hasPermission, permissions, isLoading } = usePermissions();
  const [isSetupExpanded, setIsSetupExpanded] = useState(false);
  const [isProcessesExpanded, setIsProcessesExpanded] = useState(false);
  const [isReportsExpanded, setIsReportsExpanded] = useState(false);
  
  // Track manual user interactions to prevent auto-override
  const [manuallyExpandedSections, setManuallyExpandedSections] = useState<Set<string>>(new Set());
  
  // State for selected view with localStorage persistence
  const [selectedView, setSelectedView] = useState<'admin' | 'employee'>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('sidebar-selected-view');
      return saved === 'employee' ? 'employee' : 'admin';
    }
    return 'admin';
  });

  // Permission checks
  const hasEmployeeDashboardAccess = permissions.employee_dashboard?.canView || permissions.employee_dashboard?.canModify;
  const hasAdminDashboardAccess = permissions.dashboard?.canView || permissions.dashboard?.canModify;
  
  // Check if user has access to both views (for toggle display)
  const hasBothAccess = hasAdminDashboardAccess && hasEmployeeDashboardAccess;
  
  // Route-based view determination
  const routeView = useMemo(() => {
    const employeeRoutes = ['/employee-dashboard', '/employee-attendance', '/employee-holidays'];
    const adminRoutes = ['/', '/roles', '/reports', '/configuration', '/attendance-framework', '/cutoff', '/geofencing', '/workflow', '/history-migration', '/biometric-device-integration', '/api-call-history', '/modifications-approvals', '/roster-management', '/overtime-summary', '/attendance-for-payrun', '/provisional-attendance-data', '/attendance-biometric-records'];
    
    if (employeeRoutes.includes(location)) {
      return 'employee';
    }
    if (adminRoutes.includes(location) || location.startsWith('/reports/')) {
      return 'admin';
    }
    return null;
  }, [location]);
  
  // Effective view: routeView takes precedence, then selectedView
  const effectiveView = useMemo(() => {
    if (isLoading) {
      return null; // Return null during loading to prevent flicker
    }
    
    // If user has both access types, use route-aware logic
    if (hasBothAccess) {
      return routeView || selectedView;
    }
    
    // If user has only one access type, show that view
    if (hasAdminDashboardAccess) {
      return 'admin';
    } else if (hasEmployeeDashboardAccess) {
      return 'employee';
    } else {
      return 'minimal';
    }
  }, [isLoading, hasBothAccess, routeView, selectedView, hasAdminDashboardAccess, hasEmployeeDashboardAccess]);
  
  // Handle view switching
  const handleViewToggle = (newView: 'admin' | 'employee') => {
    setSelectedView(newView);
    localStorage.setItem('sidebar-selected-view', newView);
    
    // Navigate to default route if current route is not compatible with target view
    const employeeRoutes = ['/employee-dashboard', '/employee-attendance', '/employee-holidays'];
    const isCurrentRouteEmployee = employeeRoutes.includes(location);
    const isCurrentRouteAdmin = !isCurrentRouteEmployee;
    
    if (newView === 'employee' && isCurrentRouteAdmin) {
      navigate('/employee-dashboard');
    } else if (newView === 'admin' && isCurrentRouteEmployee) {
      navigate('/');
    }
  };

  // Permission string to MenuKey mapping
  const permissionToMenuKey: Record<string, MenuKey> = {
    "Dashboard": "dashboard",
    "Employee Dashboard": "employee_dashboard",
    "Mark Attendance": "mark_attendance", 
    "Optional Holidays": "optional_holidays",
    "Modifications & Approvals": "modifications_approvals",
    "Roster Management": "roster_management",
    "Overtime Summary": "overtime_summary",
    "Attendance For Payrun": "attendance_for_payrun",
    "Provisional Attendance Data": "provisional_attendance_data", 
    "Attendance Biometric Records": "attendance_biometric_records",
    "Attendance Configuration": "attendance_configuration",
    "Attendance Framework": "attendance_framework",
    "Attendance Cut Off": "attendance_cut_off",
    "Geo-Fence Configuration": "geo_fence_configuration",
    "Roles": "roles",
    "Workflow": "workflow", 
    "History Migration": "history_migration",
    "Biometric Device Integration": "biometric_device_integration",
    "Reports": "reports"
  };

  // Check if user has view permission for a menu item
  const canViewMenuItem = (permissionKey: string): boolean => {
    const menuKey = permissionToMenuKey[permissionKey];
    if (!menuKey) {
      console.warn(`No MenuKey mapping found for permission: ${permissionKey}`);
      return false;
    }
    return hasPermission(menuKey, 'view');
  };

  const handleLogout = () => {
    window.location.href = "/api/logout";
  };

  // Admin navigation items
  const adminNavigationItems = [
    {
      href: "/",
      icon: LayoutDashboard,
      label: "Admin Dashboard",
      permission: "Dashboard"
    }
  ].filter(item => canViewMenuItem(item.permission));

  // Employee navigation items
  const employeeNavigationItems = [
    {
      href: "/employee-dashboard",
      icon: User,
      label: "Employee Dashboard", 
      permission: "Employee Dashboard"
    }
  ].filter(item => canViewMenuItem(item.permission));

  // Employee-specific navigation items
  const employeeItems = [
    {
      href: "/employee-attendance",
      icon: Clock,
      label: "Mark Attendance", 
      permission: "Mark Attendance"
    },
    {
      href: "/employee-holidays",
      icon: Calendar,
      label: "Optional Holidays",
      permission: "Optional Holidays"  
    }
  ].filter(item => canViewMenuItem(item.permission));

  const processItems = [
    {
      href: "/modifications-approvals",
      icon: UserCheck,
      label: "Modifications & Approvals",
      permission: "Modifications & Approvals"
    },
    {
      href: "/roster-management", 
      icon: Calendar,
      label: "Roster Management",
      permission: "Roster Management"
    },
    {
      href: "/overtime-summary",
      icon: Clock,
      label: "Overtime Summary",
      permission: "Overtime Summary"
    },
    {
      href: "/attendance-for-payrun",
      icon: FileChartColumn,
      label: "Attendance for Payrun",
      permission: "Attendance For Payrun"
    },
    {
      href: "/provisional-attendance-data",
      icon: Building2,
      label: "Provisional Attendance Data",
      permission: "Provisional Attendance Data"
    },
    {
      href: "/attendance-biometric-records",
      icon: Fingerprint,
      label: "Attendance Biometric Records",
      permission: "Attendance Biometric Records"
    }
  ].filter(item => canViewMenuItem(item.permission));

  const setupItems = [
    {
      href: "/configuration",
      icon: Settings,
      label: "Attendance Configuration",
      permission: "Attendance Configuration"
    },
    {
      href: "/attendance-framework",
      icon: Building2,
      label: "Attendance Framework",
      permission: "Attendance Framework"
    },
    {
      href: "/cutoff",
      icon: Calendar,
      label: "Attendance Cut-Off",
      permission: "Attendance Cut Off"
    },
    {
      href: "/geofencing",
      icon: MapPin,
      label: "Geo Fence Configuration",
      permission: "Geo-Fence Configuration"
    },
    {
      href: "/roles",
      icon: Users,
      label: "Roles",
      permission: "Roles"
    },
    {
      href: "/workflow", 
      icon: Activity,
      label: "Workflow",
      permission: "Workflow"
    },
    {
      href: "/history-migration",
      icon: FileChartColumn,
      label: "History Migration",
      permission: "History Migration"
    },
    {
      href: "/biometric-device-integration",
      icon: Fingerprint,
      label: "Biometric Device Integration",
      permission: "Biometric Device Integration"
    },
    {
      href: "/api-call-history",
      icon: Globe,
      label: "API Call History",
      permission: "Reports"
    }
  ].filter(item => canViewMenuItem(item.permission));

  const reportItems = [
    {
      href: "/reports/check-in-out",
      icon: Clock,
      label: "Check In / Check Out",
      permission: "Reports"
    },
    {
      href: "/reports/man-hours",
      icon: Clock,
      label: "Man Hours",
      permission: "Reports"
    },
    {
      href: "/reports/attendance-register",
      icon: Users,
      label: "Attendance Register",
      permission: "Reports"
    },
    {
      href: "/reports/attendance-log",
      icon: Clock,
      label: "Attendance Log",
      permission: "Reports"
    },
    {
      href: "/reports/attendance-control",
      icon: Settings,
      label: "Attendance Control",
      permission: "Reports"
    },
    {
      href: "/reports/attendance-workspot",
      icon: MapPin,
      label: "Attendance WorkSpot",
      permission: "Reports"
    },
    {
      href: "/reports/attendance-exception",
      icon: Activity,
      label: "Attendance Exception",
      permission: "Reports"
    },
    {
      href: "/reports/distance-travelled",
      icon: MapPin,
      label: "Attendance Distance Travelled",
      permission: "Reports"
    },
    {
      href: "/reports/modification-attendance",
      icon: Clock,
      label: "Modification Attendance",
      permission: "Reports"
    },
    {
      href: "/reports/attendance-break",
      icon: Clock,
      label: "Attendance Break",
      permission: "Reports"
    },
    {
      href: "/reports/employee-exception",
      icon: Users,
      label: "Employee Exception",
      permission: "Reports"
    },
    {
      href: "/reports/attendance-movement",
      icon: Activity,
      label: "Attendance Movement",
      permission: "Reports"
    },
    {
      href: "/reports/business-hrs",
      icon: Clock,
      label: "Attendance Business Hrs",
      permission: "Reports"
    },
    {
      href: "/reports/mode-access",
      icon: Users,
      label: "Attendance Mode Access",
      permission: "Reports"
    },
    {
      href: "/reports/api-usage",
      icon: BarChart3,
      label: "Api Usage",
      permission: "Reports"
    },
    {
      href: "/reports/absenteeism",
      icon: Activity,
      label: "Absenteeism",
      permission: "Reports"
    }
  ].filter(item => canViewMenuItem(item.permission));

  // Auto-expand logic based on current route
  const shouldExpandSections = useMemo(() => {
    const isInProcesses = processItems.some(item => location === item.href);
    const isInSetup = setupItems.some(item => location === item.href);
    const isInReports = reportItems.some(item => location.startsWith('/reports'));
    
    return {
      processes: isInProcesses,
      setup: isInSetup,
      reports: isInReports
    };
  }, [location, processItems, setupItems, reportItems]);

  // Update expanded states based on current route (but respect manual user interactions)
  useEffect(() => {
    if (!manuallyExpandedSections.has('processes')) {
      setIsProcessesExpanded(shouldExpandSections.processes);
    }
    if (!manuallyExpandedSections.has('setup')) {
      setIsSetupExpanded(shouldExpandSections.setup);
    }
    if (!manuallyExpandedSections.has('reports')) {
      setIsReportsExpanded(shouldExpandSections.reports);
    }
  }, [shouldExpandSections, manuallyExpandedSections]);

  const handleLinkClick = () => {
    if (onNavigate) {
      onNavigate();
    }
  };

  return (
    <aside className="w-64 bg-white border-r border-gray-200 flex flex-col h-full">
        <div className="p-4 flex-shrink-0 lg:block hidden">
          <div className="mb-6">
            <h2 className="text-lg font-semibold text-gray-800">Attendance</h2>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto px-4 pb-4">
          
          <nav className="space-y-2">
            {/* Admin View - shown when effectiveView is admin */}
            {effectiveView === 'admin' && (
              <>
                {adminNavigationItems.map((item) => {
                  const IconComponent = item.icon;
                  const isActive = location === item.href;
                  
                  return (
                    <Link key={item.href} href={item.href} className={cn(
                      "flex items-center space-x-3 px-3 py-2 rounded-lg transition-colors duration-200 text-sm",
                      isActive 
                        ? "bg-[#4F8EF7] text-white" 
                        : "text-gray-600 hover:bg-gray-200 hover:text-gray-800"
                    )} onClick={handleLinkClick}>
                      <IconComponent className="h-4 w-4" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </>
            )}

            {/* Employee View - shown when effectiveView is employee */}
            {effectiveView === 'employee' && (
              <>
                {employeeNavigationItems.map((item) => {
                  const IconComponent = item.icon;
                  const isActive = location === item.href;
                  
                  return (
                    <Link key={item.href} href={item.href} className={cn(
                      "flex items-center space-x-3 px-3 py-2 rounded-lg transition-colors duration-200 text-sm",
                      isActive 
                        ? "bg-[#4F8EF7] text-white" 
                        : "text-gray-600 hover:bg-gray-200 hover:text-gray-800"
                    )} onClick={handleLinkClick}>
                      <IconComponent className="h-4 w-4" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}

                {/* Employee-specific items */}
                {employeeItems.map((item) => {
                  const IconComponent = item.icon;
                  const isActive = location === item.href;
                  
                  return (
                    <Link key={item.href} href={item.href} className={cn(
                      "flex items-center space-x-3 px-3 py-2 rounded-lg transition-colors duration-200 text-sm",
                      isActive 
                        ? "bg-[#4F8EF7] text-white" 
                        : "text-gray-600 hover:bg-gray-200 hover:text-gray-800"
                    )} onClick={handleLinkClick}>
                      <IconComponent className="h-4 w-4" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </>
            )}

            {/* Admin-only sections - Process, Setup, and Reports */}
            {effectiveView === 'admin' && (
              <>
                <div className="space-y-1">
                  <button
                    onClick={() => {
                      const newExpanded = !isProcessesExpanded;
                      setIsProcessesExpanded(newExpanded);
                      // Mark as manually interacted to prevent auto-override
                      setManuallyExpandedSections(prev => new Set(prev).add('processes'));
                    }}
                    className="flex items-center justify-between w-full px-3 py-2 text-left text-sm text-gray-600 hover:text-gray-800 transition-colors duration-200"
                  >
                    <div className="flex items-center space-x-3">
                      <Activity className="h-4 w-4" />
                      <span>Processes</span>
                    </div>
                    {isProcessesExpanded ? (
                      <ChevronDown className="h-4 w-4" />
                    ) : (
                      <ChevronRight className="h-4 w-4" />
                    )}
                  </button>
                  
                  {isProcessesExpanded && (
                    <div className="ml-6 space-y-1">
                      {processItems.map((item) => {
                        const IconComponent = item.icon;
                        const isActive = location === item.href;
                        
                        return (
                          <Link key={item.href} href={item.href} className={cn(
                            "flex items-center space-x-3 px-3 py-2 rounded-lg transition-colors duration-200 text-sm",
                            isActive 
                              ? "bg-[#4F8EF7] text-white" 
                              : "text-gray-600 hover:bg-gray-200 hover:text-gray-800"
                          )} onClick={handleLinkClick}>
                            <IconComponent className="h-4 w-4" />
                            <span>{item.label}</span>
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="space-y-1">
                  <button
                    onClick={() => {
                      const newExpanded = !isSetupExpanded;
                      setIsSetupExpanded(newExpanded);
                      // Mark as manually interacted to prevent auto-override
                      setManuallyExpandedSections(prev => new Set(prev).add('setup'));
                    }}
                    className="flex items-center justify-between w-full px-3 py-2 text-left text-sm text-gray-600 hover:text-gray-800 transition-colors duration-200"
                  >
                    <div className="flex items-center space-x-3">
                      <Settings className="h-4 w-4" />
                      <span>Setup</span>
                    </div>
                    {isSetupExpanded ? (
                      <ChevronDown className="h-4 w-4" />
                    ) : (
                      <ChevronRight className="h-4 w-4" />
                    )}
                  </button>
                  
                  {isSetupExpanded && (
                    <div className="ml-6 space-y-1">
                      {setupItems.map((item) => {
                        const IconComponent = item.icon;
                        const isActive = location === item.href;
                        
                        return (
                          <Link key={item.href} href={item.href} className={cn(
                            "flex items-center space-x-3 px-3 py-2 rounded-lg transition-colors duration-200 text-sm",
                            isActive 
                              ? "bg-[#4F8EF7] text-white" 
                              : "text-gray-600 hover:bg-gray-200 hover:text-gray-800"
                          )} onClick={handleLinkClick}>
                            <IconComponent className="h-4 w-4" />
                            <span>{item.label}</span>
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Reports Section */}
                <div className="space-y-1">
                  <button
                    onClick={() => {
                      const newExpanded = !isReportsExpanded;
                      setIsReportsExpanded(newExpanded);
                      // Mark as manually interacted to prevent auto-override
                      setManuallyExpandedSections(prev => new Set(prev).add('reports'));
                    }}
                    className="flex items-center justify-between w-full px-3 py-2 text-left text-sm text-gray-600 hover:text-gray-800 transition-colors duration-200"
                  >
                    <div className="flex items-center space-x-3">
                      <BarChart3 className="h-4 w-4" />
                      <span>Reports</span>
                    </div>
                    {isReportsExpanded ? (
                      <ChevronDown className="h-4 w-4" />
                    ) : (
                      <ChevronRight className="h-4 w-4" />
                    )}
                  </button>
                  
                  {isReportsExpanded && (
                    <div className="ml-6 space-y-1">
                      {reportItems.map((item) => {
                        const IconComponent = item.icon;
                        const isActive = location.startsWith(item.href);
                        
                        return (
                          <Link key={item.href} href={item.href} className={cn(
                            "flex items-center space-x-3 px-3 py-2 rounded-lg transition-colors duration-200 text-sm",
                            isActive 
                              ? "bg-[#4F8EF7] text-white" 
                              : "text-gray-600 hover:bg-gray-200 hover:text-gray-800"
                          )} onClick={handleLinkClick}>
                            <IconComponent className="h-4 w-4" />
                            <span>{item.label}</span>
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              </>
            )}
          </nav>
        </div>
        
        {/* Loading view - show loading placeholder during permission loading */}
        {effectiveView === null && (
          <div className="px-4 py-6 space-y-3">
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-3/4" />
            <Skeleton className="h-8 w-1/2" />
          </div>
        )}
        
        {/* Minimal view for users without dashboard access - show nothing */}
        {effectiveView === 'minimal' && (
          <div className="px-4 py-6 text-center">
            <div className="text-gray-500 text-sm">
              <p>No dashboard access</p>
              <p className="text-xs mt-1">Contact your administrator for permissions</p>
            </div>
          </div>
        )}
        
        {/* View Toggle Button - only show if user has both access types */}
        {hasBothAccess && effectiveView !== null && (
          <div className="mt-auto p-4 border-t border-gray-200 flex-shrink-0">
            <div className="p-2 bg-gray-50 rounded-lg">
              <div className="flex items-center justify-center space-x-1">
                <Button
                  variant={effectiveView === 'admin' ? 'default' : 'outline'}
                  size="sm"
                  className={`flex-1 text-xs ${effectiveView === 'admin' ? 'bg-[#4F8EF7] text-white' : 'text-gray-600'}`}
                  onClick={() => handleViewToggle('admin')}
                  data-testid="button-toggle-admin-view"
                >
                  <LayoutDashboard className="h-3 w-3 mr-1" />
                  Admin
                </Button>
                <Button
                  variant={effectiveView === 'employee' ? 'default' : 'outline'}
                  size="sm"
                  className={`flex-1 text-xs ${effectiveView === 'employee' ? 'bg-[#4F8EF7] text-white' : 'text-gray-600'}`}
                  onClick={() => handleViewToggle('employee')}
                  data-testid="button-toggle-employee-view"
                >
                  <User className="h-3 w-3 mr-1" />
                  Employee
                </Button>
              </div>
            </div>
          </div>
        )}
      </aside>
  );
}

export default Sidebar;