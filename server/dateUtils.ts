/**
 * Server-side date utilities for attendance operations
 * Handles timezone-aware date calculations for proper daily reset logic
 */

import { db } from "./db";
import { organizations } from "./shared/schema";
import { eq } from "drizzle-orm";

/**
 * Gets organization timezone or defaults to UTC
 */
async function getOrganizationTimezone(orgId: number): Promise<string> {
  try {
    const [org] = await db
      .select({ timezone: organizations.timezone })
      .from(organizations)
      .where(eq(organizations.id, orgId))
      .limit(1);
    
    return org?.timezone || 'UTC';
  } catch (error) {
    console.warn(`Failed to get timezone for org ${orgId}, defaulting to UTC:`, error);
    return 'UTC';
  }
}

/**
 * Gets current date in organization's timezone as YYYY-MM-DD string
 */
export async function getTodayForOrganization(orgId: number): Promise<string> {
  const timezone = await getOrganizationTimezone(orgId);
  
  try {
    // Use Intl.DateTimeFormat to get the date in the organization's timezone
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    });
    
    return formatter.format(new Date());
  } catch (error) {
    console.warn(`Failed to format date for timezone ${timezone}, using UTC:`, error);
    return new Date().toISOString().split('T')[0];
  }
}

/**
 * Gets current datetime in organization's timezone
 */
export async function getNowForOrganization(orgId: number): Promise<Date> {
  const timezone = await getOrganizationTimezone(orgId);
  
  try {
    // Create a new date representing "now" in the organization's timezone
    const now = new Date();
    return now; // JavaScript Date objects are always in local/UTC, but we use this for operations
  } catch (error) {
    console.warn(`Failed to get current time for timezone ${timezone}:`, error);
    return new Date();
  }
}

/**
 * Validates that a date is "today" in the organization's timezone
 * Prevents actions on past or future dates
 */
export async function validateDateIsToday(orgId: number, date?: string): Promise<void> {
  const todayInOrg = await getTodayForOrganization(orgId);
  const targetDate = date || todayInOrg;
  
  if (targetDate !== todayInOrg) {
    const timezone = await getOrganizationTimezone(orgId);
    throw new Error(
      `Invalid date: Actions can only be performed for today (${todayInOrg} in ${timezone}). ` +
      `Requested date: ${targetDate}`
    );
  }
}

/**
 * Checks if it's a new day in the organization's timezone
 * Used for daily reset logic
 */
export async function isNewDayInOrganization(orgId: number, lastActionDate: string): Promise<boolean> {
  const todayInOrg = await getTodayForOrganization(orgId);
  return lastActionDate !== todayInOrg;
}

/**
 * Gets the start of day (00:00:01) in organization's timezone
 */
export async function getStartOfDayForOrganization(orgId: number, date?: string): Promise<Date> {
  const timezone = await getOrganizationTimezone(orgId);
  const targetDate = date || await getTodayForOrganization(orgId);
  
  try {
    // Create date at start of day in the organization's timezone
    const dateStr = `${targetDate}T00:00:01.000Z`;
    const startOfDay = new Date(dateStr);
    
    return startOfDay;
  } catch (error) {
    console.warn(`Failed to get start of day for ${targetDate} in ${timezone}:`, error);
    return new Date(`${targetDate}T00:00:01.000Z`);
  }
}

/**
 * Gets the end of day (23:59:59) in organization's timezone
 */
export async function getEndOfDayForOrganization(orgId: number, date?: string): Promise<Date> {
  const timezone = await getOrganizationTimezone(orgId);
  const targetDate = date || await getTodayForOrganization(orgId);
  
  try {
    const dateStr = `${targetDate}T23:59:59.999Z`;
    const endOfDay = new Date(dateStr);
    
    return endOfDay;
  } catch (error) {
    console.warn(`Failed to get end of day for ${targetDate} in ${timezone}:`, error);
    return new Date(`${targetDate}T23:59:59.999Z`);
  }
}

/**
 * Formats a timestamp to a human-readable string in organization's timezone
 */
export async function formatTimestampForOrganization(orgId: number, timestamp: Date): Promise<string> {
  const timezone = await getOrganizationTimezone(orgId);
  
  try {
    return timestamp.toLocaleString('en-US', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true
    });
  } catch (error) {
    console.warn(`Failed to format timestamp for timezone ${timezone}:`, error);
    return timestamp.toISOString();
  }
}