// Re-export types from server shared schema
// This allows the client to use types without importing the full schema

export type { 
  MenuKey,
  AttendanceRegister,
  RegularizationRequest,
  WorkingMethodRequest
} from '../../server/shared/schema';
