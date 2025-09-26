import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { PermissionProvider } from "@/contexts/PermissionContext";
import { useAuth } from "@/hooks/useAuth";
import Sidebar from "@/components/layout/sidebar";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Menu, X } from "lucide-react";

import { HeaderRibbon } from "@/components/layout/header-ribbon";
import { ProductNav } from "@/components/layout/product-nav";
import Landing from "@/pages/landing";
import Dashboard from "@/pages/dashboard";
import Employees from "@/pages/employees";
import Attendance from "@/pages/attendance";
import Shifts from "@/pages/shifts";
import Reports from "@/pages/reports";
import CheckInOut from "@/pages/check-in-out";
import Configuration from "@/pages/configuration";
import Geofencing from "@/pages/geofencing";
import GeofenceDemo from "@/pages/geofence-demo";
import Modifications from "@/pages/modifications";
import BusinessHours from "@/pages/business-hours";
import BreakManagement from "@/pages/break-management";
import AttendanceNotifications from "@/pages/attendance-notifications";
import WorkingMethod from "@/pages/working-method";
import AttendanceProcessScheduler from "@/pages/attendance-process-scheduler";
import Communication from "@/pages/communication";
import ModificationsApprovals from "@/pages/modifications-approvals";
import RosterManagement from "@/pages/roster-management";
import OvertimeSummary from "@/pages/overtime-summary";
import AttendanceForPayrun from "@/pages/attendance-for-payrun";
import ProvisionalAttendanceData from "@/pages/provisional-attendance-data";
import RecordingMode from "@/pages/recording-mode";
import AttendanceFramework from "@/pages/attendance-framework";
import AttendanceCutoff from "@/pages/attendance-cutoff";
import Roles from "@/pages/roles";
import HistoryMigration from "@/pages/history-migration";
import Workflow from "@/pages/workflow";
import WorkflowCreate from "@/pages/workflow-create";
import BiometricDeviceIntegration from "@/pages/biometric-device-integration";
import DatabaseIntegrationSetup from "@/pages/database-integration-setup";
import ApiIntegrationSetup from "@/pages/api-integration-setup";
import DirectDeviceSetup from "@/pages/direct-device-setup";
import EmployeeDashboard from "@/pages/employee-dashboard";
import EmployeeAttendance from "@/pages/employee-attendance";
import EmployeeHolidays from "@/pages/employee-holidays";
import AttendanceBiometricRecords from "@/pages/attendance-biometric-records";
import TestScreens from "@/pages/test-screens";
import TestPunchRecords from "@/pages/test-punch-records";
import TestSummaryRecords from "@/pages/test-summary-records";
import AccessDenied from "@/pages/access-denied";
import NotFound from "@/pages/not-found";
import { DashboardRouter } from "@/components/DashboardRouter";

