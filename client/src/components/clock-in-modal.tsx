import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Monitor, QrCode, User, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface ClockInModalProps {
  isOpen: boolean;
  onClose: () => void;
  onClockIn: (method: 'web' | 'qr' | 'face') => void;
}

export function ClockInModal({ isOpen, onClose, onClockIn }: ClockInModalProps) {
  const [selectedMethod, setSelectedMethod] = useState<'web' | 'qr' | 'face' | null>(null);

  const clockInMethods = [
    {
      id: 'web' as const,
      icon: Monitor,
      title: 'Web check In',
      description: 'Clock in using your web browser',
      bgColor: 'bg-blue-50 hover:bg-blue-100',
      iconColor: 'text-blue-600'
    },
    {
      id: 'qr' as const,
      icon: QrCode,
      title: 'Scan QR',
      description: 'Scan QR code to clock in',
      bgColor: 'bg-green-50 hover:bg-green-100',
      iconColor: 'text-green-600'
    },
    {
      id: 'face' as const,
      icon: User,
      title: 'Face',
      description: 'Use facial recognition to clock in',
      bgColor: 'bg-purple-50 hover:bg-purple-100',
      iconColor: 'text-purple-600'
    }
  ];

  const handleMethodSelect = (method: 'web' | 'qr' | 'face') => {
    setSelectedMethod(method);
    // Simulate processing time
    setTimeout(() => {
      onClockIn(method);
      onClose();
      setSelectedMethod(null);
    }, 1000);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader className="flex flex-row items-center justify-between">
          <DialogTitle className="text-lg font-semibold text-gray-900">Choose</DialogTitle>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="h-6 w-6 p-0 hover:bg-gray-100"
          >
            <X className="h-4 w-4" />
          </Button>
        </DialogHeader>

        <div className="grid grid-cols-3 gap-4 mt-6">
          {clockInMethods.map((method) => {
            const IconComponent = method.icon;
            const isProcessing = selectedMethod === method.id;
            
            return (
              <button
                key={method.id}
                onClick={() => handleMethodSelect(method.id)}
                disabled={isProcessing}
                className={cn(
                  "flex flex-col items-center justify-center p-6 rounded-lg border-2 border-transparent transition-all duration-200",
                  method.bgColor,
                  isProcessing ? "opacity-50 cursor-not-allowed" : "hover:border-gray-200 cursor-pointer"
                )}
              >
                <div className={cn(
                  "p-3 rounded-lg mb-3",
                  isProcessing ? "animate-pulse" : ""
                )}>
                  <IconComponent className={cn("h-8 w-8", method.iconColor)} />
                </div>
                <span className="text-sm font-medium text-gray-700">
                  {isProcessing ? "Processing..." : method.title}
                </span>
              </button>
            );
          })}
        </div>

        {selectedMethod && (
          <div className="mt-4 p-3 bg-blue-50 rounded-lg">
            <p className="text-sm text-blue-700 text-center">
              {selectedMethod === 'web' && "Authenticating web session..."}
              {selectedMethod === 'qr' && "Waiting for QR code scan..."}
              {selectedMethod === 'face' && "Initializing facial recognition..."}
            </p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}