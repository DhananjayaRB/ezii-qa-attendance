// Work Pattern API service for fetching holiday data
export interface WorkPatternMetadata {
  id: number;
  name: string;
  start_date: string;
  end_date: string;
  total_holidays: number;
  mandatory_holidays_count: number;
  optional_holidays_count: number;
}

export interface Holiday {
  id: number;
  name: string;
  date: string;
  type: 'Mandatory' | 'Optional';
  status: 'claimed' | 'unclaimed' | 'approved' | 'inprogress' | 'mandatory';
  action: string;
  // API response fields
  holidayName?: string;
  selectedDate?: string;
  holidayType?: string;
  holidayStatus?: number;
}

export interface WorkPatternHoliday {
  holiday_id: number;
  type: 'mandatory' | 'optional';
}

export interface WorkPatternEmployee {
  id: number;
  user_id: number;
  name?: string;
  employee_number?: string;
}

export interface WorkPatternData {
  id: number;
  patternName: string;
  startDate: string;
  endDate: string;
  numberOfWorkingDays: number;
  numberOfNonWorkingDays: number;
  totalHolidays: number;
  selectedHolidays: number[];
  workType: string;
  nonWorkingDays: any[];
  maxHolidaysForEmp: number;
  customDays: any;
  employees: number[] | null;
}

export interface WorkPatternResponse {
  success: boolean;
  data: WorkPatternData[];
  message?: string;
}

export interface HolidayDetailsResponse {
  success: boolean;
  data: Holiday[];
  message?: string;
}

export interface ProcessedWorkPatternResponse {
  success: boolean;
  data: {
    metadata: WorkPatternMetadata;
    mandatory_holidays: Holiday[];
    optional_holidays: Holiday[];
  };
  message?: string;
}

// Cache for work pattern data to avoid redundant API calls
const workPatternCache = new Map<string, { data: ProcessedWorkPatternResponse; timestamp: number }>();
const holidayDetailsCache = new Map<number, { data: Holiday; timestamp: number }>();
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

// Fetch holiday details by ID
async function fetchHolidayDetails(holidayId: number, token: string): Promise<Holiday> {
  // Check cache first
  const cached = holidayDetailsCache.get(holidayId);
  if (cached && (Date.now() - cached.timestamp) < CACHE_DURATION) {
    return cached.data;
  }

  console.log('📡 Fetching holiday details for ID:', holidayId);
  
  const holidayUrl = `https://qa-api.resolveindia.com/organization/holidays?id=${holidayId}`;
  console.log('🌐 Holiday URL:', holidayUrl);
  
  const response = await fetch(holidayUrl, {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
  });
  
  console.log('📊 Holiday Response Status:', response.status, response.statusText);
  
  if (!response.ok) {
    const errorText = await response.text();
    console.error('❌ Holiday API Error Response:', errorText);
    throw new Error(`Holiday details API failed: ${response.status} ${response.statusText} - ${errorText}`);
  }
  
  const data: HolidayDetailsResponse = await response.json();
  console.log('📊 Holiday Details Response for ID', holidayId, ':', data);
  
  if (!data.data || data.data.length === 0) {
    console.warn('⚠️ No holiday data returned for ID:', holidayId);
    throw new Error(`No holiday data found for ID: ${holidayId}`);
  }
  
  // Find the specific holiday by ID instead of taking the first one
  const holiday = data.data.find(h => h.id === holidayId);
  if (!holiday) {
    console.warn('⚠️ Holiday with ID', holidayId, 'not found in response');
    throw new Error(`Holiday with ID ${holidayId} not found in response`);
  }
  
  console.log('📊 Processed Holiday for ID', holidayId, ':', holiday);
  
  // Cache the holiday details
  holidayDetailsCache.set(holidayId, {
    data: holiday,
    timestamp: Date.now()
  });
  
  return holiday;
}

