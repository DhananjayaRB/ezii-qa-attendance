import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Calendar, ChevronLeft, ChevronRight, ArrowRight } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useState, useEffect } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "@/hooks/useAuth";
import { useCalendarYear } from "@/hooks/useCalendarYear";

interface PeriodShiftModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function PeriodShiftModal({ isOpen, onClose }: PeriodShiftModalProps) {
  const [startMonth, setStartMonth] = useState(0); // January
  const [startYear, setStartYear] = useState(2024);
  const [startDay, setStartDay] = useState(6); // Set to match the displayed date (January 6)
  const [endMonth, setEndMonth] = useState(11); // December
  const [endYear, setEndYear] = useState(2024);
  const [endDay, setEndDay] = useState(31);
  const [shiftType, setShiftType] = useState("multiple");
  const [shiftCount, setShiftCount] = useState(3);
  const [shiftNames, setShiftNames] = useState(["", "", ""]);
  
  // Store last saved values for reset functionality
  const [lastSavedConfig, setLastSavedConfig] = useState<any>(null);
  
  const { toast } = useToast();
  const { orgAuth } = useAuth();
  
  // Get calendar year from API
  const { data: calendarYearData } = useCalendarYear();
  const currentCalendarYear = calendarYearData?.data ? new Date(calendarYearData.data.startDate).getFullYear() : 2025;

  // Load existing configuration from backend API
  const { data: existingConfig } = useQuery({
    queryKey: ["/api/config/period_shift"],
    enabled: isOpen
  });

  // Load saved data when modal opens
  useEffect(() => {
    if (existingConfig) {
      const config = existingConfig;
      setLastSavedConfig(config); // Store for reset functionality
      
      if (config.startDate) {
        const startDate = new Date(config.startDate);
        setStartMonth(startDate.getMonth());
        setStartYear(startDate.getFullYear());
        setStartDay(startDate.getDate());
      }
      
      if (config.endDate) {
        const endDate = new Date(config.endDate);
        setEndMonth(endDate.getMonth());
        setEndYear(endDate.getFullYear());
        setEndDay(endDate.getDate());
      }
      
      if (config.shiftType) {
        setShiftType(config.shiftType);
      }
      
      if (config.shiftCount) {
        setShiftCount(config.shiftCount);
        // Initialize shift names array with the correct length
        const names = Array(config.shiftCount).fill("");
        if (config.shiftNames) {
          config.shiftNames.forEach((name: string, index: number) => {
            if (index < names.length) {
              names[index] = name;
            }
          });
        }
        setShiftNames(names);
      }
    } else {
      // If no saved config, set default values
      setLastSavedConfig(null);
      setShiftType("multiple");
      setShiftCount(3);
      setShiftNames(["", "", ""]);
    }
  }, [existingConfig, isOpen]);

  const saveConfigMutation = useMutation({
    mutationFn: async (data: any) => {
      // Ensure we have authentication
      if (!orgAuth?.token) {
        throw new Error('No authentication token available');
      }
      
      const configData = {
        periodType: 'calendar_year',
        startDate: `01-Jan-${currentCalendarYear}`,
        endDate: `31-Dec-${currentCalendarYear}`,
        shiftType: data.shiftType,
        mode: data.shiftType, // Include both for compatibility
        shiftCount: data.shiftCount,
        shiftNames: data.shiftNames.filter((name: string) => name.trim() !== ''),
        savedAt: new Date().toISOString(),
        organizationId: orgAuth.orgId
      };
      
      // Save to backend API using shared apiRequest
      const response = await apiRequest("POST", "/api/config/period_shift", configData);
      return await response.json();
    },
    onSuccess: (savedData) => {
      // Update last saved config for reset functionality
      setLastSavedConfig(savedData);
      
      // Clear any stale localStorage config
      localStorage.removeItem('periodShiftConfig');
      
      // Invalidate queries to refresh data
      queryClient.invalidateQueries({ queryKey: ["/api/config/period_shift"] });
      queryClient.invalidateQueries({ queryKey: ["/api/config/calendar-year"] });
      
      toast({
        title: "Configuration Saved",
        description: "Period & Shift settings have been saved successfully.",
      });
      onClose();
    },
    onError: (error: any) => {
      console.error("Save error:", error);
      toast({
        title: "Save Failed",
        description: error.message || "Failed to save configuration",
        variant: "destructive",
      });
    },
  });

