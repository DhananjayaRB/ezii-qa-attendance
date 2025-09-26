import { Users, Clock, Calendar, CreditCard } from "lucide-react";
import { cn } from "@/lib/utils";

const productNavItems = [
  { icon: Users, label: "Payroll", active: false },
  { icon: Clock, label: "Attendance", active: true },
  { icon: Calendar, label: "Leave", active: false },
  { icon: CreditCard, label: "Expense", active: false },
];

export function ProductNav() {
  return (
    <div className="w-16 bg-gray-900 min-h-screen flex flex-col items-center py-4 space-y-4">
      {/* Logo */}
      <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center mb-4">
        <span className="text-white font-bold text-lg">R</span>
      </div>
      
      {/* Navigation Items */}
      {productNavItems.map((item) => {
        const Icon = item.icon;
        return (
          <div
            key={item.label}
            className={cn(
              "w-10 h-10 rounded-lg flex items-center justify-center cursor-pointer transition-colors group relative",
              item.active 
                ? "bg-blue-600 text-white" 
                : "text-gray-400 hover:text-white hover:bg-gray-800"
            )}
          >
            <Icon className="w-5 h-5" />
            
            {/* Tooltip */}
            <div className="absolute left-full ml-2 px-2 py-1 bg-gray-800 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50">
              {item.label}
            </div>
          </div>
        );
      })}
    </div>
  );
}