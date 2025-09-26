// Time calculation utilities for attendance workflow

export function calculateDuration(startTime: string | Date, endTime: string | Date): string {
  const start = new Date(startTime);
  const end = new Date(endTime);
  
  const diffMs = end.getTime() - start.getTime();
  const diffMins = Math.round(diffMs / (1000 * 60));
  
  const hours = Math.floor(diffMins / 60);
  const minutes = diffMins % 60;
  
  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  } else {
    return `${minutes}m`;
  }
}

export function calculateTotalHours(
  clockIn: string | Date, 
  clockOut: string | Date, 
  breakPeriods: Array<{startTime: string | Date, endTime: string | Date}>
): string {
  const start = new Date(clockIn);
  const end = new Date(clockOut);
  
  // Calculate total time worked in minutes
  const totalWorkMins = Math.round((end.getTime() - start.getTime()) / (1000 * 60));
  
  // Calculate total break time in minutes
  let totalBreakMins = 0;
  for (const breakPeriod of breakPeriods) {
    const breakStart = new Date(breakPeriod.startTime);
    const breakEnd = new Date(breakPeriod.endTime);
    totalBreakMins += Math.round((breakEnd.getTime() - breakStart.getTime()) / (1000 * 60));
  }
  
  // Net working time
  const netWorkMins = totalWorkMins - totalBreakMins;
  const hours = Math.floor(netWorkMins / 60);
  const minutes = netWorkMins % 60;
  
  return `${hours}h ${minutes}m`;
}

export function formatTime(date: string | Date): string {
  const d = new Date(date);
  return d.toLocaleTimeString('en-US', { 
    hour: '2-digit', 
    minute: '2-digit',
    hour12: true 
  });
}

export function formatTimeWithSeconds(date: string | Date): string {
  const d = new Date(date);
  return d.toLocaleTimeString('en-US', { 
    hour: '2-digit', 
    minute: '2-digit',
    second: '2-digit',
    hour12: true 
  });
}

export function getCurrentBreakDuration(breakStartTime: string | Date): string {
  const now = new Date();
  const start = new Date(breakStartTime);
  
  const diffMs = now.getTime() - start.getTime();
  const diffMins = Math.round(diffMs / (1000 * 60));
  
  const hours = Math.floor(diffMins / 60);
  const minutes = diffMins % 60;
  
  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  } else {
    return `${minutes}m`;
  }
}