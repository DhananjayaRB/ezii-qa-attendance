import { useQuery } from '@tanstack/react-query';
import { employeeApi } from '@/lib/employeeApi';

export const useWorkerTypes = () => {
  return useQuery({
    queryKey: ['worker-types'],
    queryFn: employeeApi.fetchWorkerTypes,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes (renamed from cacheTime in v5)
    enabled: true, // Enable automatic fetching for roles component
  });
};