import { useState } from "react";
import { useLocation } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import PeriodShiftModal from "@/components/configuration/period-shift-modal";

export default function Configuration() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [, navigate] = useLocation();

  const configurationItems = [
    {
      number: 1,
      title: "Set Period & Shift",
      description: "Define and configure key time periods for your operational and financial cycles.",
      onClick: () => setIsModalOpen(true)
    },
    {
      number: 2,
      title: "Business Hours and Quantity Management",
      description: "Configure and manage operational hours, sessions for your business.",
      onClick: () => navigate("/business-hours")
    },
    {
      number: 3,
      title: "Break Management",
      description: "Define and manage break durations and types for employees during shifts.",
      onClick: () => navigate("/break-management")
    },
    {
      number: 4,
      title: "Attendance Notifications Engine",
      description: "Establish rules for late arrivals, early departures, and other time-related policies.",
      onClick: () => navigate("/attendance-notifications")
    },
    {
      number: 5,
      title: "Working Method",
      description: "Define work methods by time or output for efficient tracking and management.",
      onClick: () => navigate("/working-method")
    },
    {
      number: 6,
      title: "Recording Mode",
      description: "Select and configure attendance recording options tailored to your infrastructure.",
      onClick: () => navigate("/recording-mode")
    },
    {
      number: 7,
      title: "Attendance Process Scheduler",
      description: "Define the frequency at which attendance logs are processed and finalized.",
      onClick: () => navigate("/attendance-process-scheduler")
    },
    {
      number: 8,
      title: "Communication",
      description: "Set up multi-channel communication for efficient information sharing.",
      onClick: () => navigate("/communication")
    }
  ];

  return (
    <div className="space-y-4 sm:space-y-6 px-4 sm:px-0">
      {/* Page Header */}
      <div className="space-y-2">
        <h1 className="text-xl sm:text-2xl font-semibold text-gray-900 flex items-center gap-2 sm:gap-3">
          <div className="w-5 h-5 sm:w-6 sm:h-6 bg-gray-100 rounded-full flex items-center justify-center">
            <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 bg-gray-400 rounded-full"></div>
          </div>
          Attendance Configuration
        </h1>
        <p className="text-sm text-gray-500">User-Friendly Attendance Management Solutions</p>
      </div>

      {/* Configuration Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-2 gap-4 sm:gap-6">
        {configurationItems.map((item) => (
              <Card 
                key={item.number} 
                className="bg-white border border-gray-200 hover:shadow-sm transition-shadow cursor-pointer group"
                onClick={item.onClick}
              >
                <CardContent className="p-4 sm:p-6 lg:p-8">
                  <div className="flex items-start gap-3 sm:gap-4 lg:gap-6">
                    <div className="flex-shrink-0">
                      <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gray-50 group-hover:bg-gray-100 transition-colors rounded-lg flex items-center justify-center border border-gray-200">
                        <span className="text-lg sm:text-xl font-semibold text-gray-700">
                          {item.number}
                        </span>
                      </div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-2 sm:mb-3 leading-tight">
                        {item.title}
                      </h3>
                      <p className="text-sm text-gray-600 leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
        ))}
      </div>

      <PeriodShiftModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
      />
    </div>
  );
}