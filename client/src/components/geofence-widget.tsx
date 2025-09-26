import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { MapPin, Clock, CheckCircle, XCircle, Navigation, Timer, Eye } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDate, formatTime } from "@/lib/dateUtils";
import { useQuery } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import { GeofenceMapView } from "./geofence-map-view";

interface GeofenceWidgetProps {
  employeeNumber?: string;
}

interface GeofenceLocation {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  radius?: number;
  geofenceType: 'circle' | 'polygon';
  isActive: boolean;
}

interface GeofenceRecord {
  geofenceId: number;
  geofenceName: string;
  checkInTime: string;
  checkOutTime?: string;
  timeSpent?: number; // in minutes
  location: {
    latitude: number;
    longitude: number;
    radius?: number;
  };
}

interface GeofenceAttendance {
  id: number;
  date: string;
  geofenceRecords: GeofenceRecord[];
  totalTimeSpent: number;
  isProcessed: boolean;
}

export function GeofenceWidget({ employeeNumber }: GeofenceWidgetProps) {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [currentLocation, setCurrentLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [isMapModalOpen, setIsMapModalOpen] = useState(false);

  // Update time every second
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // Get current location
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setCurrentLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
          setLocationError(null);
        },
        (error) => {
          setLocationError(`Location access denied: ${error.message}`);
        }
      );
    } else {
      setLocationError("Geolocation is not supported by this browser");
    }
  }, []);

  // Fetch assigned geofences
  const { data: assignedGeofences, isLoading: isGeofencesLoading } = useQuery({
    queryKey: ['/api/geofence/assigned', employeeNumber],
    queryFn: async () => {
      const response = await fetch(`/api/geofence/assigned?employee_number=${employeeNumber}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('orgAuth') ? JSON.parse(localStorage.getItem('orgAuth')!).token : ''}`
        }
      });
      if (!response.ok) throw new Error('Failed to fetch assigned geofences');
      return response.json();
    },
    enabled: !!employeeNumber,
  });

  // Fetch today's geofence attendance
  const { data: todayAttendance, isLoading: isAttendanceLoading } = useQuery({
    queryKey: ['/api/geofence/attendance/today', employeeNumber],
    queryFn: async () => {
      const response = await fetch(`/api/geofence/attendance/today?employee_number=${employeeNumber}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('orgAuth') ? JSON.parse(localStorage.getItem('orgAuth')!).token : ''}`
        }
      });
      if (!response.ok) throw new Error('Failed to fetch today\'s attendance');
      return response.json();
    },
    enabled: !!employeeNumber,
  });

  // Check if user is currently in any geofence
  const isInGeofence = (geofence: GeofenceLocation): boolean => {
    if (!currentLocation) return false;
    
    if (geofence.geofenceType === 'circle' && geofence.radius) {
      const distance = calculateDistance(
        currentLocation.lat,
        currentLocation.lng,
        geofence.latitude,
        geofence.longitude
      );
      return distance <= geofence.radius;
    }
    
    // For polygon geofences, we'd need more complex logic
    // For now, just return false
    return false;
  };

  // Calculate distance between two points in meters
  const calculateDistance = (lat1: number, lng1: number, lat2: number, lng2: number): number => {
    const R = 6371000; // Earth's radius in meters
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLng/2) * Math.sin(dLng/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  };

  // Handle geofence check-in/out
  const handleGeofenceAction = async (geofence: GeofenceLocation, action: 'checkin' | 'checkout') => {
    try {
      const response = await fetch('/api/geofence/attendance/action', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('orgAuth') ? JSON.parse(localStorage.getItem('orgAuth')!).token : ''}`
        },
        body: JSON.stringify({
          geofenceId: geofence.id,
          action,
          employeeNumber,
          location: currentLocation
        })
      });

      if (!response.ok) {
        throw new Error('Failed to record geofence action');
      }

      // Refresh attendance data
      window.location.reload(); // Simple refresh for now
    } catch (error) {
      console.error('Error recording geofence action:', error);
    }
  };

  // Calculate daily stats
  const getDailyStats = () => {
    if (!todayAttendance?.data) return null;

    const records = todayAttendance.data.geofenceRecords || [];
    if (records.length === 0) return null;

    const earliestPunch = records.reduce((earliest: GeofenceRecord, current: GeofenceRecord) => 
      new Date(current.checkInTime) < new Date(earliest.checkInTime) ? current : earliest
    );

    const latestPunch = records.reduce((latest: GeofenceRecord, current: GeofenceRecord) => {
      const currentTime = current.checkOutTime || current.checkInTime;
      const latestTime = latest.checkOutTime || latest.checkInTime;
      return new Date(currentTime) > new Date(latestTime) ? current : latest;
    });

    return {
      clockIn: earliestPunch.checkInTime,
      clockOut: latestPunch.checkOutTime || null,
      totalTimeSpent: todayAttendance.data.totalTimeSpent || 0
    };
  };

  const dailyStats = getDailyStats();

  if (isGeofencesLoading || isAttendanceLoading) {
    return (
      <Card className="w-full">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <MapPin className="h-5 w-5" />
            <span>Geofence Attendance</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-10 w-full" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!assignedGeofences?.data || assignedGeofences.data.length === 0) {
    return (
      <Card className="w-full border-gray-200 bg-gray-50">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2 text-gray-600">
            <MapPin className="h-5 w-5" />
            <span>Geofence Attendance</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center space-x-2 text-gray-600">
            <MapPin className="h-4 w-4" />
            <span>No geofences assigned. Contact your administrator for geofence access.</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center space-x-2">
            <MapPin className="h-5 w-5" />
            <span>Geofence Attendance</span>
          </CardTitle>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsMapModalOpen(true)}
            className="flex items-center space-x-2"
          >
            <Eye className="h-4 w-4" />
            <span>View Map</span>
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Current Time and Location Status */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Clock className="h-4 w-4 text-gray-500" />
            <span className="text-sm font-medium">
              {currentTime.toLocaleTimeString()}
            </span>
          </div>
          <div className="flex items-center space-x-2">
            <Navigation className="h-4 w-4 text-gray-500" />
            <span className="text-sm text-gray-600">
              {locationError ? (
                <span className="text-red-500">{locationError}</span>
              ) : currentLocation ? (
                <span className="text-green-600">Location Active</span>
              ) : (
                <span className="text-yellow-500">Getting Location...</span>
              )}
            </span>
          </div>
        </div>

        {/* Assigned Geofences */}
        <div className="space-y-3">
          <h4 className="text-sm font-medium text-gray-700">Assigned Locations</h4>
          <div className="grid gap-3">
            {assignedGeofences.data.map((geofence: GeofenceLocation) => {
              const isCurrentlyIn = isInGeofence(geofence);
              const todayRecord = todayAttendance?.data?.geofenceRecords?.find(
                (record: GeofenceRecord) => record.geofenceId === geofence.id
              );
              const isCheckedIn = todayRecord && !todayRecord.checkOutTime;

              return (
                <div
                  key={geofence.id}
                  className={cn(
                    "p-4 border rounded-lg transition-all duration-200",
                    isCurrentlyIn ? "border-green-200 bg-green-50" : "border-gray-200 bg-white"
                  )}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-2">
                        <MapPin className={cn("h-4 w-4", isCurrentlyIn ? "text-green-600" : "text-gray-500")} />
                        <h5 className="font-medium">{geofence.name}</h5>
                        <Badge variant={isCurrentlyIn ? "default" : "secondary"} className="text-xs">
                          {isCurrentlyIn ? "In Range" : "Out of Range"}
                        </Badge>
                      </div>
                      <div className="mt-1 text-sm text-gray-600">
                        <div>Radius: {geofence.radius ? `${geofence.radius}m` : 'N/A'}</div>
                        {todayRecord && (
                          <div className="mt-1">
                            {todayRecord.checkInTime && (
                              <div>Check-in: {formatTime(todayRecord.checkInTime)}</div>
                            )}
                            {todayRecord.checkOutTime && (
                              <div>Check-out: {formatTime(todayRecord.checkOutTime)}</div>
                            )}
                            {todayRecord.timeSpent && (
                              <div>Time spent: {Math.floor(todayRecord.timeSpent / 60)}h {todayRecord.timeSpent % 60}m</div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="ml-4">
                      {isCurrentlyIn && !isCheckedIn ? (
                        <Button
                          onClick={() => handleGeofenceAction(geofence, 'checkin')}
                          size="sm"
                          className="bg-green-600 hover:bg-green-700"
                        >
                          <CheckCircle className="h-4 w-4 mr-1" />
                          Check In
                        </Button>
                      ) : isCheckedIn ? (
                        <Button
                          onClick={() => handleGeofenceAction(geofence, 'checkout')}
                          size="sm"
                          variant="destructive"
                        >
                          <XCircle className="h-4 w-4 mr-1" />
                          Check Out
                        </Button>
                      ) : (
                        <Button
                          disabled
                          size="sm"
                          variant="outline"
                        >
                          Out of Range
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Daily Stats */}
        {dailyStats && (
          <div className="border-t pt-4">
            <h4 className="text-sm font-medium text-gray-700 mb-3">Daily Summary</h4>
            <div className="grid grid-cols-3 gap-4">
              <div className="text-center">
                <div className="text-xs text-gray-500">Clock In</div>
                <div className="text-sm font-medium">
                  {formatTime(dailyStats.clockIn)}
                </div>
              </div>
              <div className="text-center">
                <div className="text-xs text-gray-500">Clock Out</div>
                <div className="text-sm font-medium">
                  {dailyStats.clockOut ? formatTime(dailyStats.clockOut) : '--'}
                </div>
              </div>
              <div className="text-center">
                <div className="text-xs text-gray-500">Total Time</div>
                <div className="text-sm font-medium">
                  {Math.floor(dailyStats.totalTimeSpent / 60)}h {dailyStats.totalTimeSpent % 60}m
                </div>
              </div>
            </div>
          </div>
        )}
      </CardContent>

      {/* Interactive Map Modal */}
      <Dialog open={isMapModalOpen} onOpenChange={setIsMapModalOpen}>
        <DialogContent className="max-w-4xl h-[600px] p-0">
          <DialogHeader className="p-6 pb-0">
            <DialogTitle className="flex items-center space-x-2">
              <MapPin className="h-5 w-5" />
              <span>Geofence Movement Map</span>
            </DialogTitle>
          </DialogHeader>
          <div className="flex-1 p-6 pt-0">
            <GeofenceMapView 
              assignedGeofences={assignedGeofences?.data || []}
              todayAttendance={todayAttendance?.data}
              employeeNumber={employeeNumber}
            />
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
