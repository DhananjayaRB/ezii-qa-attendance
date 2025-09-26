// Centralized employee API utility
export interface Employee {
  employee_number: string;
  user_name: string;
  user_id: string;
  first_name: string;
  middle_name?: string;
  last_name: string;
  email: string;
  communication_email?: string;
  Mobile_number_1?: string;
  Mobile_number_2?: string;
  date_of_joining: string;
  last_working_day?: string;
  gender_name: string;
  date_of_birth?: string;
  user_role_name: string;
  worker_type: string;
  user_profile?: string;
  is_differently_abled?: string;
  leave_id?: string;
  designation_name?: string;
  reporting_manager_id?: string;
  type_id_0?: string;
  type_id_1?: string;
}

export interface EmployeeResponse {
  result: string;
  statuscode: number;
  message: string;
  data: {
    column: any[];
    data: Employee[];
  };
}

export async function fetchEmployeeData(): Promise<EmployeeResponse> {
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
  
  // Call the external API directly
  const response = await fetch('https://qa-api.resolveindia.com/reports/worker-master-leave', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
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
    throw new Error(`Failed to fetch employee data: ${response.status} ${response.statusText}`);
  }
  
  return response.json();
}

export const employeeApi = {
  // Fetch worker master data with empty userBlocks array
  fetchWorkerMaster: async (): Promise<any> => {
    const auth = JSON.parse(localStorage.getItem('auth') || '{}');
    const orgAuth = auth.orgAuth;
    
    console.log('📡 Making worker-master API request');
    
    const response = await fetch('https://uat-api.resolveindia.com/organization/customer/worker-master', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${orgAuth}`,
      },
      body: JSON.stringify({
        userBlocks: []
      })
    });

    if (!response.ok) {
      throw new Error(`API request failed: ${response.status}`);
    }

    const data = await response.json();
    console.log('📊 Worker master response received');
    return data;
  },

  // Fetch worker type list - normalized to return string[]
  fetchWorkerTypes: async (): Promise<string[]> => {
    console.log('🚀 STARTING worker-type-list API call');
    
    // Get current token from localStorage - same pattern as worker-master-leave
    const orgAuth = localStorage.getItem('orgAuth');
    if (!orgAuth) {
      console.error('❌ No orgAuth found in localStorage');
      throw new Error('No authentication token found');
    }
    
    const authData = JSON.parse(orgAuth);
    const token = authData.token;
    
    if (!token) {
      console.error('❌ No token found in orgAuth data:', authData);
      throw new Error('Authentication token is missing');
    }
    
    console.log('📡 Making worker-type-list API request with token:', token.substring(0, 20) + '...');
    
    try {
      const response = await fetch('https://qa-api.resolveindia.com/organization/customer/worker-type-list', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        }
      });

      console.log('📡 Worker type API response status:', response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('❌ Worker type API error response:', errorText);
        throw new Error(`Worker type API request failed: ${response.status} - ${errorText}`);
      }

      const data = await response.json();
      console.log('📊 Worker type response received - Full data:', JSON.stringify(data, null, 2));
      
      // Normalize the response to return string[]
      const workerTypes = data?.worker_type_list?.map((item: any) => item.customer_worker_type).filter(Boolean) || [];
      console.log('✅ Normalized worker types:', workerTypes);
      return workerTypes;
    } catch (error) {
      console.error('❌ Worker type API call failed:', error);
      throw error;
    }
  }
};