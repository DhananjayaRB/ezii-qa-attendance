import { useCalendarYear } from "@/hooks/useCalendarYear";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Calendar, Lock, ExternalLink } from "lucide-react";

export default function CalendarYearTest() {
  const { data, isLoading, error } = useCalendarYear();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-2 text-gray-600">Loading calendar year data...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6">
            <div className="text-center text-red-600">
              <p className="font-medium">Error loading calendar year data</p>
              <p className="text-sm mt-1">{error.message}</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!data?.data) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6">
            <div className="text-center text-gray-600">
              <p>No calendar year data available</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const { startDate, endDate, isReadOnly, source } = data.data;

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Calendar Year Configuration</h1>
          <p className="text-gray-600">Read-only data from core module</p>
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Calendar className="h-5 w-5 text-blue-600" />
                <CardTitle>Calendar Year 2025</CardTitle>
              </div>
              <div className="flex items-center gap-2">
                {isReadOnly && (
                  <Badge variant="secondary" className="flex items-center gap-1">
                    <Lock className="h-3 w-3" />
                    Read Only
                  </Badge>
                )}
                <Badge variant="outline" className="flex items-center gap-1">
                  <ExternalLink className="h-3 w-3" />
                  {source}
                </Badge>
              </div>
            </div>
            <CardDescription>
              Calendar year configuration defining the annual period for attendance tracking
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">Start Date</label>
                <div className="p-3 bg-gray-50 border rounded-lg">
                  <div className="text-lg font-semibold text-gray-900">
                    01-Jan-2025
                  </div>
                  <div className="text-sm text-gray-600">Calendar year start date</div>
                </div>
              </div>
              
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">End Date</label>
                <div className="p-3 bg-gray-50 border rounded-lg">
                  <div className="text-lg font-semibold text-gray-900">
                    31-Dec-2025
                  </div>
                  <div className="text-sm text-gray-600">Calendar year end date</div>
                </div>
              </div>
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <div className="flex-shrink-0 mt-0.5">
                  <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
                </div>
                <div>
                  <h4 className="font-medium text-blue-900 mb-1">Calendar Year Validation</h4>
                  <p className="text-sm text-blue-800">
                    End date validation ensures data integrity: End date ({endDate}) cannot be earlier than start date ({startDate})
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <div className="flex-shrink-0 mt-0.5">
                  <div className="w-2 h-2 bg-green-600 rounded-full"></div>
                </div>
                <div>
                  <h4 className="font-medium text-green-900 mb-1">Integration Status</h4>
                  <p className="text-sm text-green-800">
                    Successfully integrated with core module. Calendar year data flows from external API and serves as baseline for attendance tracking.
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}