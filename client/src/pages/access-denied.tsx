export default function AccessDenied() {
  return (
    <div className="min-h-[400px] flex items-center justify-center">
      <div className="text-center">
        <div className="bg-red-50 border border-red-200 rounded-lg p-6 max-w-md mx-auto">
          <div className="flex items-center justify-center w-12 h-12 bg-red-100 rounded-full mx-auto mb-4">
            <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h2 className="text-lg font-semibold text-gray-900 mb-2">Access Denied</h2>
          <p className="text-gray-600 text-sm">
            You don't have permission to access any dashboard. 
            Please contact your administrator to assign the appropriate role permissions.
          </p>
          <div className="mt-4 text-xs text-gray-500">
            Required permissions: Employee Dashboard (View) or Admin Dashboard (View)
          </div>
        </div>
      </div>
    </div>
  );
}