import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AlertTriangle, Upload, Download, Trash2, Eye, CheckCircle, XCircle, FileText, Clock } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface MigrationRecord {
  id: number;
  fileName: string;
  migrationType: 'detailed' | 'summary';
  totalRecords: number;
  successfulRecords: number;
  failedRecords: number;
  status: 'processing' | 'completed' | 'failed';
  createdAt: string;
}

interface PreviewData {
  userId: string;
  userName: string;
  date: string;
  punchTime?: string;
  clockInTime?: string;
  clockOutTime?: string;
  recordingMode: string;
  errors?: string[];
}

export default function HistoryMigration() {
  const [activeTab, setActiveTab] = useState('upload');
  const [migrationMode, setMigrationMode] = useState<'detailed' | 'summary'>('detailed');
  const [dragActive, setDragActive] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const [currentMigrationId, setCurrentMigrationId] = useState<number | null>(null);
  const [previewData, setPreviewData] = useState<PreviewData[]>([]);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [importProgress, setImportProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  // Fetch migration history
  const { data: migrationHistory = [], isLoading: historyLoading } = useQuery<MigrationRecord[]>({
    queryKey: ['/api/history-migration/audit'],
    refetchInterval: activeTab === 'history' ? 5000 : false
  });

  // Upload file mutation
  const uploadMutation = useMutation({
    mutationFn: async (formData: FormData) => {
      // For file uploads, we need to use fetch directly since apiRequest doesn't handle FormData
      const headers: Record<string, string> = {};
      
      // Get auth token for file upload
      const orgAuthData = localStorage.getItem('orgAuth');
      if (orgAuthData) {
        const parsedAuth = JSON.parse(orgAuthData);
        headers['Authorization'] = `Bearer ${parsedAuth.token}`;
      }
      
      const response = await fetch('/api/history-migration/upload', {
        method: 'POST',
        body: formData,
        headers,
        credentials: 'include'
      });
      
      if (!response.ok) {
        const text = await response.text();
        throw new Error(`${response.status}: ${text}`);
      }
      
      return await response.json();
    },
    onSuccess: (data) => {
      setCurrentMigrationId(data.migrationId);
      // Auto-trigger preview validation after upload
      setTimeout(() => {
        previewMutation.mutate({
          migrationId: data.migrationId,
          mode: migrationMode
        });
      }, 500);
      toast({
        title: "File uploaded successfully",
        description: `Migration ID: ${data.migrationId} - Validating data...`
      });
    },
    onError: (error: any) => {
      toast({
        title: "Upload failed",
        description: error.message || "Failed to upload file",
        variant: "destructive"
      });
    }
  });

  // Preview validation mutation
  const previewMutation = useMutation({
    mutationFn: async (data: { migrationId: number; mode: string }) => {
      const response = await apiRequest('POST', '/api/history-migration/preview', data);
      return await response.json();
    },
    onSuccess: (data) => {
      setPreviewData(data.preview || []);
      setValidationErrors(data.validationErrors || []);
    }
  });

  // Import processing mutation
  const importMutation = useMutation({
    mutationFn: async (data: { migrationId: number; mode: string }) => {
      const response = await apiRequest('POST', '/api/history-migration/import', data);
      return await response.json();
    },
    onSuccess: () => {
      setActiveTab('history');
      queryClient.invalidateQueries({ queryKey: ['/api/history-migration/audit'] });
      toast({
        title: "Import started",
        description: "Your data import is being processed"
      });
    }
  });

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const files = Array.from(e.dataTransfer.files);
      const validFiles = files.filter(file => 
        file.name.endsWith('.csv') || file.name.endsWith('.xlsx') || file.name.endsWith('.xls')
      );
      if (validFiles.length > 0) {
        setUploadedFiles(validFiles);
      } else {
        toast({
          title: "Invalid file type",
          description: "Please upload CSV or Excel files only",
          variant: "destructive"
        });
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files);
      setUploadedFiles(files);
    }
  };

  const removeFile = (index: number) => {
    setUploadedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handleUpload = async () => {
    if (uploadedFiles.length === 0) return;
    
    const formData = new FormData();
    uploadedFiles.forEach(file => {
      formData.append('files', file);
    });
    formData.append('mode', migrationMode);
    
    uploadMutation.mutate(formData);
  };

  const handlePreview = async () => {
    if (!currentMigrationId) return;
    
    previewMutation.mutate({
      migrationId: currentMigrationId,
      mode: migrationMode
    });
  };

  const handleImport = async () => {
    if (!currentMigrationId) return;
    
    importMutation.mutate({
      migrationId: currentMigrationId,
      mode: migrationMode
    });
  };

  const handleDownloadTemplate = (mode: 'detailed' | 'summary') => {
    let csvContent: string;
    
    if (mode === 'detailed') {
      csvContent = "UserID,UserName,Date,PunchTime,RecordingMode\n123,John Doe,2024-01-01,09:00:00,RFID\n123,John Doe,2024-01-01,12:00:00,RFID\n123,John Doe,2024-01-01,13:00:00,RFID\n123,John Doe,2024-01-01,17:00:00,RFID";
    } else {
      csvContent = "UserID,UserName,Date,ClockInTime,ClockOutTime,RecordingMode\n123,John Doe,2024-01-01,09:00:00,17:00:00,RFID\n124,Jane Smith,2024-01-01,09:30:00,17:30:00,Biometric";
    }
    
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `attendance_template_${mode}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return <Badge className="bg-green-100 text-green-800"><CheckCircle className="w-3 h-3 mr-1" />Completed</Badge>;
      case 'processing':
        return <Badge className="bg-blue-100 text-blue-800"><Clock className="w-3 h-3 mr-1" />Processing</Badge>;
      case 'failed':
        return <Badge className="bg-red-100 text-red-800"><XCircle className="w-3 h-3 mr-1" />Failed</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  return (
    <div className="px-4 sm:px-0 max-w-6xl mx-auto">
      <div className="mb-4 sm:mb-6">
        <h1 className="text-xl sm:text-2xl font-semibold text-gray-900 mb-2">History Migration</h1>
        <p className="text-sm text-gray-600">Import historical attendance data from CSV or Excel files</p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4 sm:space-y-6">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="upload" data-testid="tab-upload">Upload & Configure</TabsTrigger>
          <TabsTrigger value="history" data-testid="tab-history">Migration History</TabsTrigger>
        </TabsList>

        <TabsContent value="upload" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Configuration Section */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg font-medium">Migration Configuration</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 sm:space-y-6">
                <div>
                  <Label className="text-sm font-medium mb-3 block">Migration Mode</Label>
                  <RadioGroup value={migrationMode} onValueChange={(value: 'detailed' | 'summary') => setMigrationMode(value)}>
                    <div className="space-y-3">
                      <div className="flex items-start space-x-3">
                        <RadioGroupItem value="detailed" id="detailed" className="mt-0.5" />
                        <div className="flex-1">
                          <Label htmlFor="detailed" className="text-sm font-medium cursor-pointer">
                            Detailed Punch Records
                          </Label>
                          <p className="text-xs text-gray-500 mt-1">
                            Import every recorded punch time as separate records (Clock In, Lunch Out, Lunch In, Clock Out, etc.)
                          </p>
                          <div className="bg-blue-50 border border-blue-200 rounded-md p-2 mt-2">
                            <p className="text-xs text-blue-700">
                              <strong>Data Flow:</strong> Detailed Punch records data will flow to the Attendance Logs table.
                            </p>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-start space-x-3">
                        <RadioGroupItem value="summary" id="summary" className="mt-0.5" />
                        <div className="flex-1">
                          <Label htmlFor="summary" className="text-sm font-medium cursor-pointer">
                            Clock In/Clock Out Summary
                          </Label>
                          <p className="text-xs text-gray-500 mt-1">
                            Import only the first clock-in and last clock-out time per day for each employee
                          </p>
                          <div className="bg-green-50 border border-green-200 rounded-md p-2 mt-2">
                            <p className="text-xs text-green-700">
                              <strong>Data Flow:</strong> Clock-in Summary data will flow to the Attendance Register table.
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </RadioGroup>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-3">
                    <Label className="text-sm font-medium">Download Template</Label>
                  </div>
                  <div>
                    {migrationMode === 'detailed' ? (
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => handleDownloadTemplate('detailed')}
                        className="w-full justify-start"
                        data-testid="download-detailed-template"
                      >
                        <Download className="h-4 w-4 mr-2" />
                        Detailed Punch Records Template
                      </Button>
                    ) : (
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => handleDownloadTemplate('summary')}
                        className="w-full justify-start"
                        data-testid="download-summary-template"
                      >
                        <Download className="h-4 w-4 mr-2" />
                        Clock-In Summary Template
                      </Button>
                    )}
                  </div>
                </div>

                {/* Validation Instructions */}
                <div className="mt-4 p-4 bg-gray-50 border border-gray-200 rounded-lg">
                  <h4 className="text-sm font-medium text-gray-900 mb-2">📋 Data Format Requirements</h4>
                  {migrationMode === 'detailed' ? (
                    <div className="space-y-2 text-xs text-gray-600">
                      <div className="font-medium text-blue-700">Required Fields for Detailed Punch Records:</div>
                      <ul className="list-disc list-inside space-y-1 ml-2">
                        <li><strong>User ID:</strong> Employee identifier (e.g., EMP001, 123)</li>
                        <li><strong>User Name:</strong> Employee full name (e.g., John Doe)</li>
                        <li><strong>Date:</strong> Format must be <strong>dd-mm-yyyy</strong> (e.g., 15-01-2024)</li>
                        <li><strong>Punch Time:</strong> Format must be <strong>HH:mm:ss</strong> (e.g., 09:30:00, 17:45:30)</li>
                        <li><strong>Recording Mode:</strong> Optional (e.g., RFID, Biometric, Manual)</li>
                      </ul>
                      <div className="mt-2 p-2 bg-blue-50 border-l-4 border-blue-400">
                        <p className="text-xs text-blue-700">
                          <strong>Note:</strong> Each row represents a single punch event. Multiple punches per day should be separate rows.
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2 text-xs text-gray-600">
                      <div className="font-medium text-green-700">Required Fields for Clock-In Summary:</div>
                      <ul className="list-disc list-inside space-y-1 ml-2">
                        <li><strong>User ID:</strong> Employee identifier (e.g., EMP001, 123)</li>
                        <li><strong>User Name:</strong> Employee full name (e.g., John Doe)</li>
                        <li><strong>Date:</strong> Format must be <strong>dd-mm-yyyy</strong> (e.g., 15-01-2024)</li>
                        <li><strong>Clock In Time:</strong> Format must be <strong>HH:mm:ss</strong> (e.g., 09:00:00)</li>
                        <li><strong>Clock Out Time:</strong> Format must be <strong>HH:mm:ss</strong> (e.g., 17:30:00)</li>
                        <li><strong>Recording Mode:</strong> Optional (e.g., RFID, Biometric, Manual)</li>
                      </ul>
                      <div className="mt-2 p-2 bg-green-50 border-l-4 border-green-400">
                        <p className="text-xs text-green-700">
                          <strong>Note:</strong> Each row represents one complete working day per employee with first punch-in and last punch-out.
                        </p>
                      </div>
                    </div>
                  )}
                  
                  {/* Common Format Guidelines */}
                  <div className="mt-3 pt-3 border-t border-gray-200">
                    <div className="font-medium text-gray-700 mb-1">📝 General Format Guidelines:</div>
                    <ul className="text-xs text-gray-600 space-y-1 list-disc list-inside ml-2">
                      <li>CSV headers must match exactly: UserID, UserName, Date, {migrationMode === 'detailed' ? 'PunchTime' : 'ClockInTime, ClockOutTime'}, RecordingMode</li>
                      <li>Date format is strict: <strong>dd-mm-yyyy</strong> (day-month-year with leading zeros)</li>
                      <li>Time format is strict: <strong>HH:mm:ss</strong> (24-hour format with seconds)</li>
                      <li>Empty rows will be skipped automatically</li>
                      <li>Invalid rows will be flagged in the preview below</li>
                    </ul>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* File Upload Section */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg font-medium">File Upload</CardTitle>
              </CardHeader>
              <CardContent>
                <div
                  className={cn(
                    "border-2 border-dashed rounded-lg p-6 text-center transition-colors cursor-pointer",
                    dragActive 
                      ? "border-blue-500 bg-blue-50" 
                      : "border-gray-300 hover:border-gray-400"
                  )}
                  onDragEnter={handleDrag}
                  onDragLeave={handleDrag}
                  onDragOver={handleDrag}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  data-testid="file-upload-area"
                >
                  <Upload className="h-8 w-8 text-gray-400 mx-auto mb-4" />
                  <p className="text-sm text-gray-600 mb-2">
                    Drag and drop files here or{" "}
                    <span className="text-blue-600 hover:text-blue-700 font-medium">
                      browse files
                    </span>
                  </p>
                  <p className="text-xs text-gray-500">Supports CSV, XLSX, and XLS files</p>
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    onChange={handleFileChange}
                    className="hidden"
                    accept=".csv,.xlsx,.xls"
                    data-testid="file-input"
                  />
                </div>

                {/* Uploaded Files */}
                {uploadedFiles.length > 0 && (
                  <div className="mt-4 space-y-2">
                    <Label className="text-sm font-medium">Uploaded Files</Label>
                    {uploadedFiles.map((file, index) => (
                      <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg" data-testid={`uploaded-file-${index}`}>
                        <div className="flex items-center space-x-3">
                          <FileText className="h-4 w-4 text-blue-500" />
                          <div>
                            <p className="text-sm font-medium text-gray-900">{file.name}</p>
                            <p className="text-xs text-gray-500">{(file.size / 1024).toFixed(1)} KB</p>
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => removeFile(index)}
                          className="text-red-500 hover:text-red-700"
                          data-testid={`remove-file-${index}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="mt-6 pt-4 border-t">
                  <Button 
                    onClick={handleUpload}
                    disabled={uploadedFiles.length === 0 || uploadMutation.isPending}
                    className="w-full"
                    data-testid="upload-button"
                  >
                    {uploadMutation.isPending ? "Uploading..." : "Upload & Continue"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Preview & Validation Section - Auto-populated after upload */}
          {(currentMigrationId || previewData.length > 0) && (
            <Card className="mt-6">
              <CardHeader>
                <CardTitle className="text-lg font-medium">Data Preview & Validation</CardTitle>
              </CardHeader>
              <CardContent>
                {validationErrors.length > 0 && (
                  <Alert className="mb-4">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertDescription>
                      <strong>Validation Issues Found:</strong>
                      <ul className="list-disc list-inside mt-2 space-y-1">
                        {validationErrors.map((error, index) => (
                          <li key={index} className="text-sm">{error}</li>
                        ))}
                      </ul>
                    </AlertDescription>
                  </Alert>
                )}

                <div className="flex items-center justify-between mb-4">
                  <div>
                    <p className="text-sm text-gray-600">
                      Preview showing first 10 records • Mode: <Badge variant="outline">{migrationMode}</Badge>
                    </p>
                  </div>
                  {currentMigrationId && (
                    <Button
                      variant="outline"
                      onClick={handlePreview}
                      disabled={previewMutation.isPending}
                      data-testid="validate-button"
                    >
                      <Eye className="h-4 w-4 mr-2" />
                      {previewMutation.isPending ? "Validating..." : "Re-validate Data"}
                    </Button>
                  )}
                </div>

                <div className="border rounded-lg overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>User ID</TableHead>
                        <TableHead>User Name</TableHead>
                        <TableHead>Date</TableHead>
                        {migrationMode === 'detailed' ? (
                          <TableHead>Punch Time</TableHead>
                        ) : (
                          <>
                            <TableHead>Clock In</TableHead>
                            <TableHead>Clock Out</TableHead>
                          </>
                        )}
                        <TableHead>Recording Mode</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {previewData.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={migrationMode === 'detailed' ? 6 : 7} className="text-center py-8 text-gray-500">
                            {previewMutation.isPending ? "Validating uploaded data..." : "Upload files to see preview"}
                          </TableCell>
                        </TableRow>
                      ) : (
                        previewData.slice(0, 10).map((record, index) => (
                          <TableRow 
                            key={index} 
                            data-testid={`preview-row-${index}`}
                            className={record.errors && record.errors.length > 0 ? "bg-red-50" : ""}
                          >
                            <TableCell className="font-medium">
                              {record.userId}
                              {record.errors && record.errors.some(err => err.includes('User ID')) && (
                                <div className="text-xs text-red-600 mt-1">⚠ Invalid User ID</div>
                              )}
                            </TableCell>
                            <TableCell>
                              {record.userName}
                              {record.errors && record.errors.some(err => err.includes('User Name')) && (
                                <div className="text-xs text-red-600 mt-1">⚠ Missing User Name</div>
                              )}
                            </TableCell>
                            <TableCell>
                              {record.date}
                              {record.errors && record.errors.some(err => err.includes('Date')) && (
                                <div className="text-xs text-red-600 mt-1">⚠ Invalid Date Format</div>
                              )}
                            </TableCell>
                            {migrationMode === 'detailed' ? (
                              <TableCell>
                                {record.punchTime}
                                {record.errors && record.errors.some(err => err.includes('Punch Time')) && (
                                  <div className="text-xs text-red-600 mt-1">⚠ Invalid Punch Time</div>
                                )}
                              </TableCell>
                            ) : (
                              <>
                                <TableCell>
                                  {record.clockInTime}
                                  {record.errors && record.errors.some(err => err.includes('Clock In')) && (
                                    <div className="text-xs text-red-600 mt-1">⚠ Missing Clock In</div>
                                  )}
                                </TableCell>
                                <TableCell>
                                  {record.clockOutTime}
                                  {record.errors && record.errors.some(err => err.includes('Clock Out')) && (
                                    <div className="text-xs text-red-600 mt-1">⚠ Missing Clock Out</div>
                                  )}
                                </TableCell>
                              </>
                            )}
                            <TableCell>{record.recordingMode || 'Not specified'}</TableCell>
                            <TableCell>
                              {record.errors && record.errors.length > 0 ? (
                                <div>
                                  <Badge variant="destructive" className="text-xs">
                                    <XCircle className="w-3 h-3 mr-1" />
                                    Error
                                  </Badge>
                                  <div className="text-xs text-red-600 mt-1">
                                    {record.errors.join(', ')}
                                  </div>
                                </div>
                              ) : (
                                <Badge className="bg-green-100 text-green-800 text-xs">
                                  <CheckCircle className="w-3 h-3 mr-1" />
                                  Valid
                                </Badge>
                              )}
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>

                {previewData.length > 0 && (
                  <div className="mt-6 pt-4 border-t">
                    <div className="flex justify-between items-center">
                      <p className="text-sm text-gray-600">
                        Ready to import {previewData.filter(record => !record.errors || record.errors.length === 0).length} valid records out of {previewData.length} total
                      </p>
                      <Button
                        onClick={handleImport}
                        disabled={importMutation.isPending || validationErrors.length > 0 || previewData.filter(record => !record.errors || record.errors.length === 0).length === 0}
                        data-testid="import-button"
                      >
                        {importMutation.isPending ? "Starting Import..." : "Start Import"}
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="history" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg font-medium">Migration History</CardTitle>
            </CardHeader>
            <CardContent>
              {historyLoading ? (
                <div className="text-center py-8">
                  <p className="text-gray-500">Loading migration history...</p>
                </div>
              ) : migrationHistory.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-gray-500">No migration history found</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {migrationHistory.map((migration: MigrationRecord) => (
                    <div key={migration.id} className="border border-gray-200 rounded-lg p-4" data-testid={`migration-${migration.id}`}>
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center space-x-3 mb-2">
                            <h3 className="font-medium text-gray-900">{migration.fileName}</h3>
                            {getStatusBadge(migration.status)}
                            <Badge variant="outline" className="text-xs">
                              {migration.migrationType}
                            </Badge>
                          </div>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm text-gray-600">
                            <div>
                              <span className="font-medium">Total Records:</span> {migration.totalRecords}
                            </div>
                            <div>
                              <span className="font-medium">Successful:</span> {migration.successfulRecords}
                            </div>
                            <div>
                              <span className="font-medium">Failed:</span> {migration.failedRecords}
                            </div>
                            <div>
                              <span className="font-medium">Date:</span> {new Date(migration.createdAt).toLocaleDateString()}
                            </div>
                          </div>
                          {migration.status === 'processing' && (
                            <div className="mt-3">
                              <Progress value={importProgress} className="h-2" />
                              <p className="text-xs text-gray-500 mt-1">Processing...</p>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}