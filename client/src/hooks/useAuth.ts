import { useQuery } from "@tanstack/react-query";

// Cache to prevent multiple API calls for the same user
const employeeNumberFetchCache = new Set<string>();
const employeeNumberFetchPromises = new Map<string, Promise<void>>();

// Function to fetch employee_number from worker-master API and store in localStorage
async function fetchAndStoreEmployeeNumber(orgAuth: any): Promise<void> {
  try {
    if (!orgAuth?.token || !orgAuth?.userId) {
      console.warn('Missing token or userId for employee number lookup');
      return;
    }

    const userId = orgAuth.userId;
    
    // Check if we already have the employee number for this user
    const existingEmployeeNumber = localStorage.getItem('employee_number');
    if (existingEmployeeNumber) {
      console.log('✅ Employee number already exists in localStorage:', existingEmployeeNumber);
      return;
    }

    // Check if we're already fetching for this user
    if (employeeNumberFetchCache.has(userId)) {
      console.log('🔄 Employee number fetch already in progress for userId:', userId);
      return employeeNumberFetchPromises.get(userId);
    }

    // Check if we already tried to fetch for this user (to prevent infinite retries)
    const fetchKey = `employee_fetch_attempted_${userId}`;
    if (localStorage.getItem(fetchKey)) {
      console.log('⏭️ Employee number fetch already attempted for userId:', userId);
      return;
    }

    console.log('🔍 Fetching employee_number for userId:', userId);
    
    // Mark as fetching and store the promise
    employeeNumberFetchCache.add(userId);
    localStorage.setItem(fetchKey, 'true');
    
    const fetchPromise = (async () => {
      try {
        // Call worker-master-leave API using the same pattern as employeeApi.ts
        const response = await fetch('https://qa-api.resolveindia.com/reports/worker-master-leave', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${orgAuth.token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            userBlocks: [],
            userWise: 0,
            workerType: 0,
            attribute: 0,
            subAttributeId: 0
          })
        });

        if (!response.ok) {
          throw new Error(`Worker-master-leave API failed: ${response.status} ${response.statusText}`);
        }

        const data = await response.json();
        console.log('📊 Worker-master-leave response received');

        // Find employee by matching userId with user_id field
        const employees = data?.data?.data || [];
        const matchingEmployee = employees.find((emp: any) => emp.user_id === userId);

        if (matchingEmployee?.employee_number) {
          console.log('✅ Found employee_number:', matchingEmployee.employee_number, 'for userId:', userId);
          localStorage.setItem('employee_number', matchingEmployee.employee_number);
        } else {
          console.warn('❌ No matching employee found for userId:', userId);
        }
      } finally {
        // Clean up cache
        employeeNumberFetchCache.delete(userId);
        employeeNumberFetchPromises.delete(userId);
      }
    })();

    // Store the promise so other calls can wait for it
    employeeNumberFetchPromises.set(userId, fetchPromise);
    
    return fetchPromise;
  } catch (error) {
    console.error('❌ Failed to fetch employee_number:', error);
    // Clean up cache on error
    if (orgAuth?.userId) {
      employeeNumberFetchCache.delete(orgAuth.userId);
      employeeNumberFetchPromises.delete(orgAuth.userId);
    }
  }
}

export function useAuth() {
  // Get organization auth data - read from localStorage.orgAuth first as requested by user
  const getOrgAuth = () => {
    try {
      // Always prioritize localStorage.orgAuth as requested by user
      const localAuth = localStorage.getItem('orgAuth');
      if (localAuth) {
        const parsedAuth = JSON.parse(localAuth);
        
        // Check if we need to fetch employee_number for this user
        const employeeNumber = localStorage.getItem('employee_number');
        if (!employeeNumber && parsedAuth?.userId && parsedAuth?.token) {
          console.log('🔍 No employee_number found, fetching for userId:', parsedAuth.userId);
          // Fetch and store employee_number mapping
          fetchAndStoreEmployeeNumber(parsedAuth).catch(error => {
            console.warn('Failed to fetch employee number from localStorage auth:', error);
          });
        }
        
        return parsedAuth;
      }

      // Fallback to sessionStorage if localStorage doesn't have it
      const sessionAuth = sessionStorage.getItem('orgAuth');
      if (sessionAuth) {
        return JSON.parse(sessionAuth);
      }

      // Try to read JWT or session cookies
      const cookies = document.cookie.split(';');
      let jwtToken = null;
      let sessionCookieFound = false;
      
      for (let cookie of cookies) {
        const [name, value] = cookie.trim().split('=');
        if (name === 'jwt_token' || name === 'authToken' || name === 'token') {
          jwtToken = value;
          break;
        }
        // Check for known session cookies
        if (name === 'connect.sid' || name === 'replit_token' || name === 'replit_auth' || name === 'session') {
          sessionCookieFound = true;
        }
      }

      // If we have a JWT token, decode it (client-side decode for org info only)
      if (jwtToken && jwtToken !== 'undefined') {
        try {
          const payload = JSON.parse(atob(jwtToken.split('.')[1]));
          const orgAuth = {
            orgId: payload.org_id,
            userId: payload.user_id,
            roleId: payload.role_id,
            userTypeId: payload.user_type_id,
            roleName: payload.role_name,
            token: jwtToken
          };
          // Cache in sessionStorage (cleared on tab close, not localStorage)
          sessionStorage.setItem('orgAuth', JSON.stringify(orgAuth));
          
          // Fetch and store employee_number mapping immediately after orgAuth is established
          fetchAndStoreEmployeeNumber(orgAuth).catch(error => {
            console.warn('Failed to fetch employee number:', error);
          });
          
          return orgAuth;
        } catch (e) {
          console.warn('Failed to decode JWT token:', e);
        }
      }

      // If session cookie found, return minimal auth object
      if (sessionCookieFound) {
        return {
          orgId: null, // Will be determined by backend
          userId: null,
          roleId: null,
          userTypeId: null,
          roleName: null,
          token: null // Session-based auth uses cookies, not Authorization header
        };
      }
      
      // No fallback - no auth found
      return null;
    } catch {
      // No fallback - no auth found
      return null;
    }
  };

  const orgAuth = getOrgAuth();

  // Accept various forms of authentication
  // JWT with orgId, dev-token, or session-based auth (orgAuth exists but may have null values)
  const hasAuth = orgAuth && (orgAuth.orgId || orgAuth.token === 'dev-token' || orgAuth.token === null);
  if (!hasAuth) {
    return {
      user: null,
      isLoading: false,
      isAuthenticated: false,
      orgAuth: null,
      isOrgUser: false,
      getAuthHeaders: () => {
        throw new Error('No valid authentication token available');
      },
    };
  }

  // Helper function to get auth headers for API calls
  const getAuthHeaders = () => {
    const currentAuth = getOrgAuth(); // Get fresh auth data each time
    const headers: Record<string, string> = {};
    
    if (currentAuth?.token && currentAuth?.orgId) {
      headers['Authorization'] = `Bearer ${currentAuth.token}`;
      // Never send X-Org-Id - org ID must come from JWT token only
    } else {
      throw new Error('No valid authentication token available');
    }
    
    return headers;
  };

  // Always return authenticated user for development
  return {
    user: {
      id: orgAuth.userId || "1",
      email: "admin@resolve.com",
      firstName: "Admin",
      lastName: "User", 
      profileImageUrl: null,
      role: orgAuth.roleName || "admin"
    },
    isLoading: false,
    isAuthenticated: true,
    orgAuth,
    isOrgUser: true,
    getAuthHeaders,
  };
}