import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Monitor, QrCode, User, Clock, Coffee, LogOut, Pause, Play } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDate } from "@/lib/dateUtils";
import { useAttendanceStatus, useClockInWorkflow } from "@/hooks/useAttendanceWorkflow";
import { formatTime, getCurrentBreakDuration, calculateDuration } from "@/lib/timeUtils";
import { Skeleton } from "@/components/ui/skeleton";

interface ClockInWidgetProps {
  allowedMethods?: ('web' | 'qr' | 'face')[];
  shiftData?: {
    startTime: string;
    endTime: string;
    name: string;
  };
  isShiftLoading?: boolean;
}

export function ClockInWidget({ allowedMethods = ['web', 'qr', 'face'], shiftData, isShiftLoading }: ClockInWidgetProps) {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [selectedMethod, setSelectedMethod] = useState<'web' | 'qr' | 'face' | null>(null);
  const [showMethodSelection, setShowMethodSelection] = useState(false);
  const [currentBreakDuration, setCurrentBreakDuration] = useState<string>('');

  const { data: attendanceStatus, isLoading: isStatusLoading, error: statusError } = useAttendanceStatus();
  const {
    clockIn,
    clockOut,
    startBreak,
    endBreak,
    isClockingIn,
    isClockingOut,
    isProcessingBreak
  } = useClockInWorkflow();

  // Update time every second
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
      
      // Update current break duration if on break
      if (attendanceStatus?.isOnBreak && attendanceStatus.currentBreakStart) {
        setCurrentBreakDuration(getCurrentBreakDuration(attendanceStatus.currentBreakStart));
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [attendanceStatus?.isOnBreak, attendanceStatus?.currentBreakStart]);

  const clockInMethods = [
    {
      id: 'web' as const,
      icon: Monitor,
      title: 'Web Check In',
      description: 'Clock in using your web browser',
    },
    {
      id: 'qr' as const,
      icon: QrCode,
      title: 'Scan QR',
      description: 'Scan QR code to clock in',
    },
    {
      id: 'face' as const,
      icon: User,
      title: 'Face',
      description: 'Use facial recognition to clock in',
    }
  ];

  const formatTimeDisplay = (date: Date) => {
    return date.toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit',
      hour12: true 
    });
  };

  const handleClockInClick = () => {
    setShowMethodSelection(true);
  };

  const handleMethodSelect = (method: 'web' | 'qr' | 'face') => {
    setSelectedMethod(method);
    setShowMethodSelection(false);
    
    // Simulate processing time before calling API
    setTimeout(() => {
      clockIn(method);
      setSelectedMethod(null);
    }, 1000);
  };

  const handleBack = () => {
    setShowMethodSelection(false);
    setSelectedMethod(null);
  };

  // Loading state
  if (isStatusLoading || isShiftLoading) {
    return (
      <div className="bg-gradient-to-r from-blue-500 to-blue-600 rounded-lg p-6 text-white">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-6">
            <div>
              <Skeleton className="h-4 w-24 mb-2 bg-white/20" />
              <Skeleton className="h-8 w-32 mb-2 bg-white/20" />
              <Skeleton className="h-4 w-20 bg-white/20" />
            </div>
            <div className="h-12 w-px bg-white/20 hidden sm:block"></div>
            <div>
              <Skeleton className="h-4 w-24 mb-2 bg-white/20" />
              <Skeleton className="h-6 w-40 bg-white/20" />
            </div>
          </div>
          <Skeleton className="h-12 w-32 bg-white/20" />
        </div>
      </div>
    );
  }

  // Error state
  if (statusError) {
    return (
      <div className="bg-gradient-to-r from-red-500 to-red-600 rounded-lg p-6 text-white">
        <div className="text-center">
          <h3 className="text-lg font-semibold mb-2">Unable to Load Attendance Status</h3>
          <p className="text-sm opacity-90">Please refresh the page or contact support if the issue persists.</p>
        </div>
      </div>
    );
  }

  // Method selection screen
  if (showMethodSelection) {
    return (
      <div className="bg-gradient-to-r from-blue-500 to-blue-600 rounded-lg p-6 text-white">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold">Choose Clock-In Method</h3>
          <Button 
            variant="ghost" 
            size="sm"
            onClick={handleBack}
            className="text-white hover:bg-white/20"
          >
            ← Back
          </Button>
        </div>
        
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {clockInMethods.filter(method => allowedMethods.includes(method.id)).map((method) => {
            const IconComponent = method.icon;
            const isProcessing = selectedMethod === method.id;
            
            return (
              <button
                key={method.id}
                onClick={() => handleMethodSelect(method.id)}
                disabled={isProcessing || isClockingIn}
                data-testid={`button-clock-in-${method.id}`}
                className={cn(
                  "flex flex-col items-center justify-center p-4 rounded-lg bg-white/10 hover:bg-white/20 border-2 border-transparent transition-all duration-200 text-white",
                  (isProcessing || isClockingIn) && "opacity-50 cursor-not-allowed"
                )}
              >
                <div className={cn(
                  "p-3 rounded-lg mb-2 bg-white/20",
                  (isProcessing || isClockingIn) && "animate-pulse"
                )}>
                  <IconComponent className="h-6 w-6 text-white" />
                </div>
                <span className="text-sm font-medium">
                  {isProcessing || isClockingIn ? "Processing..." : method.title}
                </span>
              </button>
            );
          })}
        </div>

        {(selectedMethod || isClockingIn) && (
          <div className="mt-4 p-3 bg-white/20 rounded-lg">
            <p className="text-sm text-white text-center">
              {selectedMethod === 'web' && "Authenticating web session..."}
              {selectedMethod === 'qr' && "Waiting for QR code scan..."}
              {selectedMethod === 'face' && "Initializing facial recognition..."}
              {isClockingIn && "Recording attendance..."}
            </p>
          </div>
        )}
      </div>
    );
  }

  // Main widget display based on attendance status
  const status = attendanceStatus?.status || 'initial';

  return (
    <div className="bg-gradient-to-r from-blue-500 to-blue-600 rounded-lg p-6 text-white">
      <div className="flex items-center justify-between">
        {/* Left section - Current Time */}
        <div className="flex items-center space-x-6">
          <div>
            <div className="text-sm opacity-90" data-testid="text-current-time-label">
              Current Time
            </div>
            <div className="text-3xl font-bold" data-testid="text-current-time">
              {formatTimeDisplay(currentTime)}
            </div>
            <div className="text-sm opacity-90" data-testid="text-current-date">
              {formatDate(currentTime)}
            </div>
          </div>
          
          {/* Divider line */}
          <div className="h-12 w-px bg-white/20 hidden sm:block"></div>
          
          {/* Shift Timings */}
          <div>
            <div className="text-sm opacity-90">Shift Timings:</div>
            <div className="text-lg font-semibold" data-testid="text-shift-timings">
              {shiftData ? `${shiftData.startTime} - ${shiftData.endTime}` : "9:00 AM - 6:00 PM"}
            </div>
          </div>
        </div>

        {/* Right section - Actions based on status */}
        <div className="flex items-center space-x-4">
          {/* State 1: Initial - Show Clock In button */}
          {status === 'initial' && (
            <>
              <div className="text-right hidden sm:block">
                <div className="text-sm opacity-90">Mark Your Attendance:</div>
              </div>
              <Button 
                onClick={handleClockInClick}
                disabled={selectedMethod !== null || isClockingIn}
                data-testid="button-clock-in-main"
                className={cn(
                  "bg-green-500 hover:bg-green-600 text-white px-6 py-3 text-lg font-semibold transition-all duration-200",
                  (selectedMethod || isClockingIn) && "opacity-50 cursor-not-allowed"
                )}
              >
                {isClockingIn ? "Processing..." : "Clock In"}
              </Button>
            </>
          )}

          {/* State 2: Clocked In - Show clock-in time, Break and Clock Out buttons */}
          {status === 'clocked_in' && (
            <div className="flex flex-col items-end space-y-2">
              <div className="text-right">
                <div className="text-sm opacity-90">Clocked In:</div>
                <div className="text-lg font-semibold" data-testid="text-clock-in-time">
                  {attendanceStatus?.clockIn && formatTime(attendanceStatus.clockIn)}
                </div>
              </div>
              <div className="flex space-x-2">
                <Button
                  onClick={() => startBreak()}
                  disabled={isProcessingBreak}
                  data-testid="button-start-break"
                  className="bg-yellow-500 hover:bg-yellow-600 text-white px-4 py-2 flex items-center space-x-2"
                >
                  <Coffee className="h-4 w-4" />
                  <span>{isProcessingBreak ? "Starting..." : "Break"}</span>
                </Button>
                <Button
                  onClick={() => clockOut()}
                  disabled={isClockingOut}
                  data-testid="button-clock-out"
                  className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 flex items-center space-x-2"
                >
                  <LogOut className="h-4 w-4" />
                  <span>{isClockingOut ? "Clocking Out..." : "Clock Out"}</span>
                </Button>
              </div>
            </div>
          )}

          {/* State 3: On Break - Show break start time and End Break button only */}
          {status === 'on_break' && (
            <div className="flex flex-col items-end space-y-2">
              <div className="text-right">
                <div className="text-sm opacity-90">On Break Since:</div>
                <div className="text-lg font-semibold" data-testid="text-break-start-time">
                  {attendanceStatus?.currentBreakStart && formatTime(attendanceStatus.currentBreakStart)}
                </div>
                <div className="text-sm opacity-90" data-testid="text-current-break-duration">
                  Duration: {currentBreakDuration}
                </div>
                <div className="text-xs opacity-75 mt-1">
                  End break to clock out
                </div>
              </div>
              <div className="flex space-x-2">
                <Button
                  onClick={() => endBreak()}
                  disabled={isProcessingBreak}
                  data-testid="button-end-break"
                  className="bg-green-500 hover:bg-green-600 text-white px-6 py-2 flex items-center space-x-2"
                >
                  <Play className="h-4 w-4" />
                  <span>{isProcessingBreak ? "Ending..." : "End Break"}</span>
                </Button>
              </div>
            </div>
          )}

          {/* State 4: Completed - Show complete summary */}
          {status === 'completed' && (
            <div className="text-right space-y-2">
              <div className="text-sm opacity-90">Attendance Complete</div>
              <div className="space-y-1">
                <div className="text-sm">
                  <span className="opacity-90">Clock In: </span>
                  <span className="font-semibold" data-testid="text-final-clock-in">
                    {attendanceStatus?.clockIn && formatTime(attendanceStatus.clockIn)}
                  </span>
                </div>
                {attendanceStatus?.breakPeriods && attendanceStatus.breakPeriods.length > 0 && (
                  <div className="text-sm">
                    <span className="opacity-90">Break: </span>
                    <span className="font-semibold" data-testid="text-break-summary">
                      {attendanceStatus.breakPeriods.map((breakPeriod, index) => (
                        <span key={index}>
                          {formatTime(breakPeriod.startTime)} - {formatTime(breakPeriod.endTime)} ({breakPeriod.duration})
                        </span>
                      ))}
                    </span>
                  </div>
                )}
                <div className="text-sm">
                  <span className="opacity-90">Clock Out: </span>
                  <span className="font-semibold" data-testid="text-final-clock-out">
                    {attendanceStatus?.clockOut && formatTime(attendanceStatus.clockOut)}
                  </span>
                </div>
                <div className="text-sm">
                  <span className="opacity-90">Total Hours: </span>
                  <span className="font-semibold" data-testid="text-total-hours">
                    {attendanceStatus?.totalHours || 'Calculating...'}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
      
      {/* Mobile-friendly layout adjustments */}
      <div className="sm:hidden mt-4 pt-4 border-t border-white/20">
        <div className="flex justify-between items-center">
          <div className="text-sm opacity-90">
            {status === 'initial' && "Mark Your Attendance:"}
            {status === 'clocked_in' && "Actions Available:"}
            {status === 'on_break' && "Currently on Break:"}
            {status === 'completed' && "Attendance Complete"}
          </div>
        </div>
      </div>
    </div>
  );
}