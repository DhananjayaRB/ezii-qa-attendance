import { Link } from "wouter";

export default function TestScreens() {
  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">Test CRUD Operations</h1>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Link href="/working-method">
            <div className="bg-white p-6 rounded-lg shadow-lg hover:shadow-xl transition-shadow cursor-pointer">
              <h2 className="text-xl font-semibold text-gray-900 mb-3">Working Method</h2>
              <p className="text-gray-600 mb-4">Test create, edit, delete working methods</p>
              <div className="bg-blue-600 text-white px-4 py-2 rounded-md text-center">
                Test Now
              </div>
            </div>
          </Link>
          
          <Link href="/attendance-process-scheduler">
            <div className="bg-white p-6 rounded-lg shadow-lg hover:shadow-xl transition-shadow cursor-pointer">
              <h2 className="text-xl font-semibold text-gray-900 mb-3">Process Scheduler</h2>
              <p className="text-gray-600 mb-4">Test attendance scheduling with time slots</p>
              <div className="bg-blue-600 text-white px-4 py-2 rounded-md text-center">
                Test Now
              </div>
            </div>
          </Link>
          
          <Link href="/communication">
            <div className="bg-white p-6 rounded-lg shadow-lg hover:shadow-xl transition-shadow cursor-pointer">
              <h2 className="text-xl font-semibold text-gray-900 mb-3">Communication</h2>
              <p className="text-gray-600 mb-4">Test communication channel toggles</p>
              <div className="bg-blue-600 text-white px-4 py-2 rounded-md text-center">
                Test Now
              </div>
            </div>
          </Link>
        </div>
        
        <div className="mt-8 bg-green-50 border border-green-200 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-green-800 mb-2">✅ All APIs Fixed!</h3>
          <ul className="text-green-700 space-y-1">
            <li>• Working Method: Create, Read, Update, Delete</li>
            <li>• Attendance Process Scheduler: Full CRUD operations</li>
            <li>• Communication: Save and load settings</li>
            <li>• All responses now return proper JSON</li>
          </ul>
        </div>
      </div>
    </div>
  );
}