  // Next calendar year mutation
  const nextYearMutation = useMutation({
    mutationFn: async () => {
      const newYear = currentCalendarYear + 1;
      
      // Make API call to advance calendar year in backend
      const response = await apiRequest('POST', '/api/config/calendar-year/advance', {
        fromYear: currentCalendarYear,
        toYear: newYear,
        timestamp: new Date().toISOString(),
        archivedConfig: existingConfig
      });
      
      if (!response.ok) {
        throw new Error('Failed to advance calendar year');
      }
      
      // Clear current period shift config
      localStorage.removeItem('periodShiftConfig');
      
      const result = await response.json();
      return { success: true, newYear, ...result };
    },
    onSuccess: (data) => {
      // Reset form to defaults for new year
      setShiftType("multiple");
      setShiftCount(3);
      setShiftNames(["", "", ""]);
      setLastSavedConfig(null);
      
      // Invalidate queries to refresh data
      queryClient.invalidateQueries({ queryKey: ["/api/config/period_shift"] });
      queryClient.invalidateQueries({ queryKey: ["/api/config/calendar-year"] });
      
      toast({
        title: "Calendar Year Advanced",
        description: `Successfully advanced to ${data.newYear}. Previous year data has been archived.`,
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to advance calendar year. Please try again.",
        variant: "destructive",
      });
      console.error("Next year error:", error);
    }
  });

  const months = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  const daysInMonth = (month: number, year: number) => new Date(year, month + 1, 0).getDate();
  const firstDayOfMonth = (month: number, year: number) => new Date(year, month, 1).getDay();

  const renderCalendar = (month: number, year: number, isEndDate = false) => {
    const days = daysInMonth(month, year);
    const startDay = firstDayOfMonth(month, year);
    const today = new Date();
    const isCurrentMonth = month === today.getMonth() && year === today.getFullYear();

    const calendar = [];
    
    // Header
    calendar.push(
      <div key="header" className="flex items-center justify-between mb-4">
        <button 
          onClick={() => {
            if (isEndDate) {
              if (endMonth === 0) {
                setEndMonth(11);
                setEndYear(endYear - 1);
              } else {
                setEndMonth(endMonth - 1);
              }
            } else {
              if (startMonth === 0) {
                setStartMonth(11);
                setStartYear(startYear - 1);
              } else {
                setStartMonth(startMonth - 1);
              }
            }
          }}
          className="p-1 hover:bg-gray-100 rounded"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <h3 className="font-medium text-sm">{months[month]} {year}</h3>
        <button 
          onClick={() => {
            if (isEndDate) {
              if (endMonth === 11) {
                setEndMonth(0);
                setEndYear(endYear + 1);
              } else {
                setEndMonth(endMonth + 1);
              }
            } else {
              if (startMonth === 11) {
                setStartMonth(0);
                setStartYear(startYear + 1);
              } else {
                setStartMonth(startMonth + 1);
              }
            }
          }}
          className="p-1 hover:bg-gray-100 rounded"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    );

    // Days of week
    const dayNames = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];
    calendar.push(
      <div key="daynames" className="grid grid-cols-7 gap-1 mb-2">
        {dayNames.map(day => (
          <div key={day} className="text-xs text-gray-500 text-center p-1 font-medium">{day}</div>
        ))}
      </div>
    );

    // Calendar days
    const calendarDays = [];
    
    // Adjust start day for Monday start (0 = Sunday, 1 = Monday, etc.)
    const adjustedStartDay = startDay === 0 ? 6 : startDay - 1;
    
    // Empty cells for days before month starts
    for (let i = 0; i < adjustedStartDay; i++) {
      calendarDays.push(<div key={`empty-${i}`} className="p-2"></div>);
    }

    // Days of the month
    for (let day = 1; day <= days; day++) {
      const isToday = isCurrentMonth && day === today.getDate();
      
      // Only highlight as selected if we're viewing the same month/year as the selected date
      const isSelected = isEndDate 
        ? (day === endDay && month === endMonth && year === endYear) 
        : (day === startDay && month === startMonth && year === startYear);
      

      

      
      calendarDays.push(
        <button
          key={day}
          onClick={() => {
            if (isEndDate) {
              setEndDay(day);
              setEndMonth(month);
              setEndYear(year);
            } else {
              setStartDay(day);
              setStartMonth(month);
              setStartYear(year);
            }
          }}
          className={
            isSelected 
              ? 'p-2 text-xs rounded w-8 h-8 flex items-center justify-center cursor-pointer bg-blue-100 text-blue-600 font-medium'
              : isToday 
                ? 'p-2 text-xs rounded w-8 h-8 flex items-center justify-center cursor-pointer bg-blue-500 text-white font-medium'
                : 'p-2 text-xs rounded w-8 h-8 flex items-center justify-center cursor-pointer text-gray-700 hover:bg-gray-50 transition-colors'
          }
        >
          {day}
        </button>
      );
    }

    calendar.push(
      <div key="calendar" className="grid grid-cols-7 gap-1">
        {calendarDays}
      </div>
    );