function Router() {
  const { isAuthenticated, isLoading } = useAuth();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  

  return (
    <Switch>
      {isLoading ? (
        <div className="min-h-screen bg-gray-50 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading...</p>
          </div>
        </div>
      ) : !isAuthenticated ? (
        <>
          <Route path="/" component={() => (
            <div className="min-h-screen bg-gray-50">
              <Landing />
            </div>
          )} />
          <Route path="/test" component={TestScreens} />
          <Route path="*" component={() => (
            <div className="min-h-screen bg-gray-50">
              <Landing />
            </div>
          )} />
        </>
      ) : (
        <>
          <div className="flex h-screen bg-gray-50 flex-col">
            {/* Header Ribbon - Hidden on mobile, shown on desktop */}
            <div className="hidden lg:block">
              <HeaderRibbon title="Attendance Management" />
            </div>
            
            {/* Mobile Header with hamburger menu */}
            <div className="lg:hidden flex items-center justify-between p-4 bg-white border-b border-gray-200">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsSidebarOpen(true)}
                className="lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </Button>
              <h1 className="text-lg font-semibold text-gray-800">Attendance</h1>
              <div className="w-10"></div> {/* Spacer for centering */}
            </div>
            
            {/* Content area with product nav, sidebar and main content */}
            <div className="flex flex-1 overflow-hidden">
              {/* Product Navigation - Hidden on mobile */}
              <div className="hidden lg:block">
                <ProductNav />
              </div>
              
              {/* Sidebar - Hidden on mobile, shown as overlay when needed */}
              <div className="hidden lg:block">
                <Sidebar />
              </div>
              
              {/* Mobile Sidebar Overlay */}
              {isSidebarOpen && (
                <div className="fixed inset-0 z-50 lg:hidden">
                  <div 
                    className="absolute inset-0 bg-black bg-opacity-50"
                    onClick={() => setIsSidebarOpen(false)}
                  />
                  <div className="absolute left-0 top-0 h-full w-80 max-w-[80vw] bg-white">
                    <div className="flex items-center justify-between p-4 border-b border-gray-200">
                      <h2 className="text-lg font-semibold text-gray-800">Attendance</h2>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setIsSidebarOpen(false)}
                      >
                        <X className="h-5 w-5" />
                      </Button>
                    </div>
                    <div className="h-full overflow-y-auto">
                      <Sidebar onNavigate={() => setIsSidebarOpen(false)} />
                    </div>
                  </div>
                </div>
              )}
              
              <main className="flex-1 overflow-y-auto p-4 lg:p-6 bg-gray-50">
              <Switch>
                <Route path="/" component={DashboardRouter} />
                <Route path="/access-denied" component={AccessDenied} />
                <Route path="/employees" component={Employees} />
                <Route path="/attendance" component={Attendance} />
                <Route path="/shifts" component={Shifts} />
                <Route path="/reports" component={Reports} />
                <Route path="/configuration" component={Configuration} />
                <Route path="/geofencing" component={Geofencing} />
                <Route path="/modifications" component={Modifications} />
                <Route path="/business-hours" component={BusinessHours} />
            <Route path="/break-management" component={BreakManagement} />
                <Route path="/attendance-notifications" component={AttendanceNotifications} />
                <Route path="/working-method" component={WorkingMethod} />
                <Route path="/attendance-process-scheduler" component={AttendanceProcessScheduler} />
                <Route path="/communication" component={Communication} />
                <Route path="/recording-mode" component={RecordingMode} />
                <Route path="/attendance-framework" component={AttendanceFramework} />
                <Route path="/roles" component={Roles} />
                <Route path="/modifications-approvals" component={ModificationsApprovals} />
                <Route path="/roster-management" component={RosterManagement} />
                <Route path="/overtime-summary" component={OvertimeSummary} />
                <Route path="/attendance-for-payrun" component={AttendanceForPayrun} />
                <Route path="/provisional-attendance-data" component={ProvisionalAttendanceData} />
                <Route path="/framework" component={BusinessHours} />
                <Route path="/cutoff" component={AttendanceCutoff} />
                <Route path="/workflow/create" component={WorkflowCreate} />
                <Route path="/workflow" component={Workflow} />
                <Route path="/history-migration" component={HistoryMigration} />
                <Route path="/biometric-device-integration" component={BiometricDeviceIntegration} />
                <Route path="/database-integration-setup" component={DatabaseIntegrationSetup} />
                <Route path="/api-integration-setup" component={ApiIntegrationSetup} />
                <Route path="/direct-device-setup" component={DirectDeviceSetup} />
                <Route path="/employee-dashboard" component={EmployeeDashboard} />
                <Route path="/employee-attendance" component={EmployeeAttendance} />
                <Route path="/employee-holidays" component={EmployeeHolidays} />
                <Route path="/attendance-biometric-records" component={AttendanceBiometricRecords} />
                <Route path="/test/punch-records" component={TestPunchRecords} />
                <Route path="/test/summary-records" component={TestSummaryRecords} />
              </Switch>
              </main>
            </div>
          </div>
        </>
      )}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <PermissionProvider>
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </PermissionProvider>
    </QueryClientProvider>
  );
}

export default App;
