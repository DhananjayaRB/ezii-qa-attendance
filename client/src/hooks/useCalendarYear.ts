import { useQuery } from "@tanstack/react-query";

interface CalendarYearData {
  startDate: string;
  endDate: string;
  isReadOnly: boolean;
  source: string;
}

interface CalendarYearResponse {
  data: CalendarYearData;
}

export function useCalendarYear() {
  return useQuery<CalendarYearResponse>({
    queryKey: ["/api/config/calendar-year"],
    queryFn: async () => {
      try {
        // Fetch from backend API with auth headers
        // Always prioritize localStorage.orgAuth as requested by user
        const orgAuthData = localStorage.getItem('orgAuth') || sessionStorage.getItem('orgAuth');
        const headers: Record<string, string> = {};
        
        if (orgAuthData) {
          const parsedAuth = JSON.parse(orgAuthData);
          if (parsedAuth.token) {
            headers['Authorization'] = `Bearer ${parsedAuth.token}`;
          }
        }
        
        const response = await fetch('/api/config/calendar-year', { headers });
        if (!response.ok) {
          throw new Error('Failed to fetch calendar year');
        }
        
        const data = await response.json();
        return data;
      } catch (error) {
        console.error("Error fetching calendar year:", error);
        // Fallback to 2025 if error occurs
        return {
          data: {
            startDate: "01-Jan-2025",
            endDate: "31-Dec-2025",
            isReadOnly: true,
            source: "core_module"
          }
        };
      }
    },
    retry: 1, // Retry once on failure
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
}

export function validateDateRange(startDate: string, endDate: string): { isValid: boolean; error?: string } {
  const start = new Date(startDate);
  const end = new Date(endDate);
  
  if (isNaN(start.getTime()) || isNaN(end.getTime())) {
    return { isValid: false, error: "Invalid date format" };
  }
  
  if (end < start) {
    return { isValid: false, error: "End date cannot be earlier than start date" };
  }
  
  return { isValid: true };
}