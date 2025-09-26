import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

export function useClockIn() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const clockInMutation = useMutation({
    mutationFn: async (method: 'web' | 'qr' | 'face') => {
      // Get authentication data from localStorage
      const orgAuth = localStorage.getItem('orgAuth');
      
      // Get employee_number from localStorage
      const employeeNumber = localStorage.getItem('employee_number');
      
      if (!employeeNumber) {
        throw new Error('Employee number not found. Please refresh the page and try again.');
      }

      // Make API call to clock in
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
    onSuccess: ({ result, method }) => {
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

      // Refresh the attendance data to show updated information
      queryClient.invalidateQueries({ queryKey: ['/api/attendance/my-logs'] });
      queryClient.invalidateQueries({ queryKey: ['/api/attendance/today'] });
      queryClient.invalidateQueries({ queryKey: ['/api/attendance/check-manual-entry-access'] });
      queryClient.invalidateQueries({ queryKey: ['/api/attendance/records'] });
    },
    onError: (error: Error) => {
      console.error('Clock in error:', error);
      toast({
        title: "Clock In Failed",
        description: error.message || "Unable to connect to attendance system",
        variant: "destructive"
      });
    }
  });

  return {
    handleClockIn: clockInMutation.mutate,
    isClockingIn: clockInMutation.isPending,
    clockInError: clockInMutation.error
  };
}