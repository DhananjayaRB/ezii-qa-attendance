import { QueryClient, QueryFunction } from "@tanstack/react-query";

async function throwIfResNotOk(res: Response) {
  if (!res.ok) {
    const text = (await res.text()) || res.statusText;
    throw new Error(`${res.status}: ${text}`);
  }
}

// Centralized token management - always get fresh token from localStorage
function getAuthToken(): string | null {
  // Always prioritize localStorage.orgAuth as requested by user
  const orgAuthData = localStorage.getItem('orgAuth');
  if (orgAuthData) {
    try {
      const parsedAuth = JSON.parse(orgAuthData);
      return parsedAuth.token;
    } catch (error) {
      console.warn('Failed to parse orgAuth data:', error);
    }
  }
  
  // Fallback to sessionStorage if localStorage doesn't have it
  const sessionAuthData = sessionStorage.getItem('orgAuth');
  if (sessionAuthData) {
    try {
      const parsedAuth = JSON.parse(sessionAuthData);
      return parsedAuth.token;
    } catch (error) {
      console.warn('Failed to parse sessionStorage orgAuth data:', error);
    }
  }
  
  // Final fallback to old authToken method
  return localStorage.getItem("authToken");
}

// Decode JWT to extract organization ID and other claims
function getOrgIdFromToken(): number | null {
  try {
    const token = getAuthToken();
    if (!token) return null;
    
    // Decode JWT payload (second part of token)
    const payload = JSON.parse(atob(token.split('.')[1]));
    return payload.org_id || null;
  } catch (error) {
    console.error('Failed to decode JWT token:', error);
    return null;
  }
}

export async function apiRequest(
  method: string,
  url: string,
  data?: unknown | undefined,
): Promise<Response> {
  console.log(`🌐 API REQUEST: ${method} ${url}`, data ? { data } : '');
  
  const headers: Record<string, string> = data ? { "Content-Type": "application/json" } : {};

  // Always use fresh token from localStorage - no hardcoded tokens!
  const token = getAuthToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
    console.log('🔐 AUTH TOKEN: Found and attached to request');
  } else {
    console.warn('❌ AUTH TOKEN: No auth token found in localStorage');
  }

  console.log('📤 FETCH: About to make fetch request with headers:', headers);
  
  const res = await fetch(url, {
    method,
    headers,
    body: data ? JSON.stringify(data) : undefined,
    credentials: "include",
  });

  console.log(`📥 FETCH RESPONSE: ${res.status} ${res.statusText}`);
  await throwIfResNotOk(res);
  return res;
}

type UnauthorizedBehavior = "returnNull" | "throw";
export const getQueryFn: <T>(options: {
  on401: UnauthorizedBehavior;
}) => QueryFunction<T> =
  ({ on401: unauthorizedBehavior }) =>
  async ({ queryKey }) => {
    const headers: Record<string, string> = {};

    // Always use fresh token from localStorage - no dev-token bypass!
    const token = getAuthToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    } else {
      console.warn('No auth token found in localStorage for query');
    }

    const res = await fetch(queryKey[0] as string, {
      credentials: "include",
      headers,
    });

    if (unauthorizedBehavior === "returnNull" && res.status === 401) {
      return null;
    }

    await throwIfResNotOk(res);
    return await res.json();
  };

// Export helper functions for use throughout the app
export { getAuthToken, getOrgIdFromToken };

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryFn: getQueryFn({ on401: "throw" }),
      refetchInterval: false,
      refetchOnWindowFocus: false,
      staleTime: Infinity,
      retry: false,
    },
    mutations: {
      retry: false,
    },
  },
});
