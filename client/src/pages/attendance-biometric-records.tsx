import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { Search, Calendar, Clock, Smartphone, Download, Info, User, Database, Workflow } from "lucide-react";
import { format } from "date-fns";
import Papa from "papaparse";

interface AttendanceRecord {
  id: number;
  deviceId: string;
  organizationId: number;
  employeeId: string;
  employeeName?: string;
  department?: string;
  location?: string;
  recordedDate: string;
  punchTimes: string[];
  createdAt: string;
  updatedAt: string;
}

export default function AttendanceBiometricRecords() {
  const [filters, setFilters] = useState({
    deviceId: "",
    employeeId: "",
    startDate: "",
    endDate: ""
  });

  // Build query URL with filters
  const buildQueryUrl = () => {
    const params = new URLSearchParams();
    if (filters.deviceId) params.append('deviceId', filters.deviceId);
    if (filters.employeeId) params.append('employeeId', filters.employeeId);
    if (filters.startDate) params.append('startDate', filters.startDate);
    if (filters.endDate) params.append('endDate', filters.endDate);
    
    return `/api/biometric/attendance-records?${params.toString()}`;
  };

  // Fetch attendance records using default query client (with auto-authentication)
  const { data: records = [], isLoading, error } = useQuery<AttendanceRecord[]>({
    queryKey: [buildQueryUrl(), filters]
  });

  const handleFilterChange = (key: string, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const clearFilters = () => {
    setFilters({
      deviceId: "",
      employeeId: "",
      startDate: "",
      endDate: ""
    });
  };

  const formatPunchTimes = (punchTimes: string[]) => {
    if (!Array.isArray(punchTimes)) return "-";
    return punchTimes.join(", ");
  };

  const formatDate = (dateString: string) => {
    try {
      return format(new Date(dateString), 'dd-MMM-yyyy');
    } catch {
      return dateString;
    }
  };

  const formatDateTime = (dateString: string) => {
    try {
      return format(new Date(dateString), 'dd-MMM-yyyy HH:mm');
    } catch {
      return dateString;
    }
  };

  // Export to Excel function
  const exportToExcel = () => {
    if (records.length === 0) {
      return;
    }

    const exportData = records.map(record => ({
      'ID': record.id,
      'Device ID': record.deviceId,
      'Employee ID': record.employeeId,
      'Employee Name': record.employeeName || 'Unknown',
      'Department': record.department || '',
      'Location': record.location || '',
      'Date': formatDate(record.recordedDate),
      'Punch Times': formatPunchTimes(record.punchTimes),
      'Synced At': formatDateTime(record.createdAt)
    }));

    const csv = Papa.unparse(exportData);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `biometric-attendance-records-${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    window.URL.revokeObjectURL(url);
  };

  // Data Flow explanation component
  const DataFlowDialog = () => (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          size="sm"
          variant="outline"
          className="flex items-center gap-2"
          data-testid="button-data-flow"
        >
          <Info className="h-4 w-4" />
          <span className="hidden sm:inline">Data Flow</span>
          <span className="sm:hidden">Flow</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Workflow className="w-5 h-5" />
            Biometric Integration Data Flow
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-6 mt-4">
          {/* Step 1 */}
          <div className="flex gap-4 p-4 bg-blue-50 dark:bg-blue-950/20 rounded-lg">
            <div className="flex-shrink-0 w-8 h-8 bg-blue-500 text-white rounded-full flex items-center justify-center text-sm font-semibold">
              1
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-blue-900 dark:text-blue-100">Device Data Collection</h3>
              <p className="text-sm text-blue-700 dark:text-blue-200 mt-1">
                Biometric devices (fingerprint, face recognition) collect employee punch data throughout the day.
              </p>
              <div className="text-xs text-blue-600 dark:text-blue-300 mt-2">
                <strong>Hardware:</strong> ZKTeco, Matrix COSEC, ESSL devices<br/>
                <strong>Data:</strong> Employee ID, punch times, device ID
              </div>
            </div>
          </div>

          {/* Step 2 */}
          <div className="flex gap-4 p-4 bg-green-50 dark:bg-green-950/20 rounded-lg">
            <div className="flex-shrink-0 w-8 h-8 bg-green-500 text-white rounded-full flex items-center justify-center text-sm font-semibold">
              2
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-green-900 dark:text-green-100">Data Synchronization</h3>
              <p className="text-sm text-green-700 dark:text-green-200 mt-1">
                Device sync utilities or direct API connections send data to our system using activation keys for authentication.
              </p>
              <div className="text-xs text-green-600 dark:text-green-300 mt-2">
                <strong>API Endpoint:</strong> POST /api/biometric/sync-data<br/>
                <strong>Authentication:</strong> activation_key header<br/>
                <strong>Database Table:</strong> biometric_sync_data
              </div>
            </div>
          </div>

          {/* Step 3 */}
          <div className="flex gap-4 p-4 bg-orange-50 dark:bg-orange-950/20 rounded-lg">
            <div className="flex-shrink-0 w-8 h-8 bg-orange-500 text-white rounded-full flex items-center justify-center text-sm font-semibold">
              3
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-orange-900 dark:text-orange-100">Employee Validation</h3>
              <p className="text-sm text-orange-700 dark:text-orange-200 mt-1">
                System validates employee IDs against the central Worker Master API and filters out non-existent employees.
              </p>
              <div className="text-xs text-orange-600 dark:text-orange-300 mt-2">
                <strong>API:</strong> Worker Master Leave API (POST /reports/worker-master-leave)<br/>
                <strong>Validation:</strong> employee_number field matching<br/>
                <strong>Process:</strong> Real-time validation during data retrieval
              </div>
            </div>
          </div>

          {/* Step 4 */}
          <div className="flex gap-4 p-4 bg-purple-50 dark:bg-purple-950/20 rounded-lg">
            <div className="flex-shrink-0 w-8 h-8 bg-purple-500 text-white rounded-full flex items-center justify-center text-sm font-semibold">
              4
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-purple-900 dark:text-purple-100">Data Enrichment & Display</h3>
              <p className="text-sm text-purple-700 dark:text-purple-200 mt-1">
                Valid records are enriched with employee names, departments, and locations before being displayed in this screen.
              </p>
              <div className="text-xs text-purple-600 dark:text-purple-300 mt-2">
                <strong>API Endpoint:</strong> GET /api/biometric/attendance-records<br/>
                <strong>Authentication:</strong> JWT Bearer token<br/>
                <strong>Features:</strong> Filtering, export, real-time employee validation
              </div>
            </div>
          </div>

          {/* Database Tables */}
          <div className="border-t pt-4">
            <h3 className="font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2 mb-3">
              <Database className="w-4 h-4" />
              Database Tables
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded">
                <strong>biometric_sync_data</strong><br/>
                Stores all punch records from devices
              </div>
              <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded">
                <strong>biometric_integrations</strong><br/>
                Device configurations and activation keys  
              </div>
              <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded">
                <strong>biometric_sync_logs</strong><br/>
                Sync history and error tracking
              </div>
              <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded">
                <strong>biometric_alert_configs</strong><br/>
                Notification settings and alerts
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );

  if (error) {
    return (
      <div className="space-y-4 sm:space-y-6 px-4 sm:px-0">
        <div className="text-center py-8">
          <div className="text-red-600 mb-2">Error loading attendance records</div>
          <div className="text-sm text-gray-500">Please try again later</div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6 px-4 sm:px-0">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold text-gray-900 dark:text-gray-100">
            Attendance Biometric Records
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            View attendance data synchronized from biometric devices
          </p>
        </div>
        <div className="flex items-center gap-2">
          <DataFlowDialog />
          <Button
            onClick={exportToExcel}
            size="sm"
            variant="outline"
            className="flex items-center gap-2"
            disabled={records.length === 0 || isLoading}
            data-testid="button-export-records"
          >
            <Download className="h-4 w-4" />
            <span className="hidden sm:inline">Export ({records.length})</span>
            <span className="sm:hidden">Export</span>
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-semibold flex items-center gap-2">
            <Search className="w-5 h-5" />
            Filters
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Device ID
              </label>
              <Input
                placeholder="Enter device ID"
                value={filters.deviceId}
                onChange={(e) => handleFilterChange('deviceId', e.target.value)}
                data-testid="input-device-filter"
              />
            </div>
            
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Employee ID
              </label>
              <Input
                placeholder="Enter employee ID"
                value={filters.employeeId}
                onChange={(e) => handleFilterChange('employeeId', e.target.value)}
                data-testid="input-employee-filter"
              />
            </div>
            
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Start Date
              </label>
              <Input
                type="date"
                value={filters.startDate}
                onChange={(e) => handleFilterChange('startDate', e.target.value)}
                data-testid="input-start-date-filter"
              />
            </div>
            
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                End Date
              </label>
              <Input
                type="date"
                value={filters.endDate}
                onChange={(e) => handleFilterChange('endDate', e.target.value)}
                data-testid="input-end-date-filter"
              />
            </div>
          </div>
          
          <div className="mt-4 flex justify-end">
            <Button 
              variant="outline" 
              onClick={clearFilters}
              data-testid="button-clear-filters"
            >
              Clear Filters
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Records Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-semibold">
            Records ({records.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center h-32">
              <div className="text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                <p className="text-sm text-gray-500 mt-2">Loading records...</p>
              </div>
            </div>
          ) : records.length === 0 ? (
            <div className="text-center py-8">
              <div className="mx-auto w-12 h-12 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mb-4">
                <Clock className="w-6 h-6 text-gray-400" />
              </div>
              <h3 className="text-sm font-medium text-gray-900 dark:text-gray-100 mb-2">
                No records found
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                No attendance records match the current filters
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-xs sm:text-sm font-medium">ID</TableHead>
                    <TableHead className="text-xs sm:text-sm font-medium">
                      <div className="flex items-center gap-2">
                        <Smartphone className="w-4 h-4" />
                        Device ID
                      </div>
                    </TableHead>
                    <TableHead className="text-xs sm:text-sm font-medium">Employee ID</TableHead>
                    <TableHead className="text-xs sm:text-sm font-medium">
                      <div className="flex items-center gap-2">
                        <User className="w-4 h-4" />
                        Employee Name
                      </div>
                    </TableHead>
                    <TableHead className="text-xs sm:text-sm font-medium">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4" />
                        Date
                      </div>
                    </TableHead>
                    <TableHead className="text-xs sm:text-sm font-medium">
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4" />
                        Punch Times
                      </div>
                    </TableHead>
                    <TableHead className="text-xs sm:text-sm font-medium">Synced At</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {records.map((record) => (
                    <TableRow key={record.id} data-testid={`record-row-${record.id}`}>
                      <TableCell className="px-4 sm:px-6">
                        <Badge variant="outline" className="font-mono text-xs">
                          {record.id}
                        </Badge>
                      </TableCell>
                      <TableCell className="px-4 sm:px-6">
                        <div className="font-medium text-sm">
                          {record.deviceId}
                        </div>
                      </TableCell>
                      <TableCell className="px-4 sm:px-6">
                        <div className="font-medium text-sm">
                          {record.employeeId}
                        </div>
                      </TableCell>
                      <TableCell className="px-4 sm:px-6">
                        <div className="text-sm">
                          {record.employeeName || 'Unknown'}
                          {record.department && (
                            <div className="text-xs text-gray-500">
                              {record.department}
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="px-4 sm:px-6">
                        <div className="text-sm">
                          {formatDate(record.recordedDate)}
                        </div>
                      </TableCell>
                      <TableCell className="px-4 sm:px-6">
                        <div className="text-sm font-mono">
                          {formatPunchTimes(record.punchTimes)}
                        </div>
                      </TableCell>
                      <TableCell className="px-4 sm:px-6">
                        <div className="text-xs text-gray-500">
                          {formatDateTime(record.createdAt)}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}