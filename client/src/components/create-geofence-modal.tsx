import { useState, useEffect, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MapPin, X, Search, Loader2, Target, Circle, Square, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent } from "@/components/ui/card";
import { mappls } from 'mappls-web-maps';

interface CreateGeofenceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (geofence: any) => void;
  editData?: any;
}

interface MapMyIndiaLocation {
  placeName: string;
  placeAddress: string;
  latitude: string;
  longitude: string;
  city: string;
  state: string;
  pincode: string;
}

interface SearchResult {
  placeName: string;
  placeAddress: string;
  latitude: number;
  longitude: number;
  distance?: string;
  type?: string;
}

export function CreateGeofenceModal({ isOpen, onClose, onSave, editData }: CreateGeofenceModalProps) {
  const { toast } = useToast();
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const mapplsClassObject = useRef<any>(null);
  const markersRef = useRef<any[]>([]);
  const circleRef = useRef<any>(null);
  
  const [formData, setFormData] = useState({
    name: "",
    location: "",
    radius: "",
    latitude: "",
    longitude: "",
    geofenceType: "circle",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isGeolocating, setIsGeolocating] = useState(false);
  const [currentLocation, setCurrentLocation] = useState<{lat: number, lng: number} | null>(null);
  const [mapInitialized, setMapInitialized] = useState(false);

  // Get API key for REST APIs (can still use production key for geocoding even in sandbox)
  const apiKey = import.meta.env.VITE_MAPMYINDIA_KEY || 'vadjmjmcqxmkdoiafpzrkvoutogufyoertmy';

  // Initialize Mappls in Sandbox/Dev Mode
  const initializeMappls = async () => {
    if (!mapRef.current || mapInstanceRef.current) return;
    
    try {
      console.log('Initializing Mappls Web JS SDK in Sandbox Mode...');
      
      // Try NPM package first with sandbox mode
      try {
        await initializeMappls_NPM();
      } catch (npmError) {
        console.log('NPM package failed, trying sandbox script method:', npmError);
        await initializeMappls_Sandbox();
      }
      
    } catch (error) {
      console.error('Error initializing Mappls SDK:', error);
      toast({
        title: "Map Loading Error",
        description: "Failed to load Mappls Web JS SDK in sandbox mode",
        variant: "destructive"
      });
    }
  };

  // Method 1: Try NPM package with sandbox configuration
  const initializeMappls_NPM = async () => {
    console.log('Trying Mappls NPM package in sandbox mode...');
    
    // Create Mappls class instance
    mapplsClassObject.current = new mappls();
    
    // Load configuration for sandbox
    const loadObject = {
      map: true,
      version: '3.0',
      libraries: ['polydraw'],
      plugins: []
    };

    // Use sandbox token (Mappls provides this for dev/testing)
    const sandboxToken = 'sandbox';
    
    return new Promise<void>((resolve, reject) => {
      mapplsClassObject.current.initialize(
        sandboxToken,
        loadObject,
        () => {
          console.log('Mappls NPM SDK initialized successfully in sandbox mode');
          createMapplsMap();
          resolve();
        },
        (error: any) => {
          console.log('Mappls NPM sandbox initialization failed:', error);
          reject(error);
        }
      );
    });
  };

  // Method 2: Fallback to sandbox script loading
  const initializeMappls_Sandbox = async () => {
    console.log('Loading Mappls Sandbox Script...');
    
    return new Promise<void>((resolve, reject) => {
      // Check if already loaded
      if ((window as any).mappls || (window as any).MapmyIndia) {
        console.log('Mappls sandbox script already loaded');
        createMapplsScriptMap();
        resolve();
        return;
      }

      // Load sandbox script
      const script = document.createElement('script');
      script.src = 'https://apis.mappls.com/advancedmaps/v1/sandbox/map_sdk?v=3.0&layer=vector';
      script.async = true;
      
      script.onload = () => {
        console.log('Mappls sandbox script loaded successfully');
        setTimeout(() => {
          try {
            createMapplsScriptMap();
            resolve();
          } catch (error) {
            console.log('Sandbox script initialization failed:', error);
            reject(error);
          }
        }, 1000);
      };

      script.onerror = (error) => {
        console.error('Failed to load Mappls sandbox script:', error);
        reject(error);
      };

      document.head.appendChild(script);
    });
  };

  // Create the Mappls interactive map (NPM Package approach)
  const createMapplsMap = () => {
    if (!mapRef.current || !mapplsClassObject.current) return;

    try {
      console.log('Creating Mappls map with NPM package...');
      
      // Create map instance using official Mappls Web JS approach
      const map = mapplsClassObject.current.Map({
        id: mapRef.current,
        properties: {
          center: [28.7041, 77.1025], // Delhi coordinates
          zoomLevel: 12,
          zoomControl: true,
          location: true,
          fullscreenControl: true,
          traffic: false,
          search: false
        }
      });

      mapInstanceRef.current = map;
      setMapInitialized(true);
      
      console.log('Mappls NPM map created successfully');

      // Add click handler
      map.on('click', (e: any) => {
        console.log('Map clicked:', e);
        const lat = e.latlng ? e.latlng.lat : e.lat;
        const lng = e.latlng ? e.latlng.lng : e.lng;
        
        if (lat && lng) {
          handleMapClick(lat, lng);
        }
      });

      // Add drawing controls if polydraw is available
      if (mapplsClassObject.current.polydraw) {
        addPolydrawControls(map);
      }

      // Set existing location if editing
      if (editData && editData.latitude && editData.longitude) {
        const lat = parseFloat(editData.latitude.toString());
        const lng = parseFloat(editData.longitude.toString());
        
        addLocationMarker(lat, lng);
        map.setCenter([lat, lng]);
        map.setZoomLevel(15);
      }

    } catch (error) {
      console.error('Error creating Mappls NPM map:', error);
      throw error;
    }
  };

  // Create map using sandbox script approach (fallback)
  const createMapplsScriptMap = () => {
    if (!mapRef.current) return;

    try {
      console.log('Creating Mappls map with sandbox script...');
      
      // Get the global mappls object from sandbox script
      const mappls = (window as any).mappls || (window as any).MapmyIndia;
      
      if (!mappls || !mappls.Map) {
        throw new Error('Mappls sandbox script not available');
      }

      // Clear the map container
      mapRef.current.innerHTML = '';
      
      // Initialize Mappls map using sandbox script
      const map = new mappls.Map(mapRef.current, {
        center: { lat: 28.7041, lng: 77.1025 }, // Delhi
        zoomLevel: 12,
        search: false,
        zoomControl: true,
        location: false,
        fullscreenControl: true,
        traffic: false
      });

      mapInstanceRef.current = map;
      setMapInitialized(true);

      console.log('Mappls sandbox map created successfully');

      // Add click handler for location selection
      map.on('click', async (e: any) => {
        const lat = e.latlng ? e.latlng.lat : e.lat;
        const lng = e.latlng ? e.latlng.lng : e.lng;
        
        if (lat && lng) {
          await handleMapClick(lat, lng);
        }
      });

      // Add drawing controls if available
      if (mappls.Draw) {
        addScriptDrawingControls(map, mappls);
      }

      // Set existing location if editing
      if (editData && editData.latitude && editData.longitude) {
        const lat = parseFloat(editData.latitude.toString());
        const lng = parseFloat(editData.longitude.toString());
        
        addScriptLocationMarker(lat, lng, mappls);
        map.setCenter({ lat, lng });
        map.setZoomLevel(15);
      }

    } catch (error) {
      console.error('Error creating Mappls sandbox map:', error);
      throw error;
    }
  };

  // Add drawing controls for script-based approach
  const addScriptDrawingControls = (map: any, mappls: any) => {
    try {
      console.log('Adding Mappls sandbox drawing controls...');
      
      if (mappls.Draw) {
        const drawingManager = new mappls.Draw(map, {
          position: mappls.ControlPosition.TOP_RIGHT,
          drawingMode: {
            marker: true,
            circle: true,
            polygon: true,
            rectangle: false,
            polyline: false
          }
        });

        // Handle drawing events
        drawingManager.on('created', (e: any) => {
          console.log('Sandbox drawing created:', e);
          handleScriptDrawingCreated(e);
        });
      }
    } catch (error) {
      console.log('Could not add sandbox drawing controls:', error);
    }
  };

  // Handle script-based drawing events
  const handleScriptDrawingCreated = async (event: any) => {
    const { type, overlay } = event;
    
    let lat: number = 0;
    let lng: number = 0;
    let radius: number = 0;

    if (type === 'circle') {
      const center = overlay.getCenter();
      lat = center.lat;
      lng = center.lng;
      radius = overlay.getRadius();
      
      setFormData(prev => ({
        ...prev,
        geofenceType: "circle",
        radius: (radius / 1000).toFixed(2)
      }));
      
    } else if (type === 'polygon') {
      const bounds = overlay.getBounds();
      const center = bounds.getCenter();
      lat = center.lat;
      lng = center.lng;
      
      setFormData(prev => ({
        ...prev,
        geofenceType: "polygon",
        radius: ""
      }));
      
    } else if (type === 'marker') {
      const position = overlay.getPosition();
      lat = position.lat;
      lng = position.lng;
      
      setFormData(prev => ({
        ...prev,
        geofenceType: "circle",
        radius: "1.0"
      }));
    }

    if (lat !== 0 && lng !== 0) {
      await updateLocationFromCoords(lat, lng);
    }
  };

  // Add marker using script approach
  const addScriptLocationMarker = (lat: number, lng: number, mappls: any) => {
    if (mappls && mappls.Marker && mapInstanceRef.current) {
      // Remove existing markers
      markersRef.current.forEach(marker => {
        if (marker.remove) marker.remove();
      });
      markersRef.current = [];
      
      // Add new marker
      const marker = new mappls.Marker({
        map: mapInstanceRef.current,
        position: { lat, lng }
      });
      
      markersRef.current.push(marker);
      console.log('Sandbox marker added at:', lat, lng);
    }
  };

  // Add polydraw controls for drawing geofences
  const addPolydrawControls = (map: any) => {
    try {
      console.log('Adding Mappls polydraw controls...');
      
      const polydraw = mapplsClassObject.current.polydraw({
        map: map,
        fillColor: '#3b82f6',
        fillOpacity: 0.3,
        strokeColor: '#1e40af', 
        strokeOpacity: 0.8,
        strokeWeight: 2
      });

      // Handle drawing completion
      polydraw.on('drawn', (e: any) => {
        console.log('Drawing completed:', e);
        handlePolydrawCreated(e);
      });

    } catch (error) {
      console.log('Polydraw controls not available:', error);
    }
  };

  // Handle polydraw drawing events
  const handlePolydrawCreated = async (event: any) => {
    const { type, geometry, coordinates } = event;
    
    let lat: number = 0;
    let lng: number = 0; 
    let radius: number = 0;

    if (type === 'circle') {
      [lng, lat] = coordinates;
      radius = geometry.radius || 1000; // Default 1km
      
      setFormData(prev => ({
        ...prev,
        geofenceType: "circle",
        radius: (radius / 1000).toFixed(2)
      }));
      
    } else if (type === 'polygon') {
      // Calculate center of polygon
      const bounds = calculatePolygonBounds(coordinates[0]);
      lat = (bounds.north + bounds.south) / 2;
      lng = (bounds.east + bounds.west) / 2;
      
      setFormData(prev => ({
        ...prev,
        geofenceType: "polygon",
        radius: ""
      }));
    }

    if (lat !== 0 && lng !== 0) {
      await updateLocationFromCoords(lat, lng);
    }
  };

  // Calculate polygon bounds
  const calculatePolygonBounds = (coords: number[][]) => {
    let north = -90, south = 90, east = -180, west = 180;
    
    coords.forEach(([lng, lat]) => {
      north = Math.max(north, lat);
      south = Math.min(south, lat);
      east = Math.max(east, lng);
      west = Math.min(west, lng);
    });
    
    return { north, south, east, west };
  };

  // Handle map clicks
  const handleMapClick = async (lat: number, lng: number) => {
    console.log('Map clicked:', lat, lng);
    
    // Add marker at clicked location
    addLocationMarker(lat, lng);
    
    // Update form data
    await updateLocationFromCoords(lat, lng);
    
    // Set default geofence type and radius
    setFormData(prev => ({
      ...prev,
      geofenceType: "circle",
      radius: prev.radius || "1.0"
    }));
  };

  // Add location marker to Mappls map
  const addLocationMarker = (lat: number, lng: number) => {
    if (mapplsClassObject.current && mapInstanceRef.current) {
      try {
        // Remove existing markers
        markersRef.current.forEach(marker => {
          if (marker.remove) marker.remove();
        });
        markersRef.current = [];
        
        // Add new marker using Mappls Web JS approach
        const marker = mapplsClassObject.current.marker({
          map: mapInstanceRef.current,
          position: [lat, lng],
          icon_url: 'https://apis.mappls.com/map_v3/1.png',
          width: 35,
          height: 35
        });
        
        markersRef.current.push(marker);
        console.log('Mappls marker added at:', lat, lng);
        
      } catch (error) {
        console.log('Error adding marker:', error);
      }
    }
  };

  // Handle drawing creation
  const handleDrawingCreated = async (type: string, layer: any) => {
    let lat: number = 0;
    let lng: number = 0;
    let radius: number = 0;
    let geofenceType: "circle" | "polygon" = "circle";

    if (type === 'circle') {
      const center = layer.getLatLng();
      lat = center.lat;
      lng = center.lng;
      radius = Math.round(layer.getRadius()); // meters
      geofenceType = "circle";
      
      setFormData(prev => ({
        ...prev,
        geofenceType: "circle",
        radius: (radius / 1000).toFixed(2) // Convert to km
      }));
      
    } else if (type === 'polygon') {
      const bounds = layer.getBounds();
      const center = bounds.getCenter();
      lat = center.lat;
      lng = center.lng;
      geofenceType = "polygon";
      
      setFormData(prev => ({
        ...prev,
        geofenceType: "polygon",
        radius: "" // No radius for polygons
      }));
      
    } else if (type === 'marker') {
      const position = layer.getLatLng();
      lat = position.lat;
      lng = position.lng;
      
      // Set default radius for marker-based geofence
      setFormData(prev => ({
        ...prev,
        geofenceType: "circle",
        radius: "1.0" // 1km default
      }));
    }

    if (lat !== 0 && lng !== 0) {
      await updateLocationFromCoords(lat, lng);
    }
  };

  // Update form with coordinates and reverse geocoded address
  const updateLocationFromCoords = async (lat: number, lng: number) => {
    const address = await reverseGeocode(lat, lng);
    
    setFormData(prev => ({
      ...prev,
      location: address || `Location ${lat.toFixed(4)}, ${lng.toFixed(4)}`,
      latitude: `${lat.toFixed(6)}° ${lat >= 0 ? 'N' : 'S'}`,
      longitude: `${lng.toFixed(6)}° ${lng >= 0 ? 'E' : 'W'}`,
    }));
  };

  // Clear all drawings and markers
  const clearDrawings = () => {
    // Remove Mappls markers
    markersRef.current.forEach(marker => {
      if (marker.remove) marker.remove();
    });
    markersRef.current = [];
    
    // Clear circles
    if (circleRef.current && circleRef.current.remove) {
      circleRef.current.remove();
      circleRef.current = null;
    }
    
    // Clear form data
    setFormData(prev => ({
      ...prev,
      location: "",
      latitude: "",
      longitude: "",
      radius: ""
    }));
    
    console.log('Cleared all map drawings and markers');
  };

  // Initialize Mappls SDK when modal opens
  useEffect(() => {
    if (isOpen && !mapInstanceRef.current) {
      setTimeout(() => initializeMappls(), 100);
    }
    
    // Cleanup on close
    if (!isOpen && mapInstanceRef.current) {
      try {
        if (mapInstanceRef.current.remove) {
          mapInstanceRef.current.remove();
        }
        mapInstanceRef.current = null;
        markersRef.current = [];
        circleRef.current = null;
        mapplsClassObject.current = null;
        setMapInitialized(false);
      } catch (error) {
        console.log('Error cleaning up map:', error);
      }
    }
  }, [isOpen]);

  useEffect(() => {
    if (editData) {
      setFormData({
        name: editData.name || "",
        location: editData.location || "",
        radius: editData.radius?.toString() || "",
        latitude: editData.latitude || "",
        longitude: editData.longitude || "",
        geofenceType: editData.geofenceType || "circle",
      });
    } else {
      setFormData({
        name: "",
        location: "",
        radius: "",
        latitude: "",
        longitude: "",
        geofenceType: "circle",
      });
    }
    setErrors({});
    setSearchQuery("");
    setSearchResults([]);
  }, [editData, isOpen]);

  // MapMyIndia REST API - Geocoding (Address to Coordinates)
  const geocodeAddress = async (address: string): Promise<MapMyIndiaLocation | null> => {
    try {
      const response = await fetch(
        `https://apis.mappls.com/advancedmaps/v1/${apiKey}/geocode?address=${encodeURIComponent(address)}`
      );
      
      if (response.ok) {
        const data = await response.json();
        if (data.copResults && data.copResults.length > 0) {
          const result = data.copResults[0];
          return {
            placeName: result.formattedAddress || address,
            placeAddress: result.formattedAddress || address,
            latitude: result.lat || result.latitude,
            longitude: result.lng || result.longitude,
            city: result.city || "",
            state: result.state || "",
            pincode: result.pincode || ""
          };
        }
      }
      return null;
    } catch (error) {
      console.error('Geocoding error:', error);
      return null;
    }
  };

  // Check if coordinates are within India's boundaries
  const isWithinIndia = (lat: number, lng: number): boolean => {
    // India's geographical boundaries (approximate)
    const minLat = 6.4;   // Southernmost point (near Tamil Nadu)
    const maxLat = 37.6;  // Northernmost point (Ladakh)
    const minLng = 68.7;  // Westernmost point (Gujarat)
    const maxLng = 97.25; // Easternmost point (Arunachal Pradesh)
    
    return lat >= minLat && lat <= maxLat && lng >= minLng && lng <= maxLng;
  };

  // MapMyIndia REST API - Reverse Geocoding (Coordinates to Address)
  const reverseGeocode = async (lat: number, lng: number): Promise<string> => {
    try {
      const response = await fetch(
        `https://apis.mappls.com/advancedmaps/v1/${apiKey}/rev_geocode?lat=${lat}&lng=${lng}`
      );
      
      if (response.ok) {
        const data = await response.json();
        if (data.results && data.results.length > 0) {
          const result = data.results[0];
          return result.formatted_address || result.area || result.city || `${lat}, ${lng}`;
        }
      }
      return `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
    } catch (error) {
      console.error('Reverse geocoding error:', error);
      return `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
    }
  };

  // MapMyIndia REST API - Autosuggest/Search
  const searchAddress = async (query: string): Promise<SearchResult[]> => {
    if (!query.trim()) return [];
    
    try {
      // Try autosuggest API first with country restriction
      const response = await fetch(
        `https://atlas.mappls.com/api/places/search/json?query=${encodeURIComponent(query)}&region=IND`,
        {
          headers: {
            'Authorization': `Bearer ${apiKey}`,
          }
        }
      );

      if (response.ok) {
        const data = await response.json();
        if (data.suggestedLocations && Array.isArray(data.suggestedLocations)) {
          // Filter results to only include locations within India - check both coordinates and address
          const indiaResults = data.suggestedLocations
            .map((item: any) => ({
              placeName: item.placeName || item.keyword,
              placeAddress: item.placeAddress || item.keyword,
              latitude: parseFloat(item.latitude || 0),
              longitude: parseFloat(item.longitude || 0),
              type: item.type || 'location'
            }))
            .filter((item: any) => {
              const isInIndiaCoords = isWithinIndia(item.latitude, item.longitude);
              const address = (item.placeAddress || '').toLowerCase();
              const isInIndiaAddress = address.includes('india') || 
                                     address.includes('bharath') ||
                                     address.includes('bharat');
              return isInIndiaCoords || isInIndiaAddress;
            })
            .slice(0, 5);
          
          return indiaResults;
        }
      }

      // Fallback to geocoding if autosuggest fails
      const geocodeResult = await geocodeAddress(query);
      if (geocodeResult) {
        return [{
          placeName: geocodeResult.placeName,
          placeAddress: geocodeResult.placeAddress,
          latitude: parseFloat(geocodeResult.latitude),
          longitude: parseFloat(geocodeResult.longitude),
          type: 'geocoded'
        }];
      }

      return [];
    } catch (error) {
      console.error('Search error:', error);
      return [];
    }
  };

  const handleAddressSearch = async () => {
    if (!searchQuery.trim()) {
      toast({
        title: "Search Required",
        description: "Please enter a location to search",
        variant: "destructive"
      });
      return;
    }

    if (!apiKey) {
      toast({
        title: "API Key Missing",
        description: "MapMyIndia API key is not configured",
        variant: "destructive"
      });
      return;
    }

    setIsSearching(true);
    try {
      const results = await searchAddress(searchQuery);
      setSearchResults(results);
      
      if (results.length === 0) {
        toast({
          title: "No Results Found",
          description: "Try searching with a different address or location name",
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error('Search error:', error);
      toast({
        title: "Search Failed",
        description: "Unable to search locations. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsSearching(false);
    }
  };

  const handleSelectSearchResult = async (result: SearchResult) => {
    const address = await reverseGeocode(result.latitude, result.longitude);
    
    setFormData(prev => ({
      ...prev,
      location: result.placeName || address,
      latitude: `${result.latitude.toFixed(6)}° ${result.latitude >= 0 ? 'N' : 'S'}`,
      longitude: `${result.longitude.toFixed(6)}° ${result.longitude >= 0 ? 'E' : 'W'}`,
    }));
    
    setSearchQuery("");
    setSearchResults([]);
    
    toast({
      title: "Location Selected",
      description: `Selected: ${result.placeName}`,
    });
  };

  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      toast({
        title: "GPS Not Supported",
        description: "Your browser doesn't support GPS location. Please use search or enter coordinates manually.",
        variant: "destructive"
      });
      return;
    }

    setIsGeolocating(true);
    
    // Enhanced geolocation options for better consistency
    const options = {
      enableHighAccuracy: true,
      timeout: 15000, // 15 seconds timeout
      maximumAge: 30000 // Use cached location if less than 30 seconds old
    };

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const { latitude, longitude, accuracy } = position.coords;
          
          // Check if the detected location is within India
          if (!isWithinIndia(latitude, longitude)) {
            setIsGeolocating(false);
            toast({
              title: "Location Outside India",
              description: "Geofences can only be created within India. Please search for a location in India or use the map to select a valid location.",
              variant: "destructive"
            });
            return;
          }
          
          setCurrentLocation({ lat: latitude, lng: longitude });
          
          // Get address for the coordinates
          const address = await reverseGeocode(latitude, longitude);
          
          setFormData(prev => ({
            ...prev,
            location: address,
            latitude: `${latitude.toFixed(6)}° ${latitude >= 0 ? 'N' : 'S'}`,
            longitude: `${longitude.toFixed(6)}° ${longitude >= 0 ? 'E' : 'W'}`,
          }));
          
          setIsGeolocating(false);
          toast({
            title: "Location Found",
            description: `Current location set with ${Math.round(accuracy)}m accuracy`,
          });
        } catch (error) {
          console.error('Error processing location:', error);
          setIsGeolocating(false);
          toast({
            title: "Location Processing Error",
            description: "Got location but couldn't process it. Please try again.",
            variant: "destructive"
          });
        }
      },
      (error) => {
        setIsGeolocating(false);
        
        let title = "Location Error";
        let description = "";
        
        switch (error.code) {
          case error.PERMISSION_DENIED:
            title = "Location Permission Denied";
            description = "Please allow location access in your browser settings and refresh the page. You can also use search or enter coordinates manually.";
            break;
          case error.POSITION_UNAVAILABLE:
            title = "Location Unavailable";
            description = "Unable to determine your location. Check your internet connection or try using search instead.";
            break;
          case error.TIMEOUT:
            title = "Location Timeout";
            description = "Location request took too long. Please try again or use search to find your location.";
            break;
          default:
            title = "Location Error";
            description = "Unable to get your location. Please use search or enter coordinates manually.";
        }
        
        console.error('Geolocation error:', error.message, 'Code:', error.code);
        toast({
          title,
          description,
          variant: "destructive"
        });
      },
      options
    );
  };

  // Manual coordinate entry
  const handleCoordinateChange = async (field: 'latitude' | 'longitude', value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    
    // Auto-update location name when both coordinates are valid
    if (formData.latitude && formData.longitude && value) {
      const latStr = field === 'latitude' ? value : formData.latitude;
      const lngStr = field === 'longitude' ? value : formData.longitude;
      
      const lat = parseFloat(latStr.replace(/°\s*[NS]/, ''));
      const lng = parseFloat(lngStr.replace(/°\s*[EW]/, ''));
      
      if (!isNaN(lat) && !isNaN(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
        try {
          const address = await reverseGeocode(lat, lng);
          setFormData(prev => ({ ...prev, location: address }));
        } catch (error) {
          console.error('Error updating location:', error);
        }
      }
    }
  };

  // Validation functions
  const validateName = (name: string) => {
    if (!name.trim()) return "Geo Fence Name is required";
    if (name.length < 3 || name.length > 50) return "Name must be 3-50 characters";
    if (!/^[a-zA-Z0-9\s\-]+$/.test(name)) return "Only letters, numbers, spaces, and hyphens allowed";
    return "";
  };

  const validateLocation = (location: string) => {
    if (!location.trim()) return "Location is required";
    return "";
  };

  const validateRadius = (radius: string) => {
    if (!radius.trim()) return "Radius is required";
    const numRadius = parseFloat(radius);
    if (isNaN(numRadius) || numRadius <= 0) return "Radius must be a positive number";
    if (numRadius > 50) return "Radius cannot exceed 50 km";
    return "";
  };

  const validateCoordinates = (lat: string, lng: string) => {
    const latNum = parseFloat(lat.replace(/°\s*[NS]/, ''));
    const lngNum = parseFloat(lng.replace(/°\s*[EW]/, ''));
    
    if (isNaN(latNum) || Math.abs(latNum) > 90) return "Invalid latitude";
    if (isNaN(lngNum) || Math.abs(lngNum) > 180) return "Invalid longitude";
    return "";
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    
    // Clear error for this field
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: "" }));
    }
  };

  const handleClear = () => {
    if (editData) {
      setFormData({
        name: editData.name || "",
        location: editData.location || "",
        radius: editData.radius?.toString() || "",
        latitude: editData.latitude || "",
        longitude: editData.longitude || "",
        geofenceType: editData.geofenceType || "circle",
      });
    } else {
      setFormData({
        name: "",
        location: "",
        radius: "",
        latitude: "",
        longitude: "",
        geofenceType: "circle",
      });
    }
    setErrors({});
    setSearchQuery("");
    setSearchResults([]);
    setCurrentLocation(null);
  };

  const handleSave = async () => {
    const newErrors: Record<string, string> = {};
    
    // Validate all fields
    newErrors.name = validateName(formData.name);
    newErrors.location = validateLocation(formData.location);
    if (formData.geofenceType === 'circle') {
      newErrors.radius = validateRadius(formData.radius);
    }
    
    const coordError = validateCoordinates(formData.latitude, formData.longitude);
    if (coordError) {
      newErrors.coordinates = coordError;
    }

    // Remove empty errors
    Object.keys(newErrors).forEach(key => {
      if (!newErrors[key]) delete newErrors[key];
    });

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      toast({
        title: "Validation Error",
        description: "Please fix the errors before saving",
        variant: "destructive"
      });
      return;
    }

    setIsSearching(true); // Reuse loading state for save operation

    try {
      // Create geofence API payload based on schema
      const lat = parseFloat(formData.latitude.replace(/°\s*[NS]/, ''));
      const lng = parseFloat(formData.longitude.replace(/°\s*[EW]/, ''));
      
      const geofencePayload = {
        name: formData.name.trim(),
        latitude: lat.toString(), // Schema expects decimal as string
        longitude: lng.toString(),
        geofenceType: formData.geofenceType as "circle" | "polygon",
        isActive: true,
        // Include required JSONB fields with defaults
        assignedEmployeeIds: [],
        attributeConditions: [],
        manualOverrides: { added: [], removed: [] },
        isDraft: false,
        ...(formData.geofenceType === 'circle' && formData.radius && {
          radius: Math.round(parseFloat(formData.radius) * 1000) // Convert km to meters
        }),
        ...(formData.geofenceType === 'polygon' && {
          polygonCoordinates: [
            { lat, lng },
            // For now, create a simple square polygon around the point
            { lat: lat + 0.001, lng },
            { lat: lat + 0.001, lng: lng + 0.001 },
            { lat, lng: lng + 0.001 }
          ]
        })
      };

      console.log('Creating geofence with payload:', geofencePayload);

      // Call the actual API endpoint
      const endpoint = editData ? `/api/geofence-locations/${editData.id}` : '/api/geofence-locations';
      const method = editData ? 'PATCH' : 'POST';

      const response = await fetch(endpoint, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(geofencePayload),
        credentials: 'include' // Include cookies for JWT authentication
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: 'Unknown error' }));
        throw new Error(errorData.message || `Failed to ${editData ? 'update' : 'create'} geofence`);
      }

      const result = await response.json();
      console.log('Geofence API response:', result);

      // Call the parent component's onSave callback
      onSave(result);
      onClose();
      
      toast({
        title: editData ? "Geo Fence Updated" : "Geo Fence Created",
        description: `${formData.name} has been ${editData ? 'updated' : 'created'} successfully`,
      });

    } catch (error: any) {
      console.error('Error saving geofence:', error);
      
      toast({
        title: "Save Failed",
        description: error.message || "Failed to save geofence. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader className="flex flex-row items-center justify-between">
          <DialogTitle className="text-xl sm:text-2xl font-semibold text-gray-900">
            {editData ? 'Edit Geo Fence' : 'Create Geo Fence'}
          </DialogTitle>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="p-2 hover:bg-gray-100"
          >
            <X className="h-4 w-4" />
          </Button>
        </DialogHeader>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6 mt-4">
          {/* Left Column - Form Fields */}
          <div className="lg:col-span-1 space-y-4 sm:space-y-6">
            
            {/* Geofence Type */}
            <div>
              <Label htmlFor="geofenceType" className="text-xs sm:text-sm font-medium text-gray-500">
                Geofence Type
              </Label>
              <Select 
                value={formData.geofenceType} 
                onValueChange={(value) => handleInputChange("geofenceType", value)}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="circle">
                    <div className="flex items-center gap-2">
                      <Circle className="w-4 h-4" />
                      Circle
                    </div>
                  </SelectItem>
                  <SelectItem value="polygon">
                    <div className="flex items-center gap-2">
                      <Target className="w-4 h-4" />
                      Polygon (Manual Entry)
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Geo Fence Name */}
            <div>
              <Label htmlFor="name" className="text-xs sm:text-sm font-medium text-gray-500">
                Geo Fence Name
              </Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => handleInputChange("name", e.target.value)}
                placeholder="e.g., Bangalore Office Main"
                className={`mt-1 ${errors.name ? 'border-red-500' : ''}`}
              />
              {errors.name && (
                <p className="text-red-500 text-xs sm:text-sm mt-1">{errors.name}</p>
              )}
            </div>

            {/* Address Search */}
            <div>
              <Label htmlFor="search" className="text-xs sm:text-sm font-medium text-gray-500">
                Search Location (MapMyIndia REST API)
              </Label>
              <div className="flex gap-2 mt-1">
                <Input
                  id="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search for Delhi, Mumbai, Bangalore..."
                  className="flex-1"
                  onKeyPress={(e) => e.key === 'Enter' && handleAddressSearch()}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleAddressSearch}
                  disabled={isSearching || !apiKey}
                  className="px-3"
                >
                  {isSearching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleLocateMe}
                  disabled={isGeolocating}
                  className="px-3"
                >
                  {isGeolocating ? <Loader2 className="w-4 h-4 animate-spin" /> : <MapPin className="w-4 h-4" />}
                </Button>
              </div>
              
              {/* Search Results */}
              {searchResults.length > 0 && (
                <div className="mt-2 max-h-48 overflow-y-auto border border-gray-200 rounded-md bg-white shadow-sm">
                  {searchResults.map((result, index) => (
                    <div
                      key={index}
                      className="p-3 hover:bg-gray-50 cursor-pointer border-b last:border-b-0"
                      onClick={() => handleSelectSearchResult(result)}
                    >
                      <div className="text-sm font-medium text-gray-900">{result.placeName}</div>
                      <div className="text-xs text-gray-500 mt-1">{result.placeAddress}</div>
                      <div className="text-xs text-blue-600 mt-1">
                        {result.latitude.toFixed(6)}, {result.longitude.toFixed(6)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
              
              {!apiKey && (
                <p className="text-amber-600 text-xs mt-2">⚠️ MapMyIndia API key not configured</p>
              )}
            </div>

            {/* Location Name */}
            <div>
              <Label htmlFor="location" className="text-xs sm:text-sm font-medium text-gray-500">
                Location Name
              </Label>
              <Input
                id="location"
                value={formData.location}
                onChange={(e) => handleInputChange("location", e.target.value)}
                placeholder="e.g., Brigade Road, Bangalore"
                className={`mt-1 ${errors.location ? 'border-red-500' : ''}`}
              />
              {errors.location && (
                <p className="text-red-500 text-xs sm:text-sm mt-1">{errors.location}</p>
              )}
            </div>

            {/* Coordinates */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="latitude" className="text-xs sm:text-sm font-medium text-gray-500">
                  Latitude
                </Label>
                <Input
                  id="latitude"
                  value={formData.latitude}
                  onChange={(e) => handleCoordinateChange('latitude', e.target.value)}
                  placeholder="e.g., 12.9716° N"
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="longitude" className="text-xs sm:text-sm font-medium text-gray-500">
                  Longitude
                </Label>
                <Input
                  id="longitude"
                  value={formData.longitude}
                  onChange={(e) => handleCoordinateChange('longitude', e.target.value)}
                  placeholder="e.g., 77.5946° E"
                  className="mt-1"
                />
              </div>
            </div>
            {errors.coordinates && (
              <p className="text-red-500 text-xs sm:text-sm mt-1">{errors.coordinates}</p>
            )}

            {/* Radius (for Circle type) */}
            {formData.geofenceType === "circle" && (
              <div>
                <Label htmlFor="radius" className="text-xs sm:text-sm font-medium text-gray-500">
                  Radius (km)
                </Label>
                <Input
                  id="radius"
                  type="number"
                  step="0.1"
                  min="0.1"
                  max="50"
                  value={formData.radius}
                  onChange={(e) => handleInputChange("radius", e.target.value)}
                  placeholder="e.g., 2.5"
                  className={`mt-1 ${errors.radius ? 'border-red-500' : ''}`}
                />
                {errors.radius && (
                  <p className="text-red-500 text-xs sm:text-sm mt-1">{errors.radius}</p>
                )}
              </div>
            )}
          </div>

          {/* Center Column - Interactive Map */}
          <div className="lg:col-span-1 space-y-4">
            <div>
              <Label className="text-xs sm:text-sm font-medium text-gray-500 mb-2 block">
                MapMyIndia Interactive Map
              </Label>
              <Card>
                <CardContent className="p-0">
                  <div 
                    ref={mapRef}
                    className="w-full h-80 lg:h-96 rounded-lg bg-gray-100 flex items-center justify-center"
                    style={{ minHeight: '320px' }}
                  >
                    {!mapInitialized && (
                      <div className="text-center text-gray-500">
                        <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2" />
                        <p className="text-sm">Loading MapMyIndia SDK...</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
              
              {/* Map Controls */}
              <div className="flex gap-2 mt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={clearDrawings}
                  className="flex items-center gap-1"
                >
                  <Trash2 className="w-3 h-3" />
                  Clear
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleLocateMe}
                  disabled={isGeolocating}
                  className="flex items-center gap-1"
                >
                  {isGeolocating ? <Loader2 className="w-3 h-3 animate-spin" /> : <MapPin className="w-3 h-3" />}
                  GPS
                </Button>
              </div>
            </div>

            {/* Instructions */}
            <Card className="bg-blue-50 border-blue-200">
              <CardContent className="p-3">
                <h3 className="text-xs font-semibold text-blue-900 mb-2">MapMyIndia SDK Instructions</h3>
                <ul className="text-xs text-blue-700 space-y-1">
                  <li>🎯 <strong>Click</strong> anywhere on map to set location</li>
                  <li>⭕ <strong>Drawing tools</strong> appear in top-right corner</li>
                  <li>🔍 <strong>Search</strong> locations using MapMyIndia geocoding</li>
                  <li>📍 <strong>GPS</strong> button to use your current location</li>
                  <li>🗺️ <strong>MapMyIndia tiles</strong> with India-specific mapping</li>
                </ul>
                
                {mapInitialized && (
                  <div className="mt-2 text-xs text-green-700 font-medium">
                    ✅ SDK loaded successfully
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Right Column - Info & Preview */}
          <div className="lg:col-span-1 space-y-4">
            {/* MapMyIndia REST API Info */}
            <Card>
              <CardContent className="p-4">
                <h3 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-blue-600" />
                  MapMyIndia REST API Integration
                </h3>
                <div className="space-y-2 text-xs text-gray-600">
                  <div className="flex justify-between">
                    <span>API Status:</span>
                    <span className={apiKey ? "text-green-600" : "text-red-600"}>
                      {apiKey ? "✅ Connected" : "❌ Not Configured"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Services:</span>
                    <span>Geocoding, Search, Reverse Geocoding</span>
                  </div>
                  {currentLocation && (
                    <div className="flex justify-between">
                      <span>Current GPS:</span>
                      <span className="text-blue-600">
                        {currentLocation.lat.toFixed(4)}, {currentLocation.lng.toFixed(4)}
                      </span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Geofence Preview */}
            {formData.latitude && formData.longitude && formData.radius && (
              <Card>
                <CardContent className="p-4">
                  <h3 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
                    <Circle className="w-4 h-4 text-blue-600" />
                    Geofence Preview
                  </h3>
                  <div className="space-y-2 text-xs text-gray-600">
                    <div><strong>Name:</strong> {formData.name || "Unnamed"}</div>
                    <div><strong>Location:</strong> {formData.location || "No location set"}</div>
                    <div><strong>Type:</strong> {formData.geofenceType}</div>
                    <div><strong>Center:</strong> {formData.latitude}, {formData.longitude}</div>
                    {formData.geofenceType === "circle" && (
                      <div><strong>Radius:</strong> {formData.radius} km</div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Instructions */}
            <Card>
              <CardContent className="p-4">
                <h3 className="text-sm font-semibold text-gray-900 mb-3">Quick Instructions</h3>
                <ol className="text-xs text-gray-600 space-y-1 list-decimal list-inside">
                  <li>Search for a location or use "Locate Me" button</li>
                  <li>Enter a meaningful geofence name</li>
                  <li>Set radius for circular geofences</li>
                  <li>Coordinates are auto-filled from search results</li>
                  <li>Click Save to create the geofence</li>
                </ol>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row justify-end gap-3 mt-6 pt-4 border-t">
          <Button
            variant="outline"
            onClick={handleClear}
            className="w-full sm:w-auto"
          >
            Clear
          </Button>
          <Button
            variant="outline"
            onClick={onClose}
            className="w-full sm:w-auto"
          >
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            disabled={isSearching}
            className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700"
          >
            {isSearching ? (
              <div className="flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                {editData ? 'Updating...' : 'Creating...'}
              </div>
            ) : (
              editData ? 'Update Geo Fence' : 'Create Geo Fence'
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}