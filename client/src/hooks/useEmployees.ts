import { useQuery } from "@tanstack/react-query";
import type { EmployeeResponse } from "@/lib/employeeApi";

export function useEmployees() {
  return useQuery({
    queryKey: ["/api/employees/worker-master-leave"],
    queryFn: async (): Promise<EmployeeResponse> => {
      const { fetchEmployeeData } = await import('@/lib/employeeApi');
      return fetchEmployeeData();
    },
    retry: 1,
  });
}