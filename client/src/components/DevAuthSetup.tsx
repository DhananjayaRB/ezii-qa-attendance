import { useEffect } from "react";

// Function to fetch employee_number from worker-master-leave API and store in localStorage
async function fetchAndStoreEmployeeNumber(orgAuth: any): Promise<void> {
  try {
    if (!orgAuth?.token || !orgAuth?.userId) {
      console.warn('Missing token or userId for employee number lookup');
      return;
    }

    console.log('🔍 [DEV] Fetching employee_number for userId:', orgAuth.userId);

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
    console.log('📊 [DEV] Worker-master-leave response received');

    // Find employee by matching userId with user_id field
    const employees = data?.data?.data || [];
    const matchingEmployee = employees.find((emp: any) => emp.user_id === orgAuth.userId);

    if (matchingEmployee?.employee_number) {
      console.log('✅ [DEV] Found employee_number:', matchingEmployee.employee_number, 'for userId:', orgAuth.userId);
      localStorage.setItem('employee_number', matchingEmployee.employee_number);
    } else {
      console.warn('❌ [DEV] No matching employee found for userId:', orgAuth.userId);
    }
  } catch (error) {
    console.error('❌ [DEV] Failed to fetch employee_number:', error);
  }
}

export function DevAuthSetup() {
  useEffect(() => {
    // Set up development authentication token
    if (process.env.NODE_ENV === 'development') {
      const devAuth = {
        orgId: "82",
        userId: "dev-user", 
        roleId: "admin",
        userTypeId: "1",
        roleName: "Administrator",
        token: "dev-token"
      };
      
      localStorage.setItem('orgAuth', JSON.stringify(devAuth));
      console.log('🔑 Development authentication token set up');
      
      // Fetch and store employee_number for development mode
      fetchAndStoreEmployeeNumber(devAuth).catch(error => {
        console.warn('[DEV] Failed to fetch employee number:', error);
      });
    }
  }, []);

  return null; // This component doesn't render anything
}