import { Pool } from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import * as schema from "./shared/schema";
import dotenv from 'dotenv';
dotenv.config();

console.log("🔍 DEBUG: Checking DATABASE_URL...");
if (!process.env.DATABASE_URL) {
  console.error("❌ DATABASE_URL is not set!");
  throw new Error(
    "DATABASE_URL must be set. Did you forget to provision a database?",
  );
}
console.log("✅ DATABASE_URL is set:", process.env.DATABASE_URL ? "Yes" : "No");

console.log("🔍 DEBUG: Creating PostgreSQL pool...");
// Use standard PostgreSQL Pool for direct database access
export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

// Handle pool events
pool.on('connect', () => {
  console.log('✅ PostgreSQL pool: New client connected');
});

pool.on('acquire', () => {
  console.log('🔗 PostgreSQL pool: Client checked out from pool');
});

pool.on('remove', () => {
  console.log('❌ PostgreSQL pool: Client removed from pool');
});

// Handle pool errors
pool.on('error', (err) => {
  console.error('❌ PostgreSQL pool error:', err);
});

console.log("🔍 DEBUG: Creating drizzle instance for compatibility...");
export const db = drizzle(pool, { schema });
console.log("✅ PostgreSQL database setup complete!");

// Test database connection with better error handling
export async function testDatabaseConnection(): Promise<boolean> {
  try {
    console.log("🔍 DEBUG: Testing PostgreSQL connection...");
    
    const result = await pool.query('SELECT 1 as test');
    console.log("✅ PostgreSQL connection test successful:", result.rows[0]);
    console.log("🎉 Successfully connected to PostgreSQL database!");
    return true;
  } catch (error: any) {
    console.error("❌ PostgreSQL connection test failed:", error.message || error);
    return false;
  }
}

// Centralized database wrapper with retry logic for transient errors
export async function withDbRetry<T>(
  operation: (pool: Pool) => Promise<T>,
  maxRetries: number = 5
): Promise<T> {
  const retryableErrors = [
    '57P01', // Connection terminated by administrator
    '57P02', // Connection does not exist
    '57P03', // Cannot connect now
    '53300', // Too many connections
    'ECONNRESET',
    'ETIMEDOUT',
    'Connection terminated unexpectedly',
    'Failed to fetch',
    'The operation was aborted',
    'socket hang up',
    'network timeout'
  ];
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await operation(pool);
    } catch (error: any) {
      const errorMessage = error.message || '';
      const errorCode = error.code || '';
      
      const isRetryable = retryableErrors.some(code => 
        errorMessage.includes(code) || errorCode === code
      );
      
      if (!isRetryable || attempt === maxRetries) {
        throw error;
      }
      
      // Exponential backoff with jitter
      const baseDelay = Math.pow(2, attempt - 1) * 1000; // 1s, 2s, 4s
      const jitter = Math.random() * 1000; // 0-1s random delay
      const delay = baseDelay + jitter;
      
      console.log(`PostgreSQL operation failed (attempt ${attempt}/${maxRetries}), retrying in ${Math.round(delay)}ms:`, errorMessage);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
  
  throw new Error('Max retries exceeded');
}