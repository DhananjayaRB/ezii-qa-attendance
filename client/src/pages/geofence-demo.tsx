import { useState } from "react";
import { CreateGeofenceModal } from "@/components/create-geofence-modal";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus, MapPin, Target } from "lucide-react";

export default function GeofenceDemo() {
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleSaveGeofence = (geofenceData: any) => {
    console.log("Demo geofence created:", geofenceData);
    // In demo mode, just log the data
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Enhanced Map Visualization Demo</h1>
          <p className="text-muted-foreground">
            Experience the realistic map interface with streets, buildings, and interactive features
          </p>
        </div>
        
        <Button 
          onClick={() => setIsModalOpen(true)} 
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" />
          Demo Create Geo Fence
        </Button>
        
        <CreateGeofenceModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onSave={handleSaveGeofence}
        />
      </div>

      {/* Demo Features */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Enhanced Map Features</CardTitle>
            <MapPin className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">✓ Active</div>
            <p className="text-xs text-muted-foreground">
              Realistic streets, buildings, and park areas
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Interactive Controls</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">✓ Ready</div>
            <p className="text-xs text-muted-foreground">
              Zoom controls, map type selector, coordinates display
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Visual Feedback</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-purple-600">✓ Enhanced</div>
            <p className="text-xs text-muted-foreground">
              Dynamic radius circles and location markers
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Instructions */}
      <Card>
        <CardHeader>
          <CardTitle>Enhanced Map Visualization Features</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="border-l-4 border-blue-500 pl-4">
              <h4 className="font-semibold text-blue-700">Realistic Map Interface</h4>
              <p className="text-sm text-gray-600">
                Instead of a plain green background, you now see realistic street grids, colorful buildings, 
                and park areas that simulate a real mapping application.
              </p>
            </div>
            
            <div className="border-l-4 border-green-500 pl-4">
              <h4 className="font-semibold text-green-700">Interactive Elements</h4>
              <p className="text-sm text-gray-600">
                Zoom controls (+/-), map type selector (Map/Satellite/Hybrid), and coordinates display 
                provide a professional mapping experience.
              </p>
            </div>
            
            <div className="border-l-4 border-purple-500 pl-4">
              <h4 className="font-semibold text-purple-700">Dynamic Visual Feedback</h4>
              <p className="text-sm text-gray-600">
                The radius circle automatically adjusts as you change the geofence size, and the location 
                marker shows exactly where your geofence will be placed.
              </p>
            </div>
            
            <div className="bg-blue-50 p-4 rounded-lg">
              <p className="text-sm font-medium text-blue-800">
                Click "Demo Create Geo Fence" above to see the enhanced map visualization in action!
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}