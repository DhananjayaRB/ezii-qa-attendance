import { useEffect, useRef, useState, useMemo } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { MapPin } from "lucide-react";

interface GeofenceLocation {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  radius?: number;
  geofenceType: 'circle' | 'polygon';
  isActive: boolean;
}

interface GeofenceRecord {
  geofenceId: number;
  geofenceName: string;
  checkInTime: string;
  checkOutTime?: string;
  timeSpent?: number;
  location: {
    latitude: number;
    longitude: number;
    radius?: number;
  };
}

interface GeofenceAttendance {
  id: number;
  date: string;
  geofenceRecords: GeofenceRecord[];
  totalTimeSpent: number;
  isProcessed: boolean;
}

interface GeofenceMapViewProps {
  assignedGeofences: GeofenceLocation[];
  todayAttendance: GeofenceAttendance | null;
  employeeNumber?: string;
}

interface Checkpoint {
  id: string;
  letter: string;
  geofenceId: number;
  geofenceName: string;
  latitude: number;
  longitude: number;
  checkInTime: string;
  checkOutTime?: string;
  timeSpent?: number;
  order: number;
}

declare global {
  interface Window {
    google: any;
    initMap: () => void;
  }
}

export function GeofenceMapView({ assignedGeofences, todayAttendance, employeeNumber }: GeofenceMapViewProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const markersRef = useRef<any[]>([]);
  const circlesRef = useRef<any[]>([]);
  const polylinesRef = useRef<any[]>([]);
  const [isMapLoaded, setIsMapLoaded] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);
  const [isMapInitialized, setIsMapInitialized] = useState(false);

  // Process attendance data to create checkpoints with memoization
  const checkpoints = useMemo((): Checkpoint[] => {
    if (!todayAttendance?.geofenceRecords || todayAttendance.geofenceRecords.length === 0) {
      return [];
    }

    // Sort records by check-in time
    const sortedRecords = [...todayAttendance.geofenceRecords].sort(
      (a, b) => new Date(a.checkInTime).getTime() - new Date(b.checkInTime).getTime()
    );

    // Create checkpoints with alphabetical labels
    return sortedRecords.map((record, index) => ({
      id: `checkpoint-${record.geofenceId}-${index}`,
      letter: String.fromCharCode(65 + index), // A, B, C, etc.
      geofenceId: record.geofenceId,
      geofenceName: record.geofenceName,
      latitude: record.location.latitude,
      longitude: record.location.longitude,
      checkInTime: record.checkInTime,
      checkOutTime: record.checkOutTime,
      timeSpent: record.timeSpent,
      order: index + 1
    }));
  }, [todayAttendance?.geofenceRecords]);

  // Load Google Maps API
  useEffect(() => {
    const loadGoogleMaps = () => {
      if (window.google) {
        setIsMapLoaded(true);
        return;
      }

      const script = document.createElement('script');
      script.src = `https://maps.googleapis.com/maps/api/js?key=${import.meta.env.VITE_GOOGLE_MAPS_API_KEY}&libraries=geometry`;
      script.async = true;
      script.defer = true;
      script.onload = () => {
        setIsMapLoaded(true);
      };
      script.onerror = () => {
        setMapError('Failed to load Google Maps API');
      };
      document.head.appendChild(script);
    };

    loadGoogleMaps();
  }, []);

  // Initialize map only once when Google Maps is loaded
  useEffect(() => {
    if (!isMapLoaded || !mapRef.current || !window.google || isMapInitialized) return;

    try {
      // Calculate initial bounds to fit all geofences
      const bounds = new window.google.maps.LatLngBounds();
      
      // Add all assigned geofences to bounds
      assignedGeofences.forEach(geofence => {
        bounds.extend(new window.google.maps.LatLng(geofence.latitude, geofence.longitude));
      });

      // If no geofences, use default location (Bangalore)
      if (assignedGeofences.length === 0) {
        bounds.extend(new window.google.maps.LatLng(13.040193, 77.566314));
      }

      // Initialize map with stable configuration
      mapInstanceRef.current = new window.google.maps.Map(mapRef.current, {
        zoom: 13,
        center: bounds.getCenter(),
        mapTypeId: window.google.maps.MapTypeId.ROADMAP,
        styles: [
          {
            featureType: "poi",
            elementType: "labels",
            stylers: [{ visibility: "off" }]
          }
        ],
        // Disable automatic viewport changes to prevent flickering
        gestureHandling: 'greedy',
        disableDefaultUI: false,
        zoomControl: true,
        mapTypeControl: false,
        scaleControl: false,
        streetViewControl: false,
        rotateControl: false,
        fullscreenControl: false
      });

      // Fit map to bounds only once during initialization
      if (assignedGeofences.length > 0) {
        mapInstanceRef.current.fitBounds(bounds);
      }

      setIsMapInitialized(true);

    } catch (error) {
      console.error('Error initializing map:', error);
      setMapError('Failed to initialize map');
    }
  }, [isMapLoaded, assignedGeofences.length, isMapInitialized]);

  // Add markers and routes only after map is initialized
  useEffect(() => {
    if (!isMapInitialized || !mapInstanceRef.current || !window.google) return;

    try {
      // Clear existing markers, circles, and polylines
      markersRef.current.forEach(marker => marker.setMap(null));
      circlesRef.current.forEach(circle => circle.setMap(null));
      polylinesRef.current.forEach(polyline => polyline.setMap(null));
      
      markersRef.current = [];
      circlesRef.current = [];
      polylinesRef.current = [];

      // Add geofence markers
      assignedGeofences.forEach((geofence) => {
        const marker = new window.google.maps.Marker({
          position: { lat: geofence.latitude, lng: geofence.longitude },
          map: mapInstanceRef.current,
          title: geofence.name,
          icon: {
            path: window.google.maps.SymbolPath.CIRCLE,
            scale: 8,
            fillColor: '#3B82F6',
            fillOpacity: 1,
            strokeColor: '#1E40AF',
            strokeWeight: 2
          }
        });

        // Add geofence circle
        if (geofence.radius) {
          const circle = new window.google.maps.Circle({
            strokeColor: '#3B82F6',
            strokeOpacity: 0.8,
            strokeWeight: 2,
            fillColor: '#3B82F6',
            fillOpacity: 0.2,
            map: mapInstanceRef.current,
            center: { lat: geofence.latitude, lng: geofence.longitude },
            radius: geofence.radius
          });
          circlesRef.current.push(circle);
        }

        // Create info window
        const infoWindow = new window.google.maps.InfoWindow({
          content: `
            <div class="p-2">
              <h3 class="font-semibold text-sm">${geofence.name}</h3>
              <p class="text-xs text-gray-600">Radius: ${geofence.radius}m</p>
              <p class="text-xs text-gray-600">Type: ${geofence.geofenceType}</p>
            </div>
          `
        });

        marker.addListener('click', () => {
          infoWindow.open(mapInstanceRef.current, marker);
        });

        markersRef.current.push(marker);
      });

      // Add checkpoint markers and route
      if (checkpoints.length > 0) {
        const routeCoordinates: any[] = [];
        
        checkpoints.forEach((checkpoint) => {
          const position = { lat: checkpoint.latitude, lng: checkpoint.longitude };
          routeCoordinates.push(position);

          // Create checkpoint marker with letter
          const marker = new window.google.maps.Marker({
            position,
            map: mapInstanceRef.current,
            title: `Checkpoint ${checkpoint.letter}: ${checkpoint.geofenceName}`,
            icon: {
              path: window.google.maps.SymbolPath.CIRCLE,
              scale: 12,
              fillColor: '#10B981',
              fillOpacity: 1,
              strokeColor: '#059669',
              strokeWeight: 2
            },
            label: {
              text: checkpoint.letter,
              color: 'white',
              fontSize: '12px',
              fontWeight: 'bold'
            }
          });

          // Create info window for checkpoint
          const infoWindow = new window.google.maps.InfoWindow({
            content: `
              <div class="p-3 min-w-[200px]">
                <h3 class="font-semibold text-sm mb-2">Checkpoint ${checkpoint.letter}</h3>
                <p class="text-xs text-gray-600 mb-1"><strong>Location:</strong> ${checkpoint.geofenceName}</p>
                <p class="text-xs text-gray-600 mb-1"><strong>Check-in:</strong> ${new Date(checkpoint.checkInTime).toLocaleTimeString()}</p>
                ${checkpoint.checkOutTime ? `<p class="text-xs text-gray-600 mb-1"><strong>Check-out:</strong> ${new Date(checkpoint.checkOutTime).toLocaleTimeString()}</p>` : ''}
                ${checkpoint.timeSpent ? `<p class="text-xs text-gray-600"><strong>Time spent:</strong> ${Math.floor(checkpoint.timeSpent / 60)}h ${checkpoint.timeSpent % 60}m</p>` : ''}
              </div>
            `
          });

          marker.addListener('click', () => {
            infoWindow.open(mapInstanceRef.current, marker);
          });

          markersRef.current.push(marker);
        });

        // Draw route line connecting checkpoints
        if (routeCoordinates.length > 1) {
          const routeLine = new window.google.maps.Polyline({
            path: routeCoordinates,
            geodesic: true,
            strokeColor: '#EF4444',
            strokeOpacity: 1.0,
            strokeWeight: 3,
            map: mapInstanceRef.current
          });

          // Add arrows to show direction
          const arrowSymbol = {
            path: window.google.maps.SymbolPath.FORWARD_CLOSED_ARROW,
            scale: 4,
            strokeColor: '#EF4444',
            fillColor: '#EF4444',
            fillOpacity: 1
          };

          routeLine.setOptions({
            icons: [
              {
                icon: arrowSymbol,
                offset: '50%'
              }
            ]
          });

          polylinesRef.current.push(routeLine);
        }

        // Fit map to show all checkpoints only if we have checkpoints
        const checkpointBounds = new window.google.maps.LatLngBounds();
        routeCoordinates.forEach(coord => {
          checkpointBounds.extend(coord);
        });
        
        // Use a timeout to prevent viewport flickering
        setTimeout(() => {
          if (mapInstanceRef.current) {
            mapInstanceRef.current.fitBounds(checkpointBounds);
          }
        }, 100);
      }

    } catch (error) {
      console.error('Error updating map markers:', error);
    }
  }, [isMapInitialized, checkpoints.length, assignedGeofences.length]);

  // Cleanup effect to prevent memory leaks
  useEffect(() => {
    return () => {
      // Clean up markers, circles, and polylines when component unmounts
      markersRef.current.forEach(marker => marker.setMap(null));
      circlesRef.current.forEach(circle => circle.setMap(null));
      polylinesRef.current.forEach(polyline => polyline.setMap(null));
    };
  }, []);

  if (mapError) {
    return (
      <div className="flex items-center justify-center h-96 bg-gray-100 rounded-lg">
        <div className="text-center">
          <p className="text-red-600 mb-2">Error loading map</p>
          <p className="text-sm text-gray-600">{mapError}</p>
        </div>
      </div>
    );
  }

  if (!isMapLoaded) {
    return (
      <div className="h-96">
        <Skeleton className="w-full h-full rounded-lg" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Map Container */}
      <div className="h-96 w-full rounded-lg overflow-hidden border">
        <div ref={mapRef} className="w-full h-full" />
      </div>

      {/* Checkpoint Legend */}
      {checkpoints.length > 0 && (
        <div className="bg-gray-50 p-4 rounded-lg">
          <h4 className="font-semibold text-sm mb-3">Today's Movement Path</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {checkpoints.map((checkpoint) => (
              <div key={checkpoint.id} className="flex items-center space-x-3 p-2 bg-white rounded border">
                <div className="w-6 h-6 bg-green-500 text-white rounded-full flex items-center justify-center text-xs font-bold">
                  {checkpoint.letter}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{checkpoint.geofenceName}</p>
                  <p className="text-xs text-gray-600">
                    {new Date(checkpoint.checkInTime).toLocaleTimeString()}
                    {checkpoint.checkOutTime && ` - ${new Date(checkpoint.checkOutTime).toLocaleTimeString()}`}
                  </p>
                  {checkpoint.timeSpent && (
                    <p className="text-xs text-green-600">
                      {Math.floor(checkpoint.timeSpent / 60)}h {checkpoint.timeSpent % 60}m
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* No Movement Message */}
      {checkpoints.length === 0 && (
        <div className="text-center py-8 text-gray-500">
          <MapPin className="h-12 w-12 mx-auto mb-3 text-gray-300" />
          <p className="text-sm">No geofence movements recorded today</p>
          <p className="text-xs text-gray-400 mt-1">Check in to a geofence to see your movement path</p>
        </div>
      )}
    </div>
  );
}
