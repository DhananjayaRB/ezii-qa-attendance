/**
 * Utility functions for consistent date formatting throughout the application
 * All dates should be displayed in DD-MMM-YYYY format (e.g., 01-Jan-2025)
 */

const MONTH_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
];

/**
 * Formats a date to DD-MMM-YYYY format
 * @param date - Date string or Date object
 * @returns Formatted date string (e.g., "01-Jan-2025")
 */
export function formatDate(date: string | Date): string {
  if (!date) return '';
  
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  
  if (isNaN(dateObj.getTime())) {
    console.warn('Invalid date provided to formatDate:', date);
    return '';
  }
  
  const day = String(dateObj.getDate()).padStart(2, '0');
  const month = MONTH_NAMES[dateObj.getMonth()];
  const year = dateObj.getFullYear();
  
  return `${day}-${month}-${year}`;
}

/**
 * Formats a date to DD-MMM-YYYY with day name (e.g., "Mon, 01-Jan-2025")
 * @param date - Date string or Date object
 * @returns Formatted date string with day name
 */
export function formatDateWithDay(date: string | Date): string {
  if (!date) return '';
  
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  
  if (isNaN(dateObj.getTime())) {
    console.warn('Invalid date provided to formatDateWithDay:', date);
    return '';
  }
  
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const dayName = dayNames[dateObj.getDay()];
  
  return `${dayName}, ${formatDate(dateObj)}`;
}

/**
 * Parses a DD-MMM-YYYY formatted date string to Date object
 * @param dateStr - Date string in DD-MMM-YYYY format
 * @returns Date object or null if invalid
 */
export function parseFormattedDate(dateStr: string): Date | null {
  if (!dateStr) return null;
  
  const parts = dateStr.split('-');
  if (parts.length !== 3) return null;
  
  const [day, monthName, year] = parts;
  const monthIndex = MONTH_NAMES.indexOf(monthName);
  
  if (monthIndex === -1) return null;
  
  const date = new Date(parseInt(year), monthIndex, parseInt(day));
  
  if (isNaN(date.getTime())) return null;
  
  return date;
}

/**
 * Converts various date formats to DD-MMM-YYYY format
 * @param dateStr - Date string in any common format
 * @returns Formatted date string in DD-MMM-YYYY format
 */
export function standardizeDateFormat(dateStr: string): string {
  if (!dateStr) return '';
  
  // If already in DD-MMM-YYYY format, return as is
  if (/^\d{2}-[A-Za-z]{3}-\d{4}$/.test(dateStr)) {
    return dateStr;
  }
  
  // Try to parse and reformat
  const date = new Date(dateStr);
  return formatDate(date);
}

/**
 * Formats a time to HH:MM AM/PM format
 * @param time - Time string or Date object
 * @returns Formatted time string (e.g., "09:30 AM")
 */
export function formatTime(time: string | Date): string {
  if (!time) return '';
  
  const dateObj = typeof time === 'string' ? new Date(time) : time;
  
  if (isNaN(dateObj.getTime())) {
    console.warn('Invalid time provided to formatTime:', time);
    return '';
  }
  
  return dateObj.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });
}