export async function fetchWorkPatternData(employeeNumber: string): Promise<ProcessedWorkPatternResponse> {
  // Check cache first
  const cacheKey = `work-pattern-${employeeNumber}`;
  const cached = workPatternCache.get(cacheKey);
  
  if (cached && (Date.now() - cached.timestamp) < CACHE_DURATION) {
    console.log('📋 Using cached work pattern data for employee:', employeeNumber);
    return cached.data;
  }

  // Get current token from localStorage
  const orgAuth = localStorage.getItem('orgAuth');
  if (!orgAuth) {
    throw new Error('No authentication token found');
  }
  
  const authData = JSON.parse(orgAuth);
  const token = authData.token;
  
  if (!token) {
    throw new Error('Authentication token is missing');
  }
  
  console.log('📡 Fetching work pattern data for employee:', employeeNumber);
  console.log('🔑 Using token:', token ? `${token.substring(0, 20)}...` : 'NO TOKEN');
  
  try {
    // Step 1: Call the Work-Pattern API to get work patterns with holiday IDs
    // Try with user_id first (from JWT token), then fallback to employee_number
    let userId = null;
    if (token) {
      try {
        const parts = token.split('.');
        const payload = JSON.parse(atob(parts[1]));
        userId = payload.user_id;
        console.log('🔍 JWT user_id:', userId);
      } catch (error) {
        console.warn('⚠️ Could not decode JWT token:', error);
      }
    }
    
    // Use user_id if available, otherwise fallback to employee_number
    const paramName = userId ? 'user_id' : 'employee_number';
    const paramValue = userId || employeeNumber;
    const workPatternUrl = `https://qa-api.resolveindia.com/organization/get-work-patterns?${paramName}=${paramValue}`;
    console.log('🌐 Work Pattern URL:', workPatternUrl);
    console.log('🔍 Using parameter:', paramName, '=', paramValue);
    
    const workPatternResponse = await fetch(workPatternUrl, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    
    console.log('📊 Work Pattern Response Status:', workPatternResponse.status, workPatternResponse.statusText);
    
    if (!workPatternResponse.ok) {
      const errorText = await workPatternResponse.text();
      console.error('❌ Work-Pattern API Error Response:', errorText);
      console.error('❌ Work-Pattern API Headers:', Object.fromEntries(workPatternResponse.headers.entries()));
      throw new Error(`Work-Pattern API failed: ${workPatternResponse.status} ${workPatternResponse.statusText} - ${errorText}`);
    }
    
    const workPatternData: WorkPatternResponse = await workPatternResponse.json();
    console.log('📊 Work-Pattern response received for employee:', employeeNumber);
    console.log('📊 Work-Pattern data:', JSON.stringify(workPatternData, null, 2));
    
    if (!workPatternData.data || workPatternData.data.length === 0) {
      throw new Error('No work patterns found for employee');
    }
    
    // Get user_id from JWT token to find the correct work pattern
    let targetUserId = null;
    if (token) {
      try {
        const parts = token.split('.');
        const payload = JSON.parse(atob(parts[1]));
        targetUserId = payload.user_id;
        console.log('🔍 Looking for work pattern containing user_id:', targetUserId);
      } catch (error) {
        console.warn('⚠️ Could not decode JWT token:', error);
      }
    }
    
    // Find the work pattern that contains the user_id in its employees array
    let workPattern = null;
    if (targetUserId) {
      workPattern = workPatternData.data.find(pattern => {
        if (pattern.employees && Array.isArray(pattern.employees)) {
          // Convert both to numbers for comparison since employees array contains numbers
          const targetUserIdNum = parseInt(targetUserId);
          return pattern.employees.some(emp => {
            // employees array contains numbers (user IDs)
            return emp === targetUserIdNum;
          });
        }
        return false;
      });
    }
    
    // Fallback to first work pattern if no match found
    if (!workPattern) {
      console.log('⚠️ No work pattern found for user_id, using first available pattern');
      workPattern = workPatternData.data[0];
    }
    
    console.log('📊 Selected work pattern:', JSON.stringify(workPattern, null, 2));
    
    // Log employees in the selected work pattern for debugging
    if (workPattern.employees && Array.isArray(workPattern.employees)) {
      console.log('👥 Employees in selected work pattern:', workPattern.employees);
      const targetUserIdNum = parseInt(targetUserId);
      const foundEmployee = workPattern.employees.find(emp => emp === targetUserIdNum);
      if (foundEmployee) {
        console.log('✅ Found matching employee:', foundEmployee);
      } else {
        console.log('⚠️ No matching employee found for user_id:', targetUserId);
      }
    }
    
    // Check for holidays in selectedHolidays array (API returns this field)
    const holidayIds = workPattern.selectedHolidays || [];
    if (holidayIds.length === 0) {
      console.log('⚠️ No holidays found in work pattern');
      // Return empty response if no holidays
      return {
        success: true,
        data: {
          metadata: {
            id: workPattern.id,
            name: workPattern.patternName,
            start_date: workPattern.startDate,
            end_date: workPattern.endDate,
            total_holidays: 0,
            mandatory_holidays_count: 0,
            optional_holidays_count: 0
          },
          mandatory_holidays: [],
          optional_holidays: []
        },
        message: 'Work pattern found but no holidays configured'
      };
    }
    
    // Step 2: Fetch holiday details for all holiday IDs
    console.log('📊 Fetching details for', holidayIds.length, 'holidays');
    const holidayPromises = holidayIds.map(holidayId => 
      fetchHolidayDetails(holidayId, token).catch(error => {
        console.error(`❌ Failed to fetch holiday details for ID ${holidayId}:`, error);
        return null; // Return null for failed requests
      })
    );
    
    const holidayDetails = await Promise.all(holidayPromises);
    const validHolidayDetails = holidayDetails.filter(holiday => holiday !== null);
    console.log('📊 Holiday details fetched:', validHolidayDetails.length, 'out of', holidayIds.length);
    
    if (validHolidayDetails.length === 0) {
      console.warn('⚠️ No valid holiday details were fetched');
      // Return empty response if no holidays could be fetched
      return {
        success: true,
        data: {
          metadata: {
            id: workPattern.id,
            name: workPattern.patternName,
            start_date: workPattern.startDate,
            end_date: workPattern.endDate,
            total_holidays: holidayIds.length,
            mandatory_holidays_count: 0,
            optional_holidays_count: 0
          },
          mandatory_holidays: [],
          optional_holidays: []
        },
        message: 'Work pattern found but holiday details could not be fetched'
      };
    }
    
    // Step 3: Separate mandatory and optional holidays
    // Note: The API doesn't specify which holidays are mandatory/optional in the work pattern
    // We'll need to determine this from the holiday details or make an assumption
    const mandatoryHolidays: Holiday[] = [];
    const optionalHolidays: Holiday[] = [];
    
    validHolidayDetails.forEach((holiday) => {
      // Determine if it's mandatory or optional based on holidayStatus
      // holidayStatus = 1 means Mandatory, holidayStatus = 0 means Optional
      const isMandatory = holiday.holidayStatus === 1;
      console.log(`📊 Holiday "${holiday.holidayName}" (ID: ${holiday.id}) - Status: ${holiday.holidayStatus} -> ${isMandatory ? 'Mandatory' : 'Optional'}`);
      
      // Map API response fields to our expected structure
      const mappedHoliday: Holiday = {
        id: holiday.id,
        name: holiday.holidayName || holiday.name || 'Unknown Holiday',
        date: holiday.selectedDate || holiday.date || '',
        type: isMandatory ? 'Mandatory' : 'Optional',
        status: isMandatory ? 'mandatory' : 'unclaimed', // Set appropriate status
        action: '-',
        // Keep original API fields for reference
        holidayName: holiday.holidayName,
        selectedDate: holiday.selectedDate,
        holidayType: holiday.holidayType,
        holidayStatus: holiday.holidayStatus
      };
      
      // Categorize based on holidayStatus
      if (isMandatory) {
        mandatoryHolidays.push(mappedHoliday);
      } else {
        optionalHolidays.push(mappedHoliday);
      }
    });
    
    console.log(`📊 Final Holiday Classification: ${mandatoryHolidays.length} Mandatory, ${optionalHolidays.length} Optional`);
    
    // Step 4: Create processed response
    const processedResponse: ProcessedWorkPatternResponse = {
      success: true,
      data: {
        metadata: {
          id: workPattern.id,
          name: workPattern.patternName,
          start_date: workPattern.startDate,
          end_date: workPattern.endDate,
          total_holidays: validHolidayDetails.length,
          mandatory_holidays_count: mandatoryHolidays.length,
          optional_holidays_count: optionalHolidays.length
        },
        mandatory_holidays: mandatoryHolidays,
        optional_holidays: optionalHolidays
      },
      message: 'Work pattern data processed successfully'
    };
    
    // Cache the processed response
    workPatternCache.set(cacheKey, {
      data: processedResponse,
      timestamp: Date.now()
    });
    
    return processedResponse;
  } catch (error) {
    console.error('❌ Failed to fetch work pattern data:', error);
    throw error;
  }
}

// Clear cache for a specific employee (useful when data might have changed)
export function clearWorkPatternCache(employeeNumber: string): void {
  const cacheKey = `work-pattern-${employeeNumber}`;
  workPatternCache.delete(cacheKey);
  console.log('🗑️ Cleared work pattern cache for employee:', employeeNumber);
}

// Clear all work pattern cache
export function clearAllWorkPatternCache(): void {
  workPatternCache.clear();
  holidayDetailsCache.clear();
  console.log('🗑️ Cleared all work pattern and holiday caches');
}

// Get cached data without making API call (useful for immediate UI updates)
export function getCachedWorkPatternData(employeeNumber: string): ProcessedWorkPatternResponse | null {
  const cacheKey = `work-pattern-${employeeNumber}`;
  const cached = workPatternCache.get(cacheKey);
  
  if (cached && (Date.now() - cached.timestamp) < CACHE_DURATION) {
    return cached.data;
  }
  
  return null;
}

// Function to decode JWT token and check expiration
function decodeJWT(token: string): any {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) {
      throw new Error('Invalid JWT format');
    }
    
    const payload = parts[1];
    const decoded = JSON.parse(atob(payload));
    return decoded;
  } catch (error) {
    console.error('❌ Failed to decode JWT:', error);
    return null;
  }
}

