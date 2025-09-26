import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

export interface Employee {
  employee_number: string;
  user_name: string;
  user_id: string;
  first_name: string;
  middle_name: string;
  last_name: string;
  email: string;
  communication_email: string;
  Mobile_number_1: string;
  Mobile_number_2: string;
  date_of_joining: string;
  last_working_day: string;
  gender_name: string;
  date_of_birth: string | null;
  user_role_name: string;
  worker_type: string;
  user_profile: string;
  is_differently_abled: string;
  leave_id: string;
  band_name: string;
  level_name: string;
  designation_name: string;
  vendor_name: string;
  type_id_0: string;
}

export function useEmployeeData() {
  // Get the auth token from localStorage
  const getAuthToken = () => {
    try {
      const orgAuth = localStorage.getItem('orgAuth');
      if (orgAuth) {
        const authData = JSON.parse(orgAuth);
        return authData.token;
      }
    } catch (error) {
      console.error('Error getting auth token:', error);
    }
    return null;
  };

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["/api/employees"],
    queryFn: async () => {
      const token = getAuthToken();
      if (!token) {
        throw new Error('No authentication token available');
      }

      const response = await apiRequest("/api/employees", {
        method: "POST",
        body: { token }
      });

      return response;
    },
    enabled: !!getAuthToken(), // Only fetch if we have a token
    retry: 1,
    refetchOnWindowFocus: false
  });

  const employees: Employee[] = data?.data || [];

  return {
    employees,
    isLoading,
    error,
    refetch,
    hasEmployees: employees.length > 0
  };
}