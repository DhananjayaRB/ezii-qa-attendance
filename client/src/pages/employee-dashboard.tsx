import { Calendar, BarChart3 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ClockInWidget } from "@/components/clock-in-widget";
import { GeofenceWidget } from "@/components/geofence-widget";
import CalendarViewModal from "@/components/calendar-view-modal";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { formatDate } from "@/lib/dateUtils";
import { useQuery } from "@tanstack/react-query";
import { useClockIn } from "@/hooks/useClockIn";
import { Skeleton } from "@/components/ui/skeleton";

export default function EmployeeDashboard() {
  const [isCalendarModalOpen, setIsCalendarModalOpen] = useState(false);
  const { toast } = useToast();
  const { handleClockIn, isClockingIn } = useClockIn();

  // Check if user has manual entry access
  const { data: accessData, isLoading: isAccessLoading, error: accessError } = useQuery<{
    hasAccess: boolean;
    allowedMethods: ('web' | 'qr' | 'face')[];
    frameworkCount: number;
    manualModesCount: number;
  }>({
    queryKey: ['/api/attendance/check-manual-entry-access'],
    queryFn: async () => {
      // Get employee_number from localStorage for framework assignment checking
      const employeeNumber = localStorage.getItem('employee_number');
      
      // Get authentication data from localStorage
      const orgAuth = localStorage.getItem('orgAuth');
      
      const response = await fetch('/api/attendance/check-manual-entry-access', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${JSON.parse(orgAuth || '{}').token || ''}`
        },
        body: JSON.stringify({
          employee_number: employeeNumber
        })
      });
      
      if (!response.ok) {
        throw new Error('Failed to check manual entry access');
      }
      
      return response.json();
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
    retry: 2
  });

  // Check if user has geofence access
  const { data: geofenceAccessData, isLoading: isGeofenceAccessLoading, error: geofenceAccessError } = useQuery<{
    hasAccess: boolean;
    assignedGeofences: Array<{
      id: number;
      name: string;
      latitude: number;
      longitude: number;
      radius?: number;
      geofenceType: 'circle' | 'polygon';
      isActive: boolean;
    }>;
    frameworkCount: number;
  }>({
    queryKey: ['/api/geofence/check-access'],
    queryFn: async () => {
      // Get employee_number from localStorage for framework assignment checking
      const employeeNumber = localStorage.getItem('employee_number');
      
      // Get authentication data from localStorage
      const orgAuth = localStorage.getItem('orgAuth');
      
      const response = await fetch('/api/geofence/check-access', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${JSON.parse(orgAuth || '{}').token || ''}`
        },
        body: JSON.stringify({
          employee_number: employeeNumber
        })
      });
      
      if (!response.ok) {
        throw new Error('Failed to check geofence access');
      }
      
      return response.json();
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
    retry: 2
  });

  // Get current time and date
  const currentTime = new Date().toLocaleTimeString('en-US', { 
    hour: '2-digit', 
    minute: '2-digit',
    hour12: true 
  });
  const currentDate = formatDate(new Date());

  // Fetch user shift data
  const { data: shiftData, isLoading: isShiftLoading } = useQuery<{
    startTime: string;
    endTime: string;
    name: string;
  }>({ 
    queryKey: ['/api/employee-shifts'],
    queryFn: async () => {
      const employeeNumber = localStorage.getItem('employee_number');
      const orgAuth = localStorage.getItem('orgAuth');
      
      const response = await fetch(`/api/employee-shifts?employee_number=${employeeNumber}`, {
        headers: {
          'Authorization': `Bearer ${JSON.parse(orgAuth || '{}').token || ''}`
        }
      });
      
      if (!response.ok) {
        throw new Error('Failed to fetch employee shifts');
      }
      
      return response.json();
    },
    staleTime: 30 * 60 * 1000, // 30 minutes
  });

  const holidays = [
    { name: "Gandhi Jayanti", date: "2-Oct-2024", type: "National Mandatory" },
    { name: "Annual Day", date: "12-Oct-2024", type: "Organization specific" }
  ];

  const requests = [
    { title: "Regularize Attendance (10 Dec)", date: "11-Dec-2024", status: "pending" },
    { title: "Work From Home (18 Dec)", date: "19-Dec-2024", status: "approved" }
  ];

  return (
    <div className="flex-1 space-y-6 p-6 bg-gray-50">
      {/* Attendance Widgets - Show Manual Clock-In and/or Geofence widgets based on access */}
      <div className="space-y-6">
        {/* Manual Clock-In Widget */}
        {isAccessLoading ? (
          <Card className="p-6">
            <div className="flex items-center space-x-4">
              <Skeleton className="h-12 w-12 rounded-lg" />
              <div className="space-y-2">
                <Skeleton className="h-4 w-[200px]" />
                <Skeleton className="h-4 w-[150px]" />
              </div>
              <div className="ml-auto">
                <Skeleton className="h-10 w-[120px]" />
              </div>
            </div>
          </Card>
        ) : accessError ? (
          <Card className="p-6 border-orange-200 bg-orange-50">
            <div className="flex items-center space-x-2 text-orange-700">
              <Calendar className="h-5 w-5" />
              <span>Unable to check attendance permissions. Please try again later.</span>
            </div>
          </Card>
        ) : accessData?.hasAccess ? (
          <ClockInWidget 
            onClockIn={handleClockIn} 
            allowedMethods={accessData.allowedMethods || ['web']} 
            shiftData={shiftData}
            isShiftLoading={isShiftLoading}
          />
        ) : null}

        {/* Geofence Widget */}
        {isGeofenceAccessLoading ? (
          <Card className="p-6">
            <div className="flex items-center space-x-4">
              <Skeleton className="h-12 w-12 rounded-lg" />
              <div className="space-y-2">
                <Skeleton className="h-4 w-[200px]" />
                <Skeleton className="h-4 w-[150px]" />
              </div>
              <div className="ml-auto">
                <Skeleton className="h-10 w-[120px]" />
              </div>
            </div>
          </Card>
        ) : geofenceAccessError ? (
          <Card className="p-6 border-orange-200 bg-orange-50">
            <div className="flex items-center space-x-2 text-orange-700">
              <Calendar className="h-5 w-5" />
              <span>Unable to check geofence permissions. Please try again later.</span>
            </div>
          </Card>
        ) : geofenceAccessData?.hasAccess ? (
          <GeofenceWidget 
            employeeNumber={localStorage.getItem('employee_number') || undefined}
          />
        ) : null}

        {/* Show message if no widgets are available */}
        {!isAccessLoading && !isGeofenceAccessLoading && 
         !accessData?.hasAccess && !geofenceAccessData?.hasAccess && (
          <Card className="p-6 border-gray-200 bg-gray-50">
            <div className="flex items-center space-x-2 text-gray-600">
              <Calendar className="h-5 w-5" />
              <span>No attendance widgets available. Contact your administrator if you need attendance recording access.</span>
            </div>
          </Card>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Past Data & Quick Actions */}
        <div className="space-y-6">
          {/* Past Data */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg font-semibold">Past Data</CardTitle>
              <div className="text-sm text-gray-600">
                Date: 02-01-2024 to 10-01-2024 ✓
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="text-center">
                  <div className="text-sm text-gray-600">Avg Log In</div>
                  <div className="text-xl font-bold text-green-600">9:10 AM</div>
                </div>
                <div className="text-center">
                  <div className="text-sm text-gray-600">Avg Log Out</div>
                  <div className="text-xl font-bold text-green-600">6:00 PM</div>
                </div>
              </div>
              <Separator />
              <div className="grid grid-cols-2 gap-4">
                <div className="text-center">
                  <div className="text-sm text-gray-600">Avg Break</div>
                  <div className="text-xl font-bold">10 Hrs</div>
                </div>
                <div className="text-center">
                  <div className="text-sm text-gray-600">Avg Work Hours</div>
                  <div className="text-xl font-bold">7.5 Hrs</div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Rule Data */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg font-semibold">Rule Data</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-sm">Late Clock-In:</span>
                <Badge variant="secondary" className="bg-green-100 text-green-700">03</Badge>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm">Missed Log-Out:</span>
                <Badge variant="secondary" className="bg-orange-100 text-orange-700">02</Badge>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm">Early Clock-Out:</span>
                <Badge variant="secondary" className="bg-blue-100 text-blue-700">03</Badge>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm">Overtime:</span>
                <Badge variant="secondary" className="bg-purple-100 text-purple-700">03</Badge>
              </div>
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg font-semibold">Quick Action</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between items-center">
                <div>
                  <div className="font-medium">Missing Clock In</div>
                  <div className="text-sm text-gray-600">01-03-2024</div>
                </div>
                <Button variant="outline" size="sm" className="text-blue-600">
                  Regularize
                </Button>
              </div>
              <Separator />
              <div className="flex justify-between items-center">
                <div>
                  <div className="font-medium">Missing Clock Out</div>
                  <div className="text-sm text-gray-600">02-03-2024</div>
                </div>
                <Button variant="outline" size="sm" className="text-blue-600">
                  Regularize
                </Button>
              </div>
              <Separator />
              <div className="flex justify-between items-center">
                <div>
                  <div className="font-medium">Payroll Cut-Off</div>
                  <div className="text-sm text-gray-600">4 days left to 02-05-2024</div>
                </div>
                <Button variant="outline" size="sm" className="text-blue-600">
                  Regularize
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Middle Column - Holiday List & Actions */}
        <div className="space-y-6">
          {/* Holiday List */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg font-semibold">Holiday List</CardTitle>
              <div className="flex space-x-4">
                <div className="text-center">
                  <div className="text-lg font-bold text-blue-600">Past (03)</div>
                </div>
                <div className="text-center">
                  <div className="text-lg font-bold">Upcoming (01)</div>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {holidays.map((holiday, index) => (
                <div key={index} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                  <div>
                    <div className="font-medium">{holiday.name}</div>
                    <div className="text-sm text-gray-600">{holiday.type}</div>
                  </div>
                  <div className="text-sm font-medium">{holiday.date}</div>
                </div>
              ))}
              <Button className="w-full bg-blue-600 hover:bg-blue-700">
                Declare Optional Holidays
              </Button>
            </CardContent>
          </Card>

          {/* Attendance Performance */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg font-semibold">Attendance Performance</CardTitle>
              <div className="text-sm text-gray-600">
                Date: 02-01-2024 to 10-01-2024 ✓
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex justify-center mb-4">
                <div className="relative w-40 h-40">
                  {/* Simple attendance chart representation */}
                  <div className="w-full h-full rounded-full bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 flex items-center justify-center">
                    <div className="w-28 h-28 bg-white rounded-full flex items-center justify-center">
                      <div className="text-2xl font-bold text-blue-600">45%</div>
                    </div>
                  </div>
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                    <span className="text-sm">Present</span>
                  </div>
                  <span className="text-sm font-medium">45%</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <div className="w-3 h-3 bg-orange-500 rounded-full"></div>
                    <span className="text-sm">Leave</span>
                  </div>
                  <span className="text-sm font-medium">10%</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <div className="w-3 h-3 bg-purple-500 rounded-full"></div>
                    <span className="text-sm">Absent</span>
                  </div>
                  <span className="text-sm font-medium">5%</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column - My Requests */}
        <div className="space-y-6">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg font-semibold">My Requests</CardTitle>
              <div className="flex space-x-6 text-sm">
                <div>Pending <span className="font-semibold">(03)</span></div>
                <div>Approved <span className="font-semibold">(10)</span></div>
                <div>Rejected <span className="font-semibold">(01)</span></div>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {requests.map((request, index) => (
                <div key={index} className="p-3 border rounded-lg">
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="font-medium text-sm">{request.title}</div>
                      <div className="text-xs text-gray-600 mt-1">{request.date}</div>
                    </div>
                    <Badge 
                      variant={request.status === 'approved' ? 'default' : 'secondary'}
                      className={request.status === 'approved' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}
                    >
                      {request.status === 'approved' ? 'Approved' : 'Pending'}
                    </Badge>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Calendar View and Manage Widgets */}
          <div className="flex space-x-2">
            <Button 
              variant="outline" 
              className="flex-1"
              onClick={() => setIsCalendarModalOpen(true)}
            >
              <Calendar className="h-4 w-4 mr-2" />
              Calendar View
            </Button>
            <Button variant="outline" className="flex-1">
              <BarChart3 className="h-4 w-4 mr-2" />
              Manage Widgets
            </Button>
          </div>
        </div>
      </div>


      {/* Calendar View Modal */}
      <CalendarViewModal
        isOpen={isCalendarModalOpen}
        onClose={() => setIsCalendarModalOpen(false)}
      />
    </div>
  );
}