// Debug function to test API calls manually
export async function debugWorkPatternAPI(employeeNumber: string): Promise<void> {
  console.log('🧪 DEBUG: Testing Work Pattern API');
  console.log('🧪 Employee Number:', employeeNumber);
  
  // Check localStorage
  const orgAuth = localStorage.getItem('orgAuth');
  console.log('🧪 orgAuth exists:', !!orgAuth);
  
  if (orgAuth) {
    const authData = JSON.parse(orgAuth);
    console.log('🧪 Token exists:', !!authData.token);
    console.log('🧪 Token preview:', authData.token ? `${authData.token.substring(0, 20)}...` : 'NO TOKEN');
    
    if (authData.token) {
      const decoded = decodeJWT(authData.token);
      if (decoded) {
        console.log('🧪 JWT Payload:', decoded);
        console.log('🧪 JWT Expires:', new Date(decoded.exp * 1000));
        console.log('🧪 JWT Expired:', Date.now() > decoded.exp * 1000);
        console.log('🧪 JWT Org ID:', decoded.org_id);
        console.log('🧪 JWT User ID:', decoded.user_id);
        console.log('🧪 JWT Role ID:', decoded.role_id);
      }
    }
  }
  
  try {
    const result = await fetchWorkPatternData(employeeNumber);
    console.log('🧪 SUCCESS:', result);
  } catch (error) {
    console.error('🧪 ERROR:', error);
  }
}

