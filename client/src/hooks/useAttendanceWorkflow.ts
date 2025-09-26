import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

// Types for attendance workflow
export interface AttendanceStatus {
  status: 'initial' | 'clocked_in' | 'on_break' | 'completed';
  clockIn: string | null;
  clockOut: string | null;
  breakPeriods: Array<{
    startTime: string;
    endTime: string;
    duration: string;
  }>;
  totalHours: string | null;
  isOnBreak: boolean;
  currentBreakStart: string | null;
  clockInMethod?: string;
}

export function useAttendanceStatus() {
  // Get employee_number from localStorage
  const employeeNumber = localStorage.getItem('employee_number');
  
  return useQuery<AttendanceStatus>({
    queryKey: ['/api/attendance/today-status', employeeNumber],
    queryFn: async () => {
      const orgAuth = localStorage.getItem('orgAuth');
      const token = orgAuth ? JSON.parse(orgAuth).token : '';
      
      const url = employeeNumber 
        ? `/api/attendance/today-status?employee_number=${employeeNumber}`
        : '/api/attendance/today-status';
      
      const response = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (!response.ok) {
        throw new Error('Failed to fetch attendance status');
      }
      
      return response.json();
    },
    enabled: !!employeeNumber, // Only run query when employeeNumber is available
    refetchInterval: 30000, // Refresh every 30 seconds
  });
}

export function useClockInWorkflow() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const clockInMutation = useMutation({
    mutationFn: async (method: 'web' | 'qr' | 'face') => {
      const orgAuth = localStorage.getItem('orgAuth');
      
      // Get employee_number from localStorage
      const employeeNumber = localStorage.getItem('employee_number');
      
      if (!employeeNumber) {
        throw new Error('Employee number not found. Please refresh the page and try again.');
      }
      
      const response = await fetch('/api/attendance/clock-in', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${JSON.parse(orgAuth || '{}').token || ''}`
        },
        body: JSON.stringify({
          method,
          employee_number: employeeNumber,
          location: 'Web Browser',
          deviceInfo: navigator.userAgent
        })
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Failed to record attendance");
      }

      return { result, method };
    },
    onSuccess: ({ method }) => {
      const methodNames = {
        web: 'Web Check In',
        qr: 'QR Code Scan',
        face: 'Facial Recognition'
      };

      const currentTime = new Date().toLocaleTimeString('en-US', { 
        hour: '2-digit', 
        minute: '2-digit',
        hour12: true 
      });

      toast({
        title: "Clock In Successful",
        description: `You have clocked in using ${methodNames[method]} at ${currentTime}`,
      });

      // Refresh attendance status
      queryClient.invalidateQueries({ queryKey: ['/api/attendance/today-status'] });
      queryClient.invalidateQueries({ queryKey: ['/api/attendance/my-logs'] });
      queryClient.invalidateQueries({ queryKey: ['/api/attendance/check-manual-entry-access'] });
    },
    onError: (error: Error) => {
      toast({
        title: "Clock In Failed",
        description: error.message || "Unable to connect to attendance system",
        variant: "destructive"
      });
    }
  });

  const clockOutMutation = useMutation({
    mutationFn: async () => {
      const orgAuth = localStorage.getItem('orgAuth');
      
      const response = await fetch('/api/attendance/clock-out', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${JSON.parse(orgAuth || '{}').token || ''}`
        }
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Failed to clock out");
      }

      return result;
    },
    onSuccess: () => {
      const currentTime = new Date().toLocaleTimeString('en-US', { 
        hour: '2-digit', 
        minute: '2-digit',
        hour12: true 
      });

      toast({
        title: "Clock Out Successful",
        description: `You have clocked out at ${currentTime}`,
      });

      // Refresh attendance status
      queryClient.invalidateQueries({ queryKey: ['/api/attendance/today-status'] });
      queryClient.invalidateQueries({ queryKey: ['/api/attendance/my-logs'] });
    },
    onError: (error: Error) => {
      toast({
        title: "Clock Out Failed",
        description: error.message || "Unable to connect to attendance system",
        variant: "destructive"
      });
    }
  });

  const breakMutation = useMutation({
    mutationFn: async (action: 'start' | 'end') => {
      const orgAuth = localStorage.getItem('orgAuth');
      
      // Get employee_number from localStorage
      const employeeNumber = localStorage.getItem('employee_number');
      
      if (!employeeNumber) {
        throw new Error('Employee number not found. Please refresh the page and try again.');
      }
      
      const response = await fetch('/api/attendance/break', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${JSON.parse(orgAuth || '{}').token || ''}`
        },
        body: JSON.stringify({ 
          action,
          employee_number: employeeNumber
        })
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || `Failed to ${action} break`);
      }

      return { result, action };
    },
    onSuccess: ({ action }) => {
      const currentTime = new Date().toLocaleTimeString('en-US', { 
        hour: '2-digit', 
        minute: '2-digit',
        hour12: true 
      });

      toast({
        title: action === 'start' ? "Break Started" : "Break Ended",
        description: `Break ${action === 'start' ? 'started' : 'ended'} at ${currentTime}`,
      });

      // Refresh attendance status
      queryClient.invalidateQueries({ queryKey: ['/api/attendance/today-status'] });
      queryClient.invalidateQueries({ queryKey: ['/api/attendance/my-logs'] });
    },
    onError: (error: Error) => {
      toast({
        title: "Break Action Failed",
        description: error.message || "Unable to process break request",
        variant: "destructive"
      });
    }
  });

  return {
    clockIn: clockInMutation.mutate,
    clockOut: clockOutMutation.mutate,
    startBreak: () => breakMutation.mutate('start'),
    endBreak: () => breakMutation.mutate('end'),
    isClockingIn: clockInMutation.isPending,
    isClockingOut: clockOutMutation.isPending,
    isProcessingBreak: breakMutation.isPending,
    clockInError: clockInMutation.error,
    clockOutError: clockOutMutation.error,
    breakError: breakMutation.error
  };
}