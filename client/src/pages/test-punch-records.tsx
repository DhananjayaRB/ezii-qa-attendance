import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CalendarIcon, ClockIcon, UserIcon, MapPinIcon } from "lucide-react";
import { format } from "date-fns";

interface PunchRecord {
  id: number;
  organizationId: number;
  migrationId: number;
  userId: string;
  userName: string;
  date: string;
  punchTime: string;
  recordingMode: string;
  createdAt: string;
}

export default function TestPunchRecords() {
  const { data: punches, isLoading, error } = useQuery<PunchRecord[]>({
    queryKey: ['/api/history-migration/test/punches'],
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
              <p className="text-red-600">Error loading punch records: {error.message}</p>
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
          🔍 Test View: Detailed Punch Records
        </h1>
        <Badge variant="secondary" className="text-xs">
          {punches?.length || 0} records
        </Badge>
      </div>

      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
        <p className="text-sm text-yellow-800">
          <strong>⚠️ Temporary Test Screen:</strong> This page shows all uploaded detailed punch records for testing purposes. It will be removed after verification.
        </p>
      </div>

      {!punches || punches.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center py-8">
              <div className="w-16 h-16 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
                <ClockIcon className="w-8 h-8 text-gray-400" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">No Punch Records Found</h3>
              <p className="text-gray-500">
                No detailed punch records have been uploaded yet. Upload data through the History Migration module to see records here.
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
                <CardTitle className="text-base sm:text-lg">Punch Records Data</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-gray-200">
                        <th className="text-left py-3 px-4 sm:px-6 text-xs sm:text-sm font-medium text-gray-500">User</th>
                        <th className="text-left py-3 px-4 sm:px-6 text-xs sm:text-sm font-medium text-gray-500">Date</th>
                        <th className="text-left py-3 px-4 sm:px-6 text-xs sm:text-sm font-medium text-gray-500">Punch Time</th>
                        <th className="text-left py-3 px-4 sm:px-6 text-xs sm:text-sm font-medium text-gray-500">Recording Mode</th>
                        <th className="text-left py-3 px-4 sm:px-6 text-xs sm:text-sm font-medium text-gray-500">Migration ID</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {punches.map((punch) => (
                        <tr key={punch.id} className="hover:bg-gray-50">
                          <td className="py-3 px-4 sm:px-6">
                            <div>
                              <div className="font-medium text-gray-900">{punch.userName}</div>
                              <div className="text-gray-500 text-xs">ID: {punch.userId}</div>
                            </div>
                          </td>
                          <td className="py-3 px-4 sm:px-6 text-gray-900">
                            {format(new Date(punch.date), 'dd-MM-yyyy')}
                          </td>
                          <td className="py-3 px-4 sm:px-6 text-gray-900">
                            {format(new Date(punch.punchTime), 'HH:mm:ss')}
                          </td>
                          <td className="py-3 px-4 sm:px-6">
                            <Badge variant={punch.recordingMode ? "default" : "secondary"} className="text-xs">
                              {punch.recordingMode || 'N/A'}
                            </Badge>
                          </td>
                          <td className="py-3 px-4 sm:px-6 text-gray-600 text-xs">
                            #{punch.migrationId}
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
            {punches.map((punch) => (
              <Card key={punch.id} className="p-4">
                <div className="space-y-3">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center space-x-2">
                      <UserIcon className="w-4 h-4 text-gray-400" />
                      <div>
                        <div className="font-medium text-gray-900 text-sm">{punch.userName}</div>
                        <div className="text-gray-500 text-xs">ID: {punch.userId}</div>
                      </div>
                    </div>
                    <Badge variant={punch.recordingMode ? "default" : "secondary"} className="text-xs">
                      {punch.recordingMode || 'N/A'}
                    </Badge>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div className="flex items-center space-x-2">
                      <CalendarIcon className="w-4 h-4 text-gray-400" />
                      <span className="text-gray-900">{format(new Date(punch.date), 'dd-MM-yyyy')}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <ClockIcon className="w-4 h-4 text-gray-400" />
                      <span className="text-gray-900">{format(new Date(punch.punchTime), 'HH:mm:ss')}</span>
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between text-xs text-gray-500">
                    <span>Migration #{punch.migrationId}</span>
                    <span>Uploaded: {format(new Date(punch.createdAt), 'dd-MM-yyyy HH:mm')}</span>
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