// Function to test API with different approaches
export async function testWorkPatternAPI(employeeNumber: string): Promise<void> {
  console.log('🧪 TESTING: Different API approaches');
  
  const orgAuth = localStorage.getItem('orgAuth');
  if (!orgAuth) {
    console.error('❌ No auth data found');
    return;
  }
  
  const authData = JSON.parse(orgAuth);
  const token = authData.token;
  
  if (!token) {
    console.error('❌ No token found');
    return;
  }
  
  // Test 1: Try with user_id (from JWT token)
  console.log('🧪 TEST 1: Using user_id from JWT');
  try {
    const parts = token.split('.');
    const payload = JSON.parse(atob(parts[1]));
    const userId = payload.user_id;
    console.log('🧪 JWT user_id:', userId);
    
    const response1 = await fetch(`https://qa-api.resolveindia.com/organization/get-work-patterns?user_id=${userId}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/json',
        'Content-Type': 'application/json'
      }
    });
    console.log('🧪 TEST 1 Status:', response1.status, response1.statusText);
    if (!response1.ok) {
      const errorText = await response1.text();
      console.log('🧪 TEST 1 Error:', errorText);
    } else {
      const data = await response1.json();
      console.log('🧪 TEST 1 Success:', data);
    }
  } catch (error) {
    console.error('🧪 TEST 1 Exception:', error);
  }
  
  // Test 1b: Try with employee_number
  console.log('🧪 TEST 1b: Using employee_number');
  try {
    const response1b = await fetch(`https://qa-api.resolveindia.com/organization/get-work-patterns?employee_number=${employeeNumber}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/json',
        'Content-Type': 'application/json'
      }
    });
    console.log('🧪 TEST 1b Status:', response1b.status, response1b.statusText);
    if (!response1b.ok) {
      const errorText = await response1b.text();
      console.log('🧪 TEST 1b Error:', errorText);
    } else {
      const data = await response1b.json();
      console.log('🧪 TEST 1b Success:', data);
    }
  } catch (error) {
    console.error('🧪 TEST 1b Exception:', error);
  }
  
  // Test 2: Try with POST method using user_id
  console.log('🧪 TEST 2: POST method with user_id');
  try {
    const parts = token.split('.');
    const payload = JSON.parse(atob(parts[1]));
    const userId = payload.user_id;
    
    const response2 = await fetch('https://qa-api.resolveindia.com/organization/get-work-patterns', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ user_id: userId })
    });
    console.log('🧪 TEST 2 Status:', response2.status, response2.statusText);
    if (!response2.ok) {
      const errorText = await response2.text();
      console.log('🧪 TEST 2 Error:', errorText);
    } else {
      const data = await response2.json();
      console.log('🧪 TEST 2 Success:', data);
    }
  } catch (error) {
    console.error('🧪 TEST 2 Exception:', error);
  }
  
  // Test 3: Try without employee_number parameter
  console.log('🧪 TEST 3: Without employee_number');
  try {
    const response3 = await fetch('https://qa-api.resolveindia.com/organization/get-work-patterns', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    console.log('🧪 TEST 3 Status:', response3.status, response3.statusText);
    if (!response3.ok) {
      const errorText = await response3.text();
      console.log('🧪 TEST 3 Error:', errorText);
    }
  } catch (error) {
    console.error('🧪 TEST 3 Exception:', error);
  }
}

