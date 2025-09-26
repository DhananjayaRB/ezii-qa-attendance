// Mock implementation for testing the Work-Pattern API integration
import { ProcessedWorkPatternResponse } from '../workPatternApi';

export const mockProcessedWorkPatternResponse: ProcessedWorkPatternResponse = {
  success: true,
  data: {
    metadata: {
      id: 1,
      name: "Standard Work Pattern 2025",
      start_date: "2025-01-01",
      end_date: "2025-12-31",
      total_holidays: 8,
      mandatory_holidays_count: 4,
      optional_holidays_count: 4
    },
    mandatory_holidays: [
      {
        id: 1,
        name: "New Year's Day",
        date: "2025-01-01",
        type: "Mandatory",
        status: "mandatory",
        action: "-"
      },
      {
        id: 2,
        name: "Republic Day",
        date: "2025-01-26",
        type: "Mandatory",
        status: "mandatory",
        action: "-"
      },
      {
        id: 3,
        name: "Independence Day",
        date: "2025-08-15",
        type: "Mandatory",
        status: "mandatory",
        action: "-"
      },
      {
        id: 4,
        name: "Gandhi Jayanti",
        date: "2025-10-02",
        type: "Mandatory",
        status: "mandatory",
        action: "-"
      }
    ],
    optional_holidays: [
      {
        id: 5,
        name: "Pongal",
        date: "2025-01-14",
        type: "Optional",
        status: "claimed",
        action: "Already Claimed"
      },
      {
        id: 6,
        name: "Holi",
        date: "2025-03-24",
        type: "Optional",
        status: "approved",
        action: "Un-Claim"
      },
      {
        id: 7,
        name: "Ugadi",
        date: "2025-03-15",
        type: "Optional",
        status: "inprogress",
        action: "Un-Claim"
      },
      {
        id: 8,
        name: "Raksha Bandhan",
        date: "2025-08-19",
        type: "Optional",
        status: "unclaimed",
        action: "Claim"
      }
    ]
  },
  message: "Work pattern data processed successfully"
};

// Mock fetch function for testing
export const mockFetchWorkPatternData = async (employeeNumber: string): Promise<ProcessedWorkPatternResponse> => {
  console.log('🧪 Mock API: Fetching work pattern data for employee:', employeeNumber);
  
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  return mockProcessedWorkPatternResponse;
};
