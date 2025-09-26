import { Bell, User, ChevronDown, Home, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface HeaderRibbonProps {
  title?: string;
  breadcrumbs?: Array<{ label: string; href?: string }>;
}

export function HeaderRibbon({ title = "Attendance Management", breadcrumbs = [] }: HeaderRibbonProps) {
  return (
    <div className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-6 w-full">
      {/* Left Section - Title and Breadcrumbs */}
      <div className="flex items-center space-x-4">
        <h1 className="text-xl font-semibold text-gray-900">{title}</h1>
        
        {breadcrumbs.length > 0 && (
          <div className="flex items-center space-x-2 text-sm text-gray-500">
            <Home className="w-4 h-4" />
            {breadcrumbs.map((breadcrumb, index) => (
              <div key={index} className="flex items-center space-x-2">
                <ArrowRight className="w-3 h-3" />
                <span className={index === breadcrumbs.length - 1 ? "text-gray-900 font-medium" : ""}>
                  {breadcrumb.label}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Right Section - User Actions */}
      <div className="flex items-center space-x-4">
        {/* Notifications */}
        <Button variant="ghost" size="sm" className="relative">
          <Bell className="w-5 h-5" />
          <span className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full"></span>
        </Button>

        {/* Switch To Dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm" className="flex items-center space-x-2">
              <span>Switch To</span>
              <ChevronDown className="w-4 h-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem>Core Master</DropdownMenuItem>
            <DropdownMenuItem>Payroll</DropdownMenuItem>
            <DropdownMenuItem>Leave Management</DropdownMenuItem>
            <DropdownMenuItem>Expenses</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* User Profile */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm" className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-orange-500 rounded-full flex items-center justify-center">
                <span className="text-white font-medium text-sm">P</span>
              </div>
              <span className="text-sm">Prashant S R (0028)</span>
              <ChevronDown className="w-4 h-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem>Profile Settings</DropdownMenuItem>
            <DropdownMenuItem>Account Preferences</DropdownMenuItem>
            <DropdownMenuItem>Help & Support</DropdownMenuItem>
            <DropdownMenuItem>Sign Out</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}