// Simple test function to check if API is working
export async function quickTestWorkPatternAPI(): Promise<void> {
  console.log('🧪 QUICK TEST: Work Pattern API');
  
  const orgAuth = localStorage.getItem('orgAuth');
  if (!orgAuth) {
    console.error('❌ No orgAuth found in localStorage');
    return;
  }
  
  const authData = JSON.parse(orgAuth);
  const token = authData.token;
  
  if (!token) {
    console.error('❌ No token found in orgAuth');
    return;
  }
  
  try {
    const parts = token.split('.');
    const payload = JSON.parse(atob(parts[1]));
    const userId = payload.user_id;
    
    console.log('🔍 User ID from token:', userId);
    
    const response = await fetch(`https://qa-api.resolveindia.com/organization/get-work-patterns?user_id=${userId}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    
    console.log('📊 Response Status:', response.status);
    
    if (response.ok) {
      const data = await response.json();
      console.log('✅ API Response:', data);
      
      if (data.data && data.data.length > 0) {
        console.log('📋 First Work Pattern:', data.data[0]);
        if (data.data[0].employees) {
          console.log('👥 Employees in first pattern:', data.data[0].employees);
        }
        if (data.data[0].holidays) {
          console.log('🎉 Holidays in first pattern:', data.data[0].holidays);
        }
      } else {
        console.log('⚠️ No work patterns found in response');
      }
    } else {
      const errorText = await response.text();
      console.error('❌ API Error:', response.status, errorText);
    }
  } catch (error) {
    console.error('❌ Exception:', error);
  }
}

// Make debug functions available globally for testing
if (typeof window !== 'undefined') {
  (window as any).debugWorkPatternAPI = debugWorkPatternAPI;
  (window as any).testWorkPatternAPI = testWorkPatternAPI;
  (window as any).quickTestWorkPatternAPI = quickTestWorkPatternAPI;
}
