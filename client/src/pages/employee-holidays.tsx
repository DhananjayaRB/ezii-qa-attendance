import { useState, useEffect } from "react";
import { Search, Filter, Calendar, RefreshCw, AlertCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useWorkPattern, useEmployeeNumber } from "@/hooks/useWorkPattern";
import { formatDate } from "@/lib/dateUtils";

export default function EmployeeHolidays() {
  const [searchTerm, setSearchTerm] = useState("");
  
  // Get employee number from localStorage
  const employeeNumber = useEmployeeNumber();
  console.log('🔍 Employee Holidays - Employee Number:', employeeNumber);
  
  // Fetch work pattern data
  const {
    workPatternData,
    isLoading,
    isError,
    error,
    refetchWorkPattern
  } = useWorkPattern(employeeNumber);
  
  console.log('🔍 Employee Holidays - Work Pattern State:', {
    isLoading,
    isError,
    error: error?.message,
    hasData: !!workPatternData
  });
  
  // Debug: Log the actual work pattern data structure
  if (workPatternData) {
    console.log('🔍 Work Pattern Data Structure:', workPatternData);
    console.log('🔍 Work Pattern Data Keys:', Object.keys(workPatternData));
    if (workPatternData.data) {
      console.log('🔍 Work Pattern Data.data Keys:', Object.keys(workPatternData.data));
      console.log('🔍 Work Pattern Data.data:', workPatternData.data);
    }
  }

  // Ensure employee_number is fetched and stored in localStorage
  useEffect(() => {
    const ensureEmployeeNumber = async () => {
      const employeeNumber = localStorage.getItem('employee_number');
      const orgAuth = localStorage.getItem('orgAuth');
      
      if (!employeeNumber && orgAuth) {
        try {
          const parsedAuth = JSON.parse(orgAuth);
          if (parsedAuth?.token && parsedAuth?.userId) {
            console.log('🔍 Fetching employee_number for userId:', parsedAuth.userId);
            
            // Call worker-master-leave API to get employee_number
            const response = await fetch('https://qa-api.resolveindia.com/reports/worker-master-leave', {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${parsedAuth.token}`,
                'Content-Type': 'application/json'
              },
              body: JSON.stringify({
                userBlocks: [],
                userWise: 0,
                workerType: 0,
                attribute: 0,
                subAttributeId: 0
              })
            });
            
            if (response.ok) {
              const data = await response.json();
              const employees = data?.data?.data || [];
              const matchingEmployee = employees.find((emp: any) => emp.user_id === parsedAuth.userId);
              
              if (matchingEmployee?.employee_number) {
                console.log('✅ Found employee_number:', matchingEmployee.employee_number);
                localStorage.setItem('employee_number', matchingEmployee.employee_number);
                // Refetch work pattern data with new employee number
                refetchWorkPattern();
              }
            }
          }
        } catch (error) {
          console.error('❌ Failed to fetch employee_number:', error);
        }
      }
    };

    ensureEmployeeNumber();
  }, [refetchWorkPattern]);

  // Combine all holidays from API response
  const allHolidays = workPatternData?.data ? [
    ...(workPatternData.data.mandatory_holidays || []),
    ...(workPatternData.data.optional_holidays || [])
  ] : [];
  
  // Debug: Log holiday structure
  if (allHolidays.length > 0) {
    console.log('🔍 All Holidays Structure:', allHolidays);
    console.log('🔍 First Holiday:', allHolidays[0]);
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "claimed":
        return <span className="text-gray-600">Already Claimed</span>;
      case "mandatory":
        return <span className="text-gray-600">-</span>;
      case "approved":
        return <Button size="sm" variant="outline" className="text-gray-600">Un-Claim</Button>;
      case "inprogress":
        return <Button size="sm" variant="outline" className="text-gray-600">Un-Claim</Button>;
      case "unclaimed":
        return <Button size="sm" className="bg-blue-500 hover:bg-blue-600 text-white">Claim</Button>;
      default:
        return null;
    }
  };

  const getClaimStatus = (status: string) => {
    switch (status) {
      case "claimed":
        return null;
      case "approved": 
        return <Badge variant="secondary" className="bg-green-100 text-green-700">Approved</Badge>;
      case "inprogress":
        return <Badge variant="secondary" className="bg-yellow-100 text-yellow-700">InProgress</Badge>;
      default:
        return null;
    }
  };

  const filteredHolidays = allHolidays.filter(holiday =>
    holiday.name && holiday.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Loading skeleton component
  const LoadingSkeleton = () => (
    <div className="space-y-4">
      <Skeleton className="h-4 w-3/4" />
      <Skeleton className="h-4 w-1/2" />
      <Skeleton className="h-4 w-2/3" />
    </div>
  );

  // Error component
  const ErrorComponent = () => (
    <Alert variant="destructive">
      <AlertCircle className="h-4 w-4" />
      <AlertDescription>
        Failed to load holiday data. {error?.message || 'Please try again later.'}
        <Button 
          variant="outline" 
          size="sm" 
          className="ml-2"
          onClick={() => refetchWorkPattern()}
        >
          <RefreshCw className="h-4 w-4 mr-1" />
          Retry
        </Button>
      </AlertDescription>
    </Alert>
  );

  // Empty state component
  const EmptyState = () => (
    <div className="text-center py-8">
      <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
      <h3 className="text-lg font-medium text-gray-900 mb-2">No Holidays Found</h3>
      <p className="text-gray-600">No holidays are available for your work pattern.</p>
    </div>
  );

  return (
    <div className="flex-1 space-y-6 p-6 bg-gray-50">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Holiday Management</h1>
          <p className="text-gray-600">View and manage your work pattern holidays</p>
        </div>
        <Button 
          variant="outline" 
          onClick={() => refetchWorkPattern()}
          disabled={isLoading}
        >
          <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {/* Error State */}
      {isError && <ErrorComponent />}

      {/* Work Pattern Info */}
      <Card>
        <CardContent className="p-6">
          {isLoading ? (
            <LoadingSkeleton />
          ) : workPatternData?.data ? (
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold">
                  Work Pattern: {workPatternData.data.metadata?.name || 'Unknown Pattern'}
                </h2>
                <p className="text-sm text-gray-600">
                  Start Date: {workPatternData.data.metadata?.start_date ? formatDate(workPatternData.data.metadata.start_date) : 'N/A'} - 
                  End Date: {workPatternData.data.metadata?.end_date ? formatDate(workPatternData.data.metadata.end_date) : 'N/A'}
                </p>
              </div>
              <div className="flex space-x-4">
                <div className="text-center">
                  <div className="text-2xl font-bold text-blue-600">
                    {workPatternData.data.metadata?.total_holidays || 0}
                  </div>
                  <div className="text-sm text-gray-600">Total Holidays</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-blue-600">
                    {workPatternData.data.metadata?.mandatory_holidays_count || 0}
                  </div>
                  <div className="text-sm text-gray-600">Mandatory Holidays</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-blue-600">
                    {workPatternData.data.metadata?.optional_holidays_count || 0}
                  </div>
                  <div className="text-sm text-gray-600">Optional Holidays</div>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-4">
              <p className="text-gray-600">No work pattern data available</p>
              {workPatternData && (
                <p className="text-xs text-gray-500 mt-2">
                  Debug: Data exists but structure might be different. Check console for details.
                </p>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Search and Filter */}
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center space-x-4 mb-6">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Button variant="outline" className="flex items-center space-x-2">
              <Filter className="h-4 w-4" />
              <span>Filter</span>
            </Button>
          </div>

          {/* Holidays Table */}
          {isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : filteredHolidays.length > 0 ? (
            <div className="border rounded-lg overflow-hidden">
              <Table>
                <TableHeader className="bg-gray-50">
                  <TableRow>
                    <TableHead className="font-semibold">Holiday Name</TableHead>
                    <TableHead className="font-semibold">Date</TableHead>
                    <TableHead className="font-semibold">Holiday Type</TableHead>
                    <TableHead className="font-semibold">Action</TableHead>
                    <TableHead className="font-semibold">Claim Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredHolidays.map((holiday) => (
                    <TableRow key={holiday.id || Math.random()} className="hover:bg-gray-50">
                      <TableCell className="font-medium">{holiday.name || 'Unknown Holiday'}</TableCell>
                      <TableCell>{holiday.date ? formatDate(holiday.date) : 'N/A'}</TableCell>
                      <TableCell>
                        <Badge 
                          variant={holiday.type === "Mandatory" ? "default" : "outline"}
                          className={holiday.type === "Mandatory" ? "bg-blue-100 text-blue-700" : "bg-orange-100 text-orange-700"}
                        >
                          {holiday.type || 'Unknown'}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {getStatusBadge(holiday.status)}
                      </TableCell>
                      <TableCell>
                        {getClaimStatus(holiday.status)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <EmptyState />
          )}

          {/* Progress bar at bottom */}
          {workPatternData?.data && workPatternData.data.metadata && (
            <div className="mt-6">
              <div className="flex justify-between text-sm text-gray-600 mb-2">
                <span>Holiday Usage Progress</span>
                <span>
                  {(workPatternData.data.mandatory_holidays || []).filter((h: any) => h.status === 'claimed').length + 
                   (workPatternData.data.optional_holidays || []).filter((h: any) => h.status === 'claimed').length} / {workPatternData.data.metadata.total_holidays || 0}
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div 
                  className="bg-blue-500 h-2 rounded-full transition-all duration-300" 
                  style={{ 
                    width: `${Math.min(100, (((workPatternData.data.mandatory_holidays || []).filter((h: any) => h.status === 'claimed').length + 
                    (workPatternData.data.optional_holidays || []).filter((h: any) => h.status === 'claimed').length) / (workPatternData.data.metadata.total_holidays || 1)) * 100)}%` 
                  }}
                ></div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}