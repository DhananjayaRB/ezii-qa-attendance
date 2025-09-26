import { useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchWorkPatternData, clearWorkPatternCache, ProcessedWorkPatternResponse } from '@/lib/workPatternApi';

export function useWorkPattern(employeeNumber: string | null) {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['work-pattern', employeeNumber],
    queryFn: () => {
      if (!employeeNumber) {
        throw new Error('Employee number is required');
      }
      return fetchWorkPatternData(employeeNumber);
    },
    enabled: !!employeeNumber,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
    retry: 2,
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
  });

  const invalidateWorkPattern = () => {
    if (employeeNumber) {
      clearWorkPatternCache(employeeNumber);
      queryClient.invalidateQueries({ queryKey: ['work-pattern', employeeNumber] });
    }
  };

  const refetchWorkPattern = () => {
    if (employeeNumber) {
      clearWorkPatternCache(employeeNumber);
      query.refetch();
    }
  };

  return {
    ...query,
    invalidateWorkPattern,
    refetchWorkPattern,
    workPatternData: query.data as ProcessedWorkPatternResponse | undefined,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
  };
}

// Hook for getting employee number from localStorage
export function useEmployeeNumber(): string | null {
  if (typeof window === 'undefined') return null;
  const employeeNumber = localStorage.getItem('employee_number');
  console.log('🔍 useEmployeeNumber - Retrieved:', employeeNumber);
  return employeeNumber;
}
