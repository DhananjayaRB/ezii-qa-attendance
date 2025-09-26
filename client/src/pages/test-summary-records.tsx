import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CalendarIcon, ClockIcon, UserIcon, TimerIcon } from "lucide-react";
import { format } from "date-fns";

interface SummaryRecord {
  id: number;
  organizationId: number;
  migrationId: number;
  userId: string;
  userName: string;
  date: string;
  clockInTime: string;
  clockOutTime: string;
  recordingMode: string;
  createdAt: string;
}

export default function TestSummaryRecords() {
  const { data: summaries, isLoading, error } = useQuery<SummaryRecord[]>({
    queryKey: ['/api/history-migration/test/summary'],
  });

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 sm:px-0 py-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded"></div>
          <div className="h-64 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto px-4 sm:px-0 py-6">
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-red-600">Error loading summary records: {error.message}</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 sm:px-0 py-6 space-y-4 sm:space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl sm:text-2xl font-semibold text-gray-900">
          📊 Test View: Summary Records
        </h1>
        <Badge variant="secondary" className="text-xs">
          {summaries?.length || 0} records
        </Badge>
      </div>

      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
        <p className="text-sm text-yellow-800">
          <strong>⚠️ Temporary Test Screen:</strong> This page shows all uploaded summary records for testing purposes. It will be removed after verification.
        </p>
      </div>

      {!summaries || summaries.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center py-8">
              <div className="w-16 h-16 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
                <TimerIcon className="w-8 h-8 text-gray-400" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">No Summary Records Found</h3>
              <p className="text-gray-500">
                No clock-in summary records have been uploaded yet. Upload data through the History Migration module to see records here.
              </p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {/* Desktop Table View */}
          <div className="hidden sm:block">
            <Card>
              <CardHeader>
                <CardTitle className="text-base sm:text-lg">Summary Records Data</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-gray-200">
                        <th className="text-left py-3 px-4 sm:px-6 text-xs sm:text-sm font-medium text-gray-500">User</th>
                        <th className="text-left py-3 px-4 sm:px-6 text-xs sm:text-sm font-medium text-gray-500">Date</th>
                        <th className="text-left py-3 px-4 sm:px-6 text-xs sm:text-sm font-medium text-gray-500">Clock In</th>
                        <th className="text-left py-3 px-4 sm:px-6 text-xs sm:text-sm font-medium text-gray-500">Clock Out</th>
                        <th className="text-left py-3 px-4 sm:px-6 text-xs sm:text-sm font-medium text-gray-500">Recording Mode</th>
                        <th className="text-left py-3 px-4 sm:px-6 text-xs sm:text-sm font-medium text-gray-500">Migration ID</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {summaries.map((summary) => (
                        <tr key={summary.id} className="hover:bg-gray-50">
                          <td className="py-3 px-4 sm:px-6">
                            <div>
                              <div className="font-medium text-gray-900">{summary.userName}</div>
                              <div className="text-gray-500 text-xs">ID: {summary.userId}</div>
                            </div>
                          </td>
                          <td className="py-3 px-4 sm:px-6 text-gray-900">
                            {format(new Date(summary.date), 'dd-MM-yyyy')}
                          </td>
                          <td className="py-3 px-4 sm:px-6 text-gray-900">
                            {new Date(summary.clockInTime).toLocaleTimeString('en-GB', { hour12: false, timeZone: 'UTC' })}
                          </td>
                          <td className="py-3 px-4 sm:px-6 text-gray-900">
                            {new Date(summary.clockOutTime).toLocaleTimeString('en-GB', { hour12: false, timeZone: 'UTC' })}
                          </td>
                          <td className="py-3 px-4 sm:px-6">
                            <Badge variant={summary.recordingMode ? "default" : "secondary"} className="text-xs">
                              {summary.recordingMode || 'N/A'}
                            </Badge>
                          </td>
                          <td className="py-3 px-4 sm:px-6 text-gray-600 text-xs">
                            #{summary.migrationId}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Mobile Card View */}
          <div className="sm:hidden space-y-3">
            {summaries.map((summary) => (
              <Card key={summary.id} className="p-4">
                <div className="space-y-3">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center space-x-2">
                      <UserIcon className="w-4 h-4 text-gray-400" />
                      <div>
                        <div className="font-medium text-gray-900 text-sm">{summary.userName}</div>
                        <div className="text-gray-500 text-xs">ID: {summary.userId}</div>
                      </div>
                    </div>
                    <Badge variant={summary.recordingMode ? "default" : "secondary"} className="text-xs">
                      {summary.recordingMode || 'N/A'}
                    </Badge>
                  </div>
                  
                  <div className="space-y-2">
                    <div className="flex items-center space-x-2 text-sm">
                      <CalendarIcon className="w-4 h-4 text-gray-400" />
                      <span className="text-gray-900">{format(new Date(summary.date), 'dd-MM-yyyy')}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div className="flex items-center space-x-2">
                        <ClockIcon className="w-4 h-4 text-green-500" />
                        <div>
                          <div className="text-xs text-gray-500">Clock In</div>
                          <div className="text-gray-900">{new Date(summary.clockInTime).toLocaleTimeString('en-GB', { hour12: false, timeZone: 'UTC' })}</div>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <ClockIcon className="w-4 h-4 text-red-500" />
                        <div>
                          <div className="text-xs text-gray-500">Clock Out</div>
                          <div className="text-gray-900">{new Date(summary.clockOutTime).toLocaleTimeString('en-GB', { hour12: false, timeZone: 'UTC' })}</div>
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between text-xs text-gray-500">
                    <span>Migration #{summary.migrationId}</span>
                    <span>Uploaded: {format(new Date(summary.createdAt), 'dd-MM-yyyy HH:mm')}</span>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}