    return calendar;
  };

  const updateShiftNames = (index: number, value: string) => {
    const newNames = [...shiftNames];
    newNames[index] = value;
    setShiftNames(newNames);
  };

  // Validation functions
  const validateShiftName = (name: string) => {
    // Only allow letters, numbers, hyphens, underscores, and spaces
    const validPattern = /^[a-zA-Z0-9_\s-]+$/;
    return name === "" || validPattern.test(name);
  };

  const getShiftNameValidationErrors = () => {
    const errors: string[] = [];
    const usedNames = new Set<string>();
    
    // Only validate names that are not empty for multiple shifts
    const relevantNames = shiftType === "multiple" 
      ? shiftNames.slice(0, shiftCount).filter(name => name.trim() !== "")
      : [];
    
    relevantNames.forEach((name, index) => {
      const trimmedName = name.trim();
      
      // Check for invalid characters
      if (!validateShiftName(trimmedName)) {
        errors.push(`Shift ${index + 1}: Only letters, numbers, spaces, hyphens (-), and underscores (_) are allowed`);
      }
      
      // Check for duplicates
      if (usedNames.has(trimmedName.toLowerCase())) {
        errors.push(`Shift ${index + 1}: Duplicate shift name "${trimmedName}"`);
      } else {
        usedNames.add(trimmedName.toLowerCase());
      }
    });
    
    return errors;
  };

  const canSave = () => {
    if (shiftType === "multiple") {
      const errors = getShiftNameValidationErrors();
      const hasEmptyNames = shiftNames.slice(0, shiftCount).some(name => name.trim() === "");
      return errors.length === 0 && !hasEmptyNames;
    }
    return true;
  };

  const handleClear = () => {
    if (lastSavedConfig) {
      // Reset to last saved values
      const config = lastSavedConfig;
      
      if (config.startDate) {
        const startDate = new Date(config.startDate);
        setStartMonth(startDate.getMonth());
        setStartYear(startDate.getFullYear());
        setStartDay(startDate.getDate());
      }
      
      if (config.endDate) {
        const endDate = new Date(config.endDate);
        setEndMonth(endDate.getMonth());
        setEndYear(endDate.getFullYear());
        setEndDay(endDate.getDate());
      }
      
      setShiftType(config.shiftType || "multiple");
      setShiftCount(config.shiftCount || 3);
      
      // Reset shift names to saved values
      const names = Array(config.shiftCount || 3).fill("");
      if (config.shiftNames) {
        config.shiftNames.forEach((name: string, index: number) => {
          if (index < names.length) {
            names[index] = name;
          }
        });
      }
      setShiftNames(names);
      
      toast({
        title: "Fields Reset",
        description: "Form has been reset to last saved values.",
      });
    } else {
      // If no saved config, reset to defaults
      setShiftType("multiple");
      setShiftCount(3);
      setShiftNames(["", "", ""]);
      
      toast({
        title: "Fields Cleared",
        description: "Form has been reset to default values.",
      });
    }
  };

  const handleSave = () => {
    // Validate before saving
    if (shiftType === "multiple") {
      const errors = getShiftNameValidationErrors();
      const hasEmptyNames = shiftNames.slice(0, shiftCount).some(name => name.trim() === "");
      
      if (errors.length > 0) {
        toast({
          title: "Validation Error",
          description: errors[0],
          variant: "destructive",
        });
        return;
      }
      
      if (hasEmptyNames) {
        toast({
          title: "Validation Error", 
          description: "All shift names are required for multiple shifts",
          variant: "destructive",
        });
        return;
      }
    }
    
    const configData = {
      periodType: "calendar_year",
      startDate: `01-Jan-${currentCalendarYear}`, // Use DD-MMM-YYYY format
      endDate: `31-Dec-${currentCalendarYear}`,
      shiftType,
      shiftCount: shiftType === "multiple" ? shiftCount : 1,
      shiftNames: shiftType === "multiple" ? shiftNames.slice(0, shiftCount).map(name => name.trim()).filter(name => name.length > 0) : [],
    };
    
    saveConfigMutation.mutate(configData);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[85vh] overflow-hidden">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <Calendar className="h-4 w-4" />
            Set Period & Shift
          </DialogTitle>
          <p className="text-sm text-gray-600">Configure periods and shifts for attendance tracking</p>
        </DialogHeader>

        <div className="space-y-4 max-h-[calc(85vh-120px)] overflow-y-auto">
          {/* Calendar Year Section - Compact */}
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-base font-semibold flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-blue-600" />
                  Attendance Period
                </h3>
                <div className="flex items-center gap-1">
                  <span className="text-xs bg-gray-100 px-2 py-1 rounded text-gray-600">Read Only</span>
                </div>
              </div>
              <div className="bg-blue-50 border border-blue-200 rounded p-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-blue-900">
                      Period: 01-Jan-{currentCalendarYear} to 31-Dec-{currentCalendarYear}
                    </p>
                    <p className="text-xs text-blue-700">
                      Calendar year managed by core module
                    </p>
                  </div>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex items-center gap-1 text-xs border-blue-300 text-blue-700 hover:bg-blue-100"
                      >
                        <ArrowRight className="h-3 w-3" />
                        Next Year
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Advance to Next Calendar Year</AlertDialogTitle>
                        <AlertDialogDescription>
                          This will advance the calendar year from {currentCalendarYear} to {currentCalendarYear + 1}.
                          <br /><br />
                          <strong>Warning:</strong> This is an irreversible action. All data from {currentCalendarYear} will be archived permanently and cannot be recovered. Any unsaved changes to the current year's configuration will be lost.
                          <br /><br />
                          Are you sure you want to continue?
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() => nextYearMutation.mutate()}
                          disabled={nextYearMutation.isPending}
                          className="bg-red-600 hover:bg-red-700"
                        >
                          {nextYearMutation.isPending ? "Processing..." : "Archive & Continue"}
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Set Shift Configuration Section */}
          <Card>
            <CardContent className="p-4">
              <h3 className="text-base font-semibold mb-3">Shift Configuration</h3>
              
              <div className="flex items-center gap-6 mb-4">
                <div className="flex items-center gap-2">
                  <input 
                    type="radio" 
                    id="single" 
                    name="shiftType" 
                    value="single"
                    checked={shiftType === "single"}
                    onChange={(e) => setShiftType(e.target.value)}
                    className="w-4 h-4" 
                  />
                  <label htmlFor="single" className="text-sm">Single Shift</label>
                </div>
                <div className="flex items-center gap-2">
                  <input 
                    type="radio" 
                    id="multiple" 
                    name="shiftType" 
                    value="multiple"
                    checked={shiftType === "multiple"}
                    onChange={(e) => setShiftType(e.target.value)}
                    className="w-4 h-4" 
                  />
                  <label htmlFor="multiple" className="text-sm">Multiple Shifts</label>
                </div>
              </div>

              {shiftType === "multiple" && (
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <span className="text-sm">Number of shifts:</span>
                    <div className="flex items-center gap-2">
                      <button 
                        onClick={() => setShiftCount(Math.max(2, shiftCount - 1))}
                        className="w-6 h-6 border rounded flex items-center justify-center text-sm hover:bg-gray-50"
                      >
                        -
                      </button>
                      <span className="w-8 text-center text-sm">{shiftCount}</span>
                      <button 
                        onClick={() => setShiftCount(Math.min(10, shiftCount + 1))}
                        className="w-6 h-6 border rounded flex items-center justify-center text-sm hover:bg-gray-50"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <div>
                    <h4 className="text-sm font-medium mb-2">Shift Names</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {Array.from({ length: shiftCount }, (_, i) => {
                        const currentName = shiftNames[i] || "";
                        const hasError = currentName.trim() !== "" && !validateShiftName(currentName.trim());
                        
                        return (
                          <div key={i} className="flex items-center space-x-2">
                            <span className="text-sm text-gray-600 w-8">{i + 1}:</span>
                            <div className="flex-1">
                              <Input
                                placeholder={`Shift ${i + 1}`}
                                value={currentName}
                                onChange={(e) => updateShiftNames(i, e.target.value)}
                                className={`text-sm ${hasError ? 'border-red-500 focus:border-red-500' : ''}`}
                              />
                              {hasError && (
                                <p className="text-xs text-red-500 mt-1">
                                  Only letters, numbers, spaces, hyphens, and underscores allowed
                                </p>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    
                    {/* Show validation errors */}
                    {shiftType === "multiple" && (() => {
                      const errors = getShiftNameValidationErrors();
                      const duplicateErrors = errors.filter(error => error.includes("Duplicate"));
                      
                      return duplicateErrors.length > 0 && (
                        <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded">
                          <div className="flex items-start gap-2">
                            <div className="text-red-600 text-sm">
                              <strong>Validation Errors:</strong>
                              <ul className="mt-1 list-disc list-inside">
                                {duplicateErrors.map((error, index) => (
                                  <li key={index}>{error}</li>
                                ))}
                              </ul>
                            </div>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Action Buttons */}
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={handleClear}>
              Clear
            </Button>
            <Button 
              onClick={handleSave}
              disabled={saveConfigMutation.isPending || !canSave()}
              className="bg-[#4F8EF7] hover:bg-[#4F8EF7]/90 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {saveConfigMutation.isPending ? "Saving..." : "Save"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}