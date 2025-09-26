import React, { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { Pagination, PaginationContent, PaginationEllipsis, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from '@/components/ui/pagination';
import { Badge } from '@/components/ui/badge';
import { MapPin, Trash2, Edit, Crosshair, Search, Plus, Loader2, Filter, CalendarIcon, X, CheckCircle2, AlertCircle, Globe } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';
import { GeofenceEmployeeAssignment } from '@/components/GeofenceEmployeeAssignment';
import { format, subDays } from 'date-fns';
import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { useEmployees } from '@/hooks/useEmployees';

// Define types
type FormData = {
  name: string;
  searchLocation: string;
  latitude: string;
  longitude: string;
  radius: string;
};

type ApiLogEntry = {
  id: number;
  timestamp: string;
  type: string;
  endpoint: string;
  status: 'success' | 'error' | 'info' | string;
  details: string;
};

type ApiLogsResponse = {
  items: {
    id: number;
    createdAt: string;
    type: string;
    endpoint: string;
    status: string;
    details?: string;
  }[];
  total: number;
  page: number;
  pageSize: number;
};

export function GeoFenceManager() {
  const { toast } = useToast();
  const { getAuthHeaders, orgAuth } = useAuth();
  
  // Fetch employee data for count calculations
  const employeeData = useEmployees();
  const mapRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<any>(null);
  const googleMapsRef = useRef<any>(null);
  const markersRef = useRef<any[]>([]);
  const circlesRef = useRef<any[]>([]);
  const currentMarkerRef = useRef<any>(null);
  const currentCircleRef = useRef<any>(null);
  const autocompleteServiceRef = useRef<any>(null);
  const placesServiceRef = useRef<any>(null);
  const geocoderRef = useRef<any>(null);
  
  // Form state
  const [formData, setFormData] = useState<FormData>({
    name: '',
    searchLocation: '',
    latitude: '',
    longitude: '',
    radius: '', // No default value
  });
  
  // Employee assignment state
  const [selectedEmployees, setSelectedEmployees] = useState<Set<string>>(new Set());
  const [attributeConditions, setAttributeConditions] = useState<{id: string; attributeType: string; attributeValue: string}[]>([
    { id: '1', attributeType: '', attributeValue: '' }
  ]);
  const [manualOverrides, setManualOverrides] = useState<{added: Set<string>; removed: Set<string>}>({
    added: new Set(),
    removed: new Set()
  });
  
  // App state
  const [geofences, setGeofences] = useState<any[]>([]);
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [isGettingLocation, setIsGettingLocation] = useState(false);
  const [editingGeofence, setEditingGeofence] = useState<any | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);
  
  // Multi-step modal state
  const [currentStep, setCurrentStep] = useState(1);
  const [isDraft, setIsDraft] = useState(false);
  
  // Delete confirmation modal state
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [geofenceToDelete, setGeofenceToDelete] = useState<any | null>(null);
  
  // API logging state
  const [apiLogs, setApiLogs] = useState<ApiLogEntry[]>([]);
  const [apiLogsResponse, setApiLogsResponse] = useState<ApiLogsResponse | null>(null);
  
  // Pagination and filtering state for API logs
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [dateRange, setDateRange] = useState({
    from: subDays(new Date(), 7),
    to: new Date(),
  });
  const [selectedType, setSelectedType] = useState("all");
  const [selectedEndpoint, setSelectedEndpoint] = useState("all");
  
  // Google Maps API key
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
  
  // Log API calls (both frontend and backend)
  const logApiCall = async (type: string, endpoint: string, status: string, details = '', response: any = null) => {
    const logEntry = {
      id: Date.now() + Math.random(),
      timestamp: new Date().toLocaleTimeString(),
      type,
      endpoint,
      status,
      details
    };
    
    // Update frontend state immediately for real-time feedback
    setApiLogs(prev => [logEntry, ...prev.slice(0, 99)]); // Keep last 100 logs
    
    // Save to backend with full date - only for success/error status
    if (status.toLowerCase() === 'success' || status.toLowerCase() === 'error' || status.toLowerCase() === 'info') {
      try {

        await fetch('/api/map-api-logs', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...getAuthHeaders()
          },
          credentials: 'include',
          body: JSON.stringify({
            type, // Now using correct "type" column after schema sync
            endpoint,
            status: status.toLowerCase(), // Ensure lowercase for backend validation
            details,
            response: response ? JSON.stringify(response) : null
          })
        });
        
        // Refresh the full log history from backend after saving
        // This ensures we see the persistent logs with proper timestamps
        setTimeout(() => {
          fetchApiLogs();
        }, 500); // Small delay to ensure backend has processed the new log
        
      } catch (error) {
        console.error('Failed to save API log to backend:', error);
      }
    }
  };

  // Organization ID now comes from JWT token via backend auth

  // Build query parameters for API logs
  const buildQueryParams = () => {
    const params = new URLSearchParams({
      page: currentPage.toString(),
      pageSize: pageSize.toString(),
    });

    if (dateRange.from) {
      params.append('dateFrom', dateRange.from.toISOString().split('T')[0]);
    }
    if (dateRange.to) {
      params.append('dateTo', dateRange.to.toISOString().split('T')[0]);
    }
    if (selectedType && selectedType !== "all") {
      params.append('type', selectedType);
    }
    if (selectedEndpoint && selectedEndpoint !== "all") {
      params.append('endpoint', selectedEndpoint);
    }

    return params.toString();
  };

  // Fetch API logs from backend with pagination and filtering
  const fetchApiLogs = async () => {
    try {
      const response = await fetch(`/api/map-api-logs?${buildQueryParams()}`, {
        headers: getAuthHeaders(),
        credentials: 'include'
      });
      if (response.ok) {
        const result = await response.json();
        
        // Format logs for display
        const formattedLogs = result.items ? result.items.map(log => ({
          id: log.id,
          timestamp: new Date(log.createdAt).toLocaleString(),
          type: log.type,
          endpoint: log.endpoint,
          status: log.status,
          details: log.details || ''
        })) : [];
        
        setApiLogs(formattedLogs);
        setApiLogsResponse(result); // Store full response for pagination
      }
    } catch (error) {
      console.error('Error fetching API logs:', error);
    }
  };

  // Add handlers for pagination and filtering
  const handlePageChange = (page: any) => {
    setCurrentPage(page);
  };

  const handleFilterChange = () => {
    setCurrentPage(1); // Reset to first page when filters change
  };

  const clearFilters = () => {
    setDateRange({
      from: subDays(new Date(), 7),
      to: new Date(),
    });
    setSelectedType("all");
    setSelectedEndpoint("all");
    setCurrentPage(1);
  };

  // Fetch filter options using React Query
  const { data: filters } = useQuery({
    queryKey: ["/api/map-api-logs/filters"],
    queryFn: async () => {
      const response = await fetch(`/api/map-api-logs/filters`, {
        headers: getAuthHeaders(),
        credentials: 'include'
      });
      if (!response.ok) {
        throw new Error('Failed to fetch filters');
      }
      return response.json();
    },
  });

  // Refetch API logs when pagination or filters change
  useEffect(() => {
    fetchApiLogs();
  }, [currentPage, pageSize, selectedType, selectedEndpoint, dateRange]);

  // Initialize map on component mount
  useEffect(() => {
    // Fetch existing geofences first
    fetchGeofences();
    // Fetch API logs history
    fetchApiLogs();
  }, []);

  // Initialize map when modal opens
  useEffect(() => {
    console.log('Modal state changed:', { 
      isModalOpen, 
      hasMapRef: !!mapRef.current, 
      hasMapInstance: !!mapInstanceRef.current, 
      hasApiKey: !!apiKey 
    });
    
    if (isModalOpen && apiKey) {
      // Longer delay to ensure modal DOM is fully rendered
      const timer = setTimeout(() => {
        console.log('Attempting to initialize map...');
        if (mapRef.current) {
          initializeMap();
        } else {
          console.error('Map container not found after delay');
        }
      }, 500); // Increased delay for modal animation
      
      return () => clearTimeout(timer);
    }
    
    // Clean up map when modal closes
    if (!isModalOpen && mapInstanceRef.current) {
      console.log('Cleaning up map...');
      try {
        // Remove current marker and circle
        if (currentMarkerRef.current) {
          currentMarkerRef.current.setMap(null);
          currentMarkerRef.current = null;
        }
        if (currentCircleRef.current) {
          try {
            currentCircleRef.current.setMap(null);
          } catch (error) {
            console.log('Error removing current circle on cleanup:', error);
          }
          currentCircleRef.current = null;
        }
        
        // Clear all event listeners on the map
        if (googleMapsRef.current && googleMapsRef.current.event) {
          try {
            googleMapsRef.current.event.clearInstanceListeners(mapInstanceRef.current);
          } catch (error) {
            console.log('Error clearing map event listeners:', error);
          }
        }
        
        mapInstanceRef.current = null;
        googleMapsRef.current = null;
        autocompleteServiceRef.current = null;
        placesServiceRef.current = null;
        geocoderRef.current = null;
        markersRef.current = [];
        circlesRef.current = [];
      } catch (error) {
        console.log('Error cleaning up map:', error);
      }
    }
  }, [isModalOpen, apiKey]);

  // Load Google Maps Script
  const loadGoogleMapsScript = () => {
    return new Promise((resolve, reject) => {
      if (window.google && window.google.maps) {
        resolve(window.google.maps);
        return;
      }

      const script = document.createElement('script');
      script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places,geometry&callback=initMap`;
      script.async = true;
      script.defer = true;
      
      // Add callback function to window
      (window as any).initMap = () => {
        if (window.google && window.google.maps) {
          resolve(window.google.maps);
        } else {
          reject(new Error('Google Maps failed to load'));
        }
      };
      
      script.onerror = () => {
        console.error('Failed to load Google Maps script');
        reject(new Error('Failed to load Google Maps script'));
      };
      
      document.head.appendChild(script);
    });
  };

  // Initialize Google Maps
  const initializeMap = async () => {
    try {
      console.log('=== GOOGLE MAPS INITIALIZATION DEBUG ===');
      console.log('API Key available:', !!apiKey);
      console.log('API Key length:', apiKey?.length);
      console.log('Map container:', mapRef.current);
      console.log('Map container dimensions:', mapRef.current?.offsetWidth, 'x', mapRef.current?.offsetHeight);
      
      // Log map initialization
      logApiCall('Map Initialization', 'Google Maps JavaScript API', 'success', 'Starting map initialization');
      
      if (!apiKey) {
        const errorMsg = 'Google Maps API key is required. Please set VITE_GOOGLE_MAPS_API_KEY environment variable.';
        console.error('No API key available');
        setMapError(errorMsg);
        toast({
          title: "API Key Missing",
          description: errorMsg,
          variant: "destructive"
        });
        return;
      }

      if (!mapRef.current) {
        console.error('No map container available');
        setMapError('Map container not available');
        return;
      }

      if (mapRef.current.offsetWidth === 0 || mapRef.current.offsetHeight === 0) {
        console.error('Map container has no dimensions:', mapRef.current.offsetWidth, 'x', mapRef.current.offsetHeight);
        setMapError('Map container has no dimensions');
        return;
      }

      // Load Google Maps script with retry mechanism
      let googleMaps;
      let retryCount = 0;
      const maxRetries = 3;
      
      while (retryCount < maxRetries) {
        try {
          googleMaps = await loadGoogleMapsScript();
          break;
        } catch (error) {
          retryCount++;
          console.log(`Google Maps load attempt ${retryCount} failed:`, error);
          if (retryCount >= maxRetries) {
            throw error;
          }
          // Wait before retry
          await new Promise(resolve => setTimeout(resolve, 1000 * retryCount));
        }
      }
      
      googleMapsRef.current = googleMaps;
      setMapError(null);
      
      await initializeGoogleMap(googleMaps);
      
    } catch (error) {
      console.error('Error initializing Google Maps:', error);
      const errorMessage = (error as Error).message || 'Unknown error';
      setMapError(`Map initialization failed: ${errorMessage}`);
      
      // Show user-friendly error message
      if (errorMessage.includes('RefererNotAllowedMapError')) {
        toast({
          title: "API Key Configuration Required",
          description: "Please configure your Google Maps API key to allow localhost:5173 in the Google Cloud Console.",
          variant: "destructive"
        });
      } else {
        toast({
          title: "Map Error",
          description: `Failed to initialize Google Maps: ${errorMessage}`,
          variant: "destructive"
        });
      }
    }
  };

  // Initialize Google Maps specifically
  const initializeGoogleMap = async (googleMaps: any) => {
    // Use editing geofence location as center if in edit mode, otherwise default center
    const editCenter = editingGeofence 
      ? { lat: parseFloat(editingGeofence.latitude), lng: parseFloat(editingGeofence.longitude) }
      : { lat: 28.7041, lng: 77.1025 }; // Delhi, India
    const editZoom = editingGeofence ? 20 : 10;
    console.log('Map center for', editingGeofence ? 'EDIT' : 'CREATE', 'mode:', editCenter, 'zoom:', editZoom);
    
    // Create map instance
    const mapInstance = new googleMaps.Map(mapRef.current, {
      center: editCenter,
      zoom: editZoom,
      mapTypeId: googleMaps.MapTypeId.ROADMAP,
      streetViewControl: false,
      mapTypeControl: false,
      fullscreenControl: true,
      zoomControl: true,
    });

    console.log('Google Maps instance created:', mapInstance);
    mapInstanceRef.current = mapInstance;

    // Initialize Google Maps services
    autocompleteServiceRef.current = new googleMaps.places.AutocompleteService();
    placesServiceRef.current = new googleMaps.places.PlacesService(mapInstance);
    geocoderRef.current = new googleMaps.Geocoder();
    
    console.log('✅ Google Maps services initialized:');
    console.log('- AutocompleteService:', !!autocompleteServiceRef.current);
    console.log('- PlacesService:', !!placesServiceRef.current);
    console.log('- Geocoder:', !!geocoderRef.current);

    // Handle map clicks to place geofences
    mapInstance.addListener('click', handleMapClick);
    
    // If editing, add marker and circle for existing geofence
    if (editingGeofence) {
      const lat = parseFloat(editingGeofence.latitude);
      const lng = parseFloat(editingGeofence.longitude);
      console.log('Adding marker for editing geofence at:', lat, lng);
      // Delay to ensure map is fully loaded
      setTimeout(() => {
        addLocationMarker(lat, lng);
      }, 1000);
    }

    logApiCall('Map Initialization', 'Google Maps JavaScript API', 'success', 'Map initialized successfully');
    console.log('Google Maps initialized successfully');
  };


  // Handle map clicks to place geofences
  const handleMapClick = async (e: any) => {
    const lat = e.latLng.lat();
    const lng = e.latLng.lng();
    
    logApiCall('Map Click', 'Google Maps JavaScript API', 'success', `Map clicked at Lat: ${lat.toFixed(6)}, Lng: ${lng.toFixed(6)}`, { latitude: lat, longitude: lng });
    
    setFormData(prev => ({
      ...prev,
      latitude: lat.toFixed(6),
      longitude: lng.toFixed(6)
    }));

    // Add marker for selected location
    addLocationMarker(lat, lng);
    
    // Zoom in for better circle visibility
    if (mapInstanceRef.current) {
      mapInstanceRef.current.setCenter({ lat, lng });
      mapInstanceRef.current.setZoom(20); // Maximum zoom for tiny circles
    }

    // Reverse geocode to get address
    try {
      const address = await reverseGeocode(lat, lng);
      if (address) {
        setFormData(prev => ({ ...prev, searchLocation: address || '' }));
      }
    } catch (error) {
      console.log('Reverse geocoding failed:', error);
    }
  };

  // Google Places Autocomplete using JavaScript API
  const searchLocation = async (query: string) => {
    console.log('🔍 Search function called with query:', query);
    
    if (!query || query.length < 3) {
      console.log('❌ Query too short, clearing results');
      setSearchResults([]);
      return;
    }

    if (!autocompleteServiceRef.current || !placesServiceRef.current) {
      console.log('❌ Google Maps services not initialized yet');
      console.log('autocompleteServiceRef.current:', !!autocompleteServiceRef.current);
      console.log('placesServiceRef.current:', !!placesServiceRef.current);
      
      // Try to initialize services if they're not available
      if (googleMapsRef.current && mapInstanceRef.current) {
        console.log('🔄 Attempting to reinitialize Google Maps services...');
        try {
          autocompleteServiceRef.current = new googleMapsRef.current.places.AutocompleteService();
          placesServiceRef.current = new googleMapsRef.current.places.PlacesService(mapInstanceRef.current);
          geocoderRef.current = new googleMapsRef.current.Geocoder();
          console.log('✅ Google Maps services reinitialized');
        } catch (error) {
          console.error('❌ Failed to reinitialize Google Maps services:', error);
          return;
        }
      } else {
        return;
      }
    }

    setIsSearching(true);
    const startTime = Date.now();
    
    try {
      // Use AutocompleteService instead of fetch with country restriction
      autocompleteServiceRef.current.getPlacePredictions(
        {
          input: query,
          types: ['establishment', 'geocode'],
          componentRestrictions: { country: 'in' }, // Restrict to India only
        },
        async (predictions: any, status: any) => {
          const duration = Date.now() - startTime;
          
          if (status === googleMapsRef.current.places.PlacesServiceStatus.OK && predictions) {
            console.log('✅ Search predictions received:', predictions.length);
            // Get place details for each prediction and filter for India locations only
            const mappedResults = await Promise.all(
              predictions.slice(0, 10).map(async (prediction: any) => {
                return new Promise((resolve) => {
                  placesServiceRef.current.getDetails(
                    {
                      placeId: prediction.place_id,
                      fields: ['geometry', 'name', 'formatted_address']
                    },
                    (place: any, detailStatus: any) => {
                      if (detailStatus === googleMapsRef.current.places.PlacesServiceStatus.OK && place) {
                        const lat = place.geometry?.location?.lat();
                        const lng = place.geometry?.location?.lng();
                        
                        // Only include locations within India - check both coordinates and address
                        const address = prediction.structured_formatting?.secondary_text || place.formatted_address || '';
                        const isInIndiaCoords = lat && lng && isWithinIndia(lat, lng);
                        const isInIndiaAddress = address.toLowerCase().includes('india') || 
                                               address.toLowerCase().includes('bharath') ||
                                               address.toLowerCase().includes('bharat');
                        
                        if (lat && lng && (isInIndiaCoords || isInIndiaAddress)) {
                          resolve({
                            placeName: prediction.structured_formatting?.main_text || place.name || prediction.description,
                            placeAddress: address,
                            latitude: lat,
                            longitude: lng,
                            place_id: prediction.place_id
                          });
                        } else {
                          resolve(null); // Exclude locations outside India
                        }
                      } else {
                        resolve(null);
                      }
                    }
                  );
                });
              })
            );
            
            // Filter out null results and limit to 5 valid India locations
            const validIndiaResults = mappedResults.filter((result: any) => result !== null).slice(0, 5);
            
            console.log('✅ Valid search results:', validIndiaResults.length);
            console.log('Search results:', validIndiaResults);
            
            logApiCall('Autocomplete', 'Google Places AutocompleteService', 'success', `${duration}ms - Query: "${query}" - Found ${validIndiaResults.length} results in India`);
            setSearchResults(validIndiaResults);
          } else {
            console.log('❌ Search failed with status:', status);
            logApiCall('Autocomplete', 'Google Places AutocompleteService', 'success', `${duration}ms - Query: "${query}" - No predictions or ${status}`);
            setSearchResults([]);
          }
          setIsSearching(false);
        }
      );
    } catch (error) {
      const duration = Date.now() - startTime;
      console.error('❌ Search error:', error);
      logApiCall('Autocomplete', 'Google Places AutocompleteService', 'error', `${duration}ms - ${error.message}`);
      console.error('Location search error:', error);
      setSearchResults([]);
      setIsSearching(false);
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

  // Google Geocoding using JavaScript API
  const reverseGeocode = async (lat: number, lng: number) => {
    if (!geocoderRef.current) {
      console.log('Geocoder service not initialized yet');
      return `Location ${lat.toFixed(4)}, ${lng.toFixed(4)}`;
    }

    const startTime = Date.now();
    
    return new Promise((resolve) => {
      geocoderRef.current.geocode(
        {
          location: { lat, lng }
        },
        (results: any, status: any) => {
          const duration = Date.now() - startTime;
          
          if (status === googleMapsRef.current.GeocoderStatus.OK && results && results.length > 0) {
            logApiCall('Reverse Geocode', 'Google Geocoder', 'success', `${duration}ms - Lat: ${lat}, Lng: ${lng}`);
            resolve(results[0].formatted_address);
          } else {
            logApiCall('Reverse Geocode', 'Google Geocoder', 'error', `${duration}ms - Lat: ${lat}, Lng: ${lng} - Status: ${status}`);
            resolve(`Location ${lat.toFixed(4)}, ${lng.toFixed(4)}`);
          }
        }
      );
    });
  };

  // Get current location using browser geolocation
  const getCurrentLocation = () => {
    if (!navigator.geolocation) {
      logApiCall('Geolocation', 'navigator.geolocation', 'error', 'Browser does not support geolocation');
      toast({
        title: "Location Not Supported",
        description: "Your browser doesn't support location services. Please use the search function instead.",
        variant: "destructive"
      });
      return;
    }

    logApiCall('Geolocation', 'navigator.geolocation', 'success', 'Requesting current location...');
    setIsGettingLocation(true);
    const startTime = Date.now();
    
    // Set a default location (Bangalore, India) as fallback
    const setFallbackLocation = () => {
      const defaultLat = 12.9716;
      const defaultLng = 77.5946;
      
      logApiCall('Geolocation Fallback', 'navigator.geolocation', 'success', 'Using Bangalore fallback coordinates', { latitude: defaultLat, longitude: defaultLng });
      
      setFormData(prev => ({
        ...prev,
        latitude: defaultLat.toFixed(6),
        longitude: defaultLng.toFixed(6),
        searchLocation: "Bangalore, Karnataka, India"
      }));

      if (mapInstanceRef.current) {
        mapInstanceRef.current.panTo({ lat: defaultLat, lng: defaultLng });
        mapInstanceRef.current.setZoom(12);
      }

      addLocationMarker(defaultLat, defaultLng);

      toast({
        title: "Default Location Set",
        description: "Using Bangalore as default location. You can search for your actual location or click on the map.",
        variant: "default"
      });
    };

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const duration = Date.now() - startTime;
        const { latitude, longitude } = position.coords;
        
        logApiCall('Geolocation', 'navigator.geolocation', 'success', `${duration}ms - Lat: ${latitude.toFixed(6)}, Lng: ${longitude.toFixed(6)}`, { latitude, longitude });
        
        // Check if the detected location is within India
        if (!isWithinIndia(latitude, longitude)) {
          setIsGettingLocation(false);
          logApiCall('Geolocation', 'navigator.geolocation', 'error', `Location outside India: ${latitude.toFixed(6)}, ${longitude.toFixed(6)}`);
          toast({
            title: "Location Outside India",
            description: "Geofences can only be created within India. Please search for a location in India or use the map to select a valid location.",
            variant: "destructive"
          });
          return;
        }
        
        setFormData(prev => ({
          ...prev,
          latitude: latitude.toFixed(6),
          longitude: longitude.toFixed(6)
        }));

        if (mapInstanceRef.current) {
          mapInstanceRef.current.panTo({ lat: latitude, lng: longitude });
          mapInstanceRef.current.setZoom(16);
        }

        addLocationMarker(latitude, longitude);

        // Try to get address
        try {
          const address = await reverseGeocode(latitude, longitude);
          setFormData(prev => ({ ...prev, searchLocation: address || '' }));
        } catch (error) {
          console.log('Reverse geocoding failed:', error);
        }

        setIsGettingLocation(false);
        toast({
          title: "Location Found",
          description: "Your current location has been detected successfully.",
        });
      },
      (error) => {
        const duration = Date.now() - startTime;
        console.error('Geolocation error:', error);
        logApiCall('Geolocation', 'navigator.geolocation', 'error', `${duration}ms - ${error.message} (Code: ${error.code})`, { error: error.message, code: error.code });
        
        // Automatically use fallback location instead of just showing error
        setFallbackLocation();
        
        // Show informative message about what happened
        let message = "";
        switch (error.code) {
          case error.PERMISSION_DENIED:
            message = "Location permission denied. Using default location (Bangalore).";
            break;
          case error.POSITION_UNAVAILABLE:
            message = "Location unavailable. Using default location (Bangalore).";
            break;
          case error.TIMEOUT:
            message = "Location timeout. Using default location (Bangalore).";
            break;
          default:
            message = "Location failed. Using default location (Bangalore).";
        }
        
        toast({
          title: "Location Fallback",
          description: message + " You can search for your actual location or click on the map.",
          variant: "default"
        });
      },
      { 
        enableHighAccuracy: true,
        timeout: 15000, // Increased timeout to 15 seconds
        maximumAge: 300000 // Reduced cache time to 5 minutes
      }
    );
  };

  // Form validation
  const validateForm = () => {
    const errors = {};
    
    // Validate name (alphanumeric, spaces, hyphens, underscores only)
    if (!formData.name.trim()) {
      errors.name = 'Geofence name is required';
    } else if (!/^[a-zA-Z0-9\s\-_]+$/.test(formData.name)) {
      errors.name = 'Name can only contain letters, numbers, spaces, hyphens, and underscores';
    }
    
    // Validate coordinates
    if (!formData.latitude || !formData.longitude) {
      errors.coordinates = 'Latitude and longitude are required';
    } else {
      const lat = parseFloat(formData.latitude);
      const lng = parseFloat(formData.longitude);
      if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
        errors.coordinates = 'Invalid coordinates';
      }
    }
    
    // Validate radius
    if (!formData.radius || formData.radius.trim() === '') {
      errors.radius = 'Radius is required';
    } else {
      const radius = parseInt(formData.radius);
      if (isNaN(radius) || radius <= 0) {
        errors.radius = 'Radius must be greater than 0';
      } else if (radius > 50000) {
        errors.radius = 'Radius must be less than 50,000 meters';
      }
    }
    
    return errors;
  };

  // Save draft functionality
  const handleSaveDraft = async () => {
    const errors = validateForm();
    if (Object.keys(errors).length > 0) {
      toast({
        title: "Validation Error",
        description: "Please complete the geofence details before saving as draft.",
        variant: "destructive"
      });
      return;
    }

    await saveGeofence(true);
  };

  // Shared save function for both draft and final
  const saveGeofence = async (asDraft = false) => {
    setIsLoading(true);
    try {
      const geofenceData = {
        name: formData.name.trim(),
        latitude: parseFloat(formData.latitude),
        longitude: parseFloat(formData.longitude),
        radius: parseInt(formData.radius),
        geofenceType: 'circle',
        assignedEmployeeIds: Array.from(selectedEmployees),
        attributeConditions: attributeConditions.filter(condition => 
          condition.attributeType && condition.attributeValue
        ),
        manualOverrides: {
          added: Array.from(manualOverrides.added),
          removed: Array.from(manualOverrides.removed)
        },
        isDraft: asDraft
      };

      const method = editingGeofence ? 'PATCH' : 'POST';
      const url = editingGeofence 
        ? `/api/geofence-locations/${editingGeofence.id}`
        : '/api/geofence-locations';

      const response = await apiRequest(method, url, geofenceData);
      const result = await response.json();
        
        toast({
          title: asDraft ? "Draft Saved" : (editingGeofence ? "Geofence Updated" : "Geofence Created"),
          description: asDraft 
            ? `${formData.name} has been saved as draft.`
            : `${formData.name} has been ${editingGeofence ? 'updated' : 'created'} successfully.`,
        });
        
        // Reset form and close modal
        resetForm();
        setIsModalOpen(false);
        fetchGeofences();
      
    } catch (error) {
      console.error('Error saving geofence:', error);
      toast({
        title: "Save Error",
        description: "Failed to save geofence. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Submit form (create or update geofence)
  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    
    const errors = validateForm();
    if (Object.keys(errors).length > 0) {
      toast({
        title: "Validation Error",
        description: Object.values(errors)[0],
        variant: "destructive"
      });
      return;
    }

    await saveGeofence(false);
  };

  // Reset form
  const resetForm = () => {
    setFormData({
      name: '',
      searchLocation: '',
      latitude: '',
      longitude: '',
      radius: '', // No default value
    });
    setEditingGeofence(null);
    setSearchResults([]);
    setSelectedEmployees(new Set());
    setAttributeConditions([{ id: '1', attributeType: '', attributeValue: '' }]);
    setManualOverrides({
      added: new Set(),
      removed: new Set()
    });
    setCurrentStep(1);
    setIsDraft(false);
  };

  // Fetch geofences from API
  const fetchGeofences = async () => {
    try {
      console.log('Fetching geofences for authenticated organization');
      const response = await apiRequest('GET', '/api/geofence-locations');
      const data = await response.json();
      console.log('Fetched geofences:', data);
      setGeofences(data);
    } catch (error) {
      console.error('Error fetching geofences:', error);
    }
  };

  // Normalize attribute keys to handle API variations (reused from GeofenceEmployeeAssignment)
  const normalizeAttribute = (attr: string) => {
    if (!attr) return '';
    return attr.toLowerCase().replace(/\s+|-+/g, '_').replace('workertype', 'worker_type');
  };

  // Compute employee count for a geofence (including attribute conditions and manual overrides)
  const computeGeofenceEmployeeCount = (geofence: any) => {
    // Only compute if employee data is loaded
    if (!employeeData?.isSuccess || employeeData?.isLoading) return '—';
    
    const employees = employeeData?.data?.data?.data || [];
    const columns = employeeData?.data?.data?.column || [];
    
    if (employees.length === 0) return 0;

    // Get field mapping for dynamic attributes from API columns (same as GeofenceEmployeeAssignment)
    const getFieldMapping = (columns: any[]) => {
      if (!columns || columns.length === 0) return {};
      
      const mapping: any = {};
      columns.forEach((col: any) => {
        const dataField = col.dataField?.toLowerCase();
        if (dataField?.includes('department')) {
          mapping.department = col.dataField;
        } else if (dataField?.includes('location')) {
          mapping.location = col.dataField;
        }
      });
      return mapping;
    };

    const fieldMapping = getFieldMapping(columns);

    let matchingEmployees = [];

    // If geofence has attribute conditions, filter employees by those conditions
    if (geofence.attributeConditions && geofence.attributeConditions.length > 0) {
      const validConditions = geofence.attributeConditions.filter(condition => 
        condition.attributeType && condition.attributeValue && condition.attributeValue.trim()
      );
      
      if (validConditions.length > 0) {
        matchingEmployees = employees.filter((employee: any) => {
          return validConditions.every(condition => {
            const normalizedType = normalizeAttribute(condition.attributeType);
            const conditionValue = condition.attributeValue.trim();
            
            switch (normalizedType) {
              case 'department':
                const empDept = fieldMapping.department ? employee[fieldMapping.department] : 
                  employee.department_name || employee.department;
                return empDept && empDept.toString().trim().toLowerCase() === conditionValue.toLowerCase();
              case 'location':
                const empLocation = fieldMapping.location ? employee[fieldMapping.location] : 
                  employee.location_name || employee.location;
                return empLocation && empLocation.toString().trim().toLowerCase() === conditionValue.toLowerCase();
              case 'worker_type':
                const empWorkerType = employee.worker_type || employee.workerType;
                return empWorkerType && empWorkerType.toString().trim().toLowerCase() === conditionValue.toLowerCase();
              default:
                return false;
            }
          });
        });
      }
    } else {
      // For geofences without attribute conditions, use assignedEmployeeIds
      const assignedIds = geofence.assignedEmployeeIds || [];
      matchingEmployees = employees.filter((employee: any) => 
        assignedIds.includes(employee.employee_number || employee.user_name)
      );
    }

    // Apply manual overrides
    const manualOverrides = geofence.manualOverrides || { added: [], removed: [] };
    const addedIds = Array.isArray(manualOverrides.added) ? manualOverrides.added : [];
    const removedIds = Array.isArray(manualOverrides.removed) ? manualOverrides.removed : [];

    // Get employee IDs from matching employees
    let finalEmployeeIds = new Set(
      matchingEmployees.map((emp: any) => emp.employee_number || emp.user_name).filter(id => id)
    );

    // Add manually added employees
    addedIds.forEach(id => finalEmployeeIds.add(id));

    // Remove manually removed employees
    removedIds.forEach(id => finalEmployeeIds.delete(id));

    return finalEmployeeIds.size;
  };

  // Create a circle polygon from center point and radius
  const createCircleCoordinates = (lng, lat, radiusInMeters, points = 64) => {
    console.log(`Creating circle: center=[${lng}, ${lat}], radius=${radiusInMeters}m, points=${points}`);
    
    const coordinates = [];
    
    // Simple method: convert meters to approximate degrees
    // At the equator: 1 degree ≈ 111,320 meters
    // Adjust for latitude: longitude degree distance = 111,320 * cos(lat)
    const latitudeDegree = 111320; // meters per degree at equator
    const longitudeDegree = 111320 * Math.cos(lat * Math.PI / 180); // adjust for latitude
    
    const deltaLat = radiusInMeters / latitudeDegree;
    const deltaLng = radiusInMeters / longitudeDegree;
    
    console.log(`Delta calculations: deltaLat=${deltaLat}, deltaLng=${deltaLng}`);
    
    for (let i = 0; i < points; i++) {
      const angle = (i / points) * 2 * Math.PI;
      
      const pointLat = lat + deltaLat * Math.sin(angle);
      const pointLng = lng + deltaLng * Math.cos(angle);
      
      coordinates.push([pointLng, pointLat]);
    }
    
    // Close the polygon
    coordinates.push(coordinates[0]);
    
    console.log(`Created simple circle with ${coordinates.length} points for ${radiusInMeters}m radius`);
    console.log(`First few coordinates:`, coordinates.slice(0, 3));
    
    return coordinates;
  };
  
  // Helper function to calculate distance between two points (Haversine formula)
  const haversineDistance = (lat1, lng1, lat2, lng2) => {
    const R = 6371000; // Earth's radius in meters
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
              Math.sin(dLng/2) * Math.sin(dLng/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c; // Distance in meters
  };

  // Edit geofence - fetch latest data from backend
  const handleEdit = async (geofence) => {
    setIsLoading(true);
    
    try {
      // Fetch latest geofence data from backend
      const response = await apiRequest('GET', `/api/geofence-locations/${geofence.id}`);
      const latestGeofence = await response.json();
      
      setEditingGeofence(latestGeofence);
      setFormData({
        name: latestGeofence.name,
        searchLocation: '', // Will be filled by reverse geocoding
        latitude: latestGeofence.latitude.toString(),
        longitude: latestGeofence.longitude.toString(),
        radius: latestGeofence.radius.toString(),
      });

      // Load employee assignment data
      if (latestGeofence.assignedEmployeeIds) {
        setSelectedEmployees(new Set(latestGeofence.assignedEmployeeIds));
      } else {
        setSelectedEmployees(new Set());
      }
      
      if (latestGeofence.attributeConditions && latestGeofence.attributeConditions.length > 0) {
        setAttributeConditions(latestGeofence.attributeConditions);
      } else {
        setAttributeConditions([{ id: '1', attributeType: '', attributeValue: '' }]);
      }
      
      if (latestGeofence.manualOverrides) {
        setManualOverrides({
          added: new Set(latestGeofence.manualOverrides.added || []),
          removed: new Set(latestGeofence.manualOverrides.removed || [])
        });
      } else {
        setManualOverrides({
          added: new Set(),
          removed: new Set()
        });
      }

      // Get address for the location
      reverseGeocode(parseFloat(latestGeofence.latitude), parseFloat(latestGeofence.longitude))
        .then(address => {
          setFormData(prev => ({ ...prev, searchLocation: address || '' }));
        });

      // Open modal
      setIsModalOpen(true);
      
      toast({
        title: "Geofence Data Loaded",
        description: "Latest geofence data has been loaded for editing.",
      });
      
    } catch (error) {
      console.error('Error fetching geofence data:', error);
      toast({
        title: "Load Error",
        description: "Failed to load geofence data. Using cached data instead.",
        variant: "destructive"
      });
      
      // Fallback to original behavior with cached data
      setEditingGeofence(geofence);
      setFormData({
        name: geofence.name,
        searchLocation: '',
        latitude: geofence.latitude.toString(),
        longitude: geofence.longitude.toString(),
        radius: geofence.radius.toString(),
      });

      if (geofence.assignedEmployeeIds) {
        setSelectedEmployees(new Set(geofence.assignedEmployeeIds));
      } else {
        setSelectedEmployees(new Set());
      }
      
      if (geofence.attributeConditions && geofence.attributeConditions.length > 0) {
        setAttributeConditions(geofence.attributeConditions);
      } else {
        setAttributeConditions([{ id: '1', attributeType: '', attributeValue: '' }]);
      }
      
      if (geofence.manualOverrides) {
        setManualOverrides({
          added: new Set(geofence.manualOverrides.added || []),
          removed: new Set(geofence.manualOverrides.removed || [])
        });
      } else {
        setManualOverrides({
          added: new Set(),
          removed: new Set()
        });
      }

      reverseGeocode(parseFloat(geofence.latitude), parseFloat(geofence.longitude))
        .then(address => {
          setFormData(prev => ({ ...prev, searchLocation: address || '' }));
        });

      setIsModalOpen(true);
    } finally {
      setIsLoading(false);
    }
  };

  // Show delete confirmation modal
  const handleDelete = (geofence) => {
    setGeofenceToDelete(geofence);
    setDeleteConfirmOpen(true);
  };

  // Confirm delete geofence
  const confirmDelete = async () => {
    if (!geofenceToDelete) return;

    try {
      await apiRequest('DELETE', `/api/geofence-locations/${geofenceToDelete.id}`);

      toast({
        title: "Geofence Deleted",
        description: `${geofenceToDelete.name} has been deleted successfully.`,
      });
      fetchGeofences();
      setDeleteConfirmOpen(false);
      setGeofenceToDelete(null);
    } catch (error) {
      console.error('Error deleting geofence:', error);
      toast({
        title: "Delete Error", 
        description: "Failed to delete geofence. Please try again.",
        variant: "destructive"
      });
    }
  };

  // Add marker and circle for selected location
  const addLocationMarker = (lat: number, lng: number) => {
    if (!mapInstanceRef.current || !googleMapsRef.current) return;

    // Remove existing marker and circle
    if (currentMarkerRef.current) {
      currentMarkerRef.current.setMap(null);
      currentMarkerRef.current = null;
    }
    if (currentCircleRef.current) {
      currentCircleRef.current.setMap(null);
      currentCircleRef.current = null;
    }

    try {
      // Create info window
      const infoWindow = new googleMapsRef.current.InfoWindow({
        content: `<div><strong>Selected Location</strong><br>Lat: ${lat.toFixed(6)}, Lng: ${lng.toFixed(6)}</div>`
      });

      // Add marker for selected location
      const marker = new googleMapsRef.current.Marker({
        position: { lat, lng },
        map: mapInstanceRef.current,
        title: 'Selected Location',
        draggable: false,
        icon: {
          path: googleMapsRef.current.SymbolPath.CIRCLE,
          fillColor: '#ef4444',
          fillOpacity: 1,
          strokeColor: '#ffffff',
          strokeWeight: 2,
          scale: 8
        }
      });

      // Add click listener to show info window
      marker.addListener('click', () => {
        infoWindow.open(mapInstanceRef.current, marker);
      });

      currentMarkerRef.current = marker;

      // Add circle with current radius
      updateLocationCircle(lat, lng);
      
      // Adjust zoom based on radius for better visibility
      const radius = parseInt(formData.radius || '100'); // Default zoom for 100m when no radius set
      let targetZoom = 15; // Default zoom
      
      if (radius <= 10) {
        targetZoom = 20; // Very close zoom for tiny radii
      } else if (radius <= 50) {
        targetZoom = 18; // Close zoom for small radii
      } else if (radius <= 100) {
        targetZoom = 17; // Medium zoom
      } else if (radius <= 500) {
        targetZoom = 15; // Normal zoom
      } else if (radius <= 1000) {
        targetZoom = 14; // Wider zoom
      } else {
        targetZoom = 12; // Wide zoom for large radii
      }
      
      // Apply the zoom with smooth transition
      setTimeout(() => {
        if (mapInstanceRef.current) {
          mapInstanceRef.current.panTo({ lat, lng });
          mapInstanceRef.current.setZoom(targetZoom);
        }
      }, 500);

    } catch (error) {
      console.error('Error adding Google Maps location marker:', error);
    }
  };

  // Update circle based on radius using Google Maps Circle
  const updateLocationCircle = (lat, lng) => {
    if (!mapInstanceRef.current || !googleMapsRef.current || !lat || !lng) {
      console.log('Cannot draw circle: missing map, Google Maps API, or coordinates');
      return;
    }

    const radius = parseInt(formData.radius);
    if (!radius || radius <= 0) {
      console.log('Cannot draw circle: invalid radius');
      return;
    }
    
    console.log(`Drawing Google Maps circle with radius: ${radius}m at lat: ${lat}, lng: ${lng}`);

    // Remove existing circle if it exists
    if (currentCircleRef.current) {
      try {
        currentCircleRef.current.setMap(null);
        currentCircleRef.current = null;
      } catch (error) {
        console.log('Error removing existing circle:', error);
      }
    }

    try {
      // Create a Google Maps Circle object
      const circle = new googleMapsRef.current.Circle({
        strokeColor: '#dc2626',
        strokeOpacity: 0.8,
        strokeWeight: 3,
        fillColor: '#ff4444',
        fillOpacity: 0.3,
        map: mapInstanceRef.current,
        center: { lat: parseFloat(lat), lng: parseFloat(lng) },
        radius: radius // radius in meters
      });

      // Store reference for cleanup
      currentCircleRef.current = circle;
      console.log('Google Maps circle created successfully');

      // Optional: Add click listener to circle
      circle.addListener('click', (event) => {
        console.log('Circle clicked at:', event.latLng.lat(), event.latLng.lng());
      });

    } catch (error) {
      console.error('Error creating Google Maps circle:', error);
    }
  };

  // Update circle when location or radius changes  
  useEffect(() => {
    // Clear existing circle first using Google Maps method
    if (currentCircleRef.current) {
      try {
        currentCircleRef.current.setMap(null);
        currentCircleRef.current = null;
      } catch (error) {
        console.log('Error clearing existing circle:', error);
      }
    }

    // Only draw circle if we have valid location AND radius
    if (formData.latitude && formData.longitude && formData.radius) {
      const lat = parseFloat(formData.latitude);
      const lng = parseFloat(formData.longitude);
      const radius = parseInt(formData.radius);
      
      console.log(`Drawing circle: lat=${lat}, lng=${lng}, radius=${radius}m`);
      
      if (!isNaN(lat) && !isNaN(lng) && !isNaN(radius) && radius > 0) {
        // Add a small delay to ensure map is ready
        setTimeout(() => {
          updateLocationCircle(lat, lng);
        }, 100);
      } else {
        console.log('Invalid values: lat=', lat, 'lng=', lng, 'radius=', radius);
      }
    } else {
      console.log('Missing required values: lat=', formData.latitude, 'lng=', formData.longitude, 'radius=', formData.radius);
    }
  }, [formData.radius, formData.latitude, formData.longitude]);

  // Select search result
  const selectSearchResult = (result) => {
    setFormData(prev => ({
      ...prev,
      searchLocation: result.placeName || result.placeAddress,
      latitude: result.latitude?.toString() || '',
      longitude: result.longitude?.toString() || ''
    }));
    
    setSearchResults([]);

    // Center map on selected location and add marker
    if (mapInstanceRef.current && result.latitude && result.longitude) {
      mapInstanceRef.current.panTo({ lat: result.latitude, lng: result.longitude });
      mapInstanceRef.current.setZoom(15);
      
      // Add marker for selected search result
      addLocationMarker(result.latitude, result.longitude);
    }
  };


  return (
    <div className="space-y-4 sm:space-y-6 px-4 sm:px-0">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h1 className="text-xl sm:text-2xl font-semibold">Geo-Fence Configuration</h1>
        <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => {
              console.log('Create Geofence button clicked');
              resetForm();
            }}>
              <Plus className="h-4 w-4 mr-2" />
              Create Geofence
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center justify-between">
                <span>{editingGeofence ? 'Edit Geofence' : 'Create New Geofence'}</span>
                <div className="flex items-center gap-2 text-sm text-gray-500">
                  <span>Step {currentStep} of 2</span>
                  <div className="flex gap-1">
                    <div className={`w-3 h-3 rounded-full ${currentStep >= 1 ? 'bg-blue-500' : 'bg-gray-300'}`}></div>
                    <div className={`w-3 h-3 rounded-full ${currentStep >= 2 ? 'bg-blue-500' : 'bg-gray-300'}`}></div>
                  </div>
                </div>
              </DialogTitle>
            </DialogHeader>
            
            {/* Step 1: Geofence Details */}
            {currentStep === 1 && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Form */}
                <div className="space-y-4">
                  <div className="mb-4">
                    <h3 className="text-lg font-medium mb-2">Geofence Details</h3>
                    <p className="text-sm text-gray-600">Define the location and radius for your geofence</p>
                  </div>
                  <form onSubmit={handleSubmit} className="space-y-4">
                  {/* Geofence Name */}
                  <div>
                    <Label htmlFor="name">Geofence Name</Label>
                    <Input
                      id="name"
                      value={formData.name}
                      onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                      placeholder="Enter geofence name"
                      required
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Only letters, numbers, spaces, hyphens, and underscores allowed
                    </p>
                  </div>

                  {/* Search Location */}
                  <div className="relative">
                    <Label htmlFor="searchLocation">Search Location</Label>
                    <div className="relative">
                      <Input
                        id="searchLocation"
                        value={formData.searchLocation}
                        onChange={(e) => {
                          setFormData(prev => ({ ...prev, searchLocation: e.target.value }));
                          searchLocation(e.target.value);
                        }}
                        placeholder="Search for a location"
                      />
                      {isSearching && (
                        <Loader2 className="absolute right-3 top-3 h-4 w-4 animate-spin" />
                      )}
                    </div>
                    
                    {/* Search Results */}
                    {searchResults.length > 0 && (
                      <div className="absolute z-10 w-full mt-1 bg-white border rounded-md shadow-lg max-h-60 overflow-y-auto">
                        {searchResults.map((result, index) => (
                          <button
                            key={index}
                            type="button"
                            onClick={() => selectSearchResult(result)}
                            className="w-full px-3 py-2 text-left hover:bg-gray-100 border-b last:border-b-0"
                          >
                            <div className="font-medium text-sm">{result.placeName}</div>
                            <div className="text-xs text-gray-600">{result.placeAddress}</div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Current Location Button */}
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={getCurrentLocation}
                    disabled={isGettingLocation}
                    className="w-full"
                  >
                    <Crosshair className="h-4 w-4 mr-2" />
                    {isGettingLocation ? 'Getting Location...' : 'Use Current Location'}
                  </Button>

                  {/* Latitude & Longitude */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="latitude">Latitude</Label>
                      <Input
                        id="latitude"
                        value={formData.latitude}
                        placeholder="Latitude"
                        type="number"
                        step="any"
                        readOnly
                        className="bg-gray-50 cursor-not-allowed"
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="longitude">Longitude</Label>
                      <Input
                        id="longitude" 
                        value={formData.longitude}
                        placeholder="Longitude"
                        type="number"
                        step="any"
                        readOnly
                        className="bg-gray-50 cursor-not-allowed"
                        required
                      />
                    </div>
                  </div>

                  {/* Radius */}
                  <div>
                    <Label htmlFor="radius">Radius (meters)</Label>
                    <Input
                      id="radius"
                      value={formData.radius}
                      onChange={(e) => setFormData(prev => ({ ...prev, radius: e.target.value }))}
                      placeholder="Enter radius in meters"
                      type="number"
                      min="1"
                      max="50000"
                      required
                    />
                  </div>
                  </form>

                  {/* Step 1 Navigation Buttons */}
                  <div className="flex gap-2 mt-6">
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={handleSaveDraft}
                      disabled={isLoading}
                    >
                      {isLoading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                      Save Draft
                    </Button>
                    <Button 
                      type="button" 
                      onClick={() => {
                        const errors = validateForm();
                        if (Object.keys(errors).length > 0) {
                          toast({
                            title: "Validation Error",
                            description: Object.values(errors)[0],
                            variant: "destructive"
                          });
                          return;
                        }
                        setCurrentStep(2);
                      }}
                      className="flex-1"
                    >
                      Next: Employee Assignment
                    </Button>
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={() => setIsModalOpen(false)}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>

                {/* Map */}
                <div className="space-y-4">
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4" />
                    <Label>Interactive Map</Label>
                  </div>
                  {mapError ? (
                    <div className="w-full rounded-lg border bg-red-50 border-red-200 p-6 text-center">
                      <div className="flex flex-col items-center space-y-3">
                        <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
                          <MapPin className="h-6 w-6 text-red-500" />
                        </div>
                        <div>
                          <h3 className="text-lg font-medium text-red-800">Map Unavailable</h3>
                          <p className="text-sm text-red-600 mt-1">{mapError}</p>
                        </div>
                        <div className="text-xs text-red-500 bg-red-100 px-3 py-2 rounded">
                          <strong>Setup Required:</strong> Add VITE_GOOGLE_MAPS_API_KEY to your .env file
                        </div>
                      </div>
                    </div>
                  ) : mapError ? (
                    <div className="w-full rounded-lg border bg-red-50 border-red-200" style={{ minHeight: '400px' }}>
                      <div className="flex flex-col items-center justify-center h-full p-8 text-center">
                        <div className="text-red-500 mb-4">
                          <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                          </svg>
                        </div>
                        <h3 className="text-lg font-semibold text-red-700 mb-2">Map Loading Failed</h3>
                        <p className="text-red-600 mb-4 max-w-md">
                          {mapError}
                        </p>
                        <div className="space-y-2 text-sm text-red-600">
                          <p><strong>Possible solutions:</strong></p>
                          <ul className="text-left space-y-1">
                            <li>• Configure Google Maps API key to allow localhost:5173</li>
                            <li>• Check your internet connection</li>
                            <li>• Try refreshing the page</li>
                          </ul>
                        </div>
                        <Button 
                          onClick={() => {
                            setMapError(null);
                            initializeMap();
                          }}
                          className="mt-4"
                          variant="outline"
                        >
                          Retry Map Loading
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div 
                        ref={mapRef} 
                        className="w-full rounded-lg border bg-gray-50"
                        style={{ 
                          minHeight: '400px',
                          width: '100%',
                          height: '400px'
                        }}
                      />
                      <p className="text-xs text-gray-500">
                        Click on the map to place a geofence or use the search above
                      </p>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* Step 2: Employee Assignment */}
            {currentStep === 2 && (
              <div className="space-y-6">
                <div className="mb-4">
                  <h3 className="text-lg font-medium mb-2">Employee Assignment</h3>
                  <p className="text-sm text-gray-600">Assign employees to this geofence using attributes or individual selection</p>
                  <div className="mt-2 p-3 bg-gray-50 rounded-lg">
                    <p className="text-sm font-medium">Geofence: {formData.name}</p>
                    <p className="text-xs text-gray-600">
                      Location: {parseFloat(formData.latitude).toFixed(4)}, {parseFloat(formData.longitude).toFixed(4)} • 
                      Radius: {formData.radius}m
                    </p>
                  </div>
                </div>
                
                <GeofenceEmployeeAssignment
                  selectedEmployees={selectedEmployees}
                  onEmployeesChange={setSelectedEmployees}
                  attributeConditions={attributeConditions}
                  onAttributeConditionsChange={setAttributeConditions}
                  manualOverrides={manualOverrides}
                  onManualOverridesChange={setManualOverrides}
                />

                {/* Step 2 Navigation Buttons */}
                <div className="flex gap-2 mt-6">
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => setCurrentStep(1)}
                  >
                    Back
                  </Button>
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={handleSaveDraft}
                    disabled={isLoading}
                  >
                    {isLoading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                    Save Draft
                  </Button>
                  <Button 
                    onClick={handleSubmit} 
                    disabled={isLoading} 
                    className="flex-1"
                  >
                    {isLoading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                    {editingGeofence ? 'Update Geofence' : 'Create Geofence'}
                  </Button>
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => setIsModalOpen(false)}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            )}
            
          </DialogContent>
        </Dialog>
      </div>


      {/* Geofence List Table */}
      <Card>
        <CardHeader>
          <CardTitle>Geofences ({geofences.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-xs sm:text-sm font-medium">Name</TableHead>
                  <TableHead className="text-xs sm:text-sm font-medium">Location</TableHead>
                  <TableHead className="text-xs sm:text-sm font-medium">Radius</TableHead>
                  <TableHead className="text-xs sm:text-sm font-medium">Employees</TableHead>
                  <TableHead className="text-xs sm:text-sm font-medium">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {geofences.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center text-gray-500 py-8">
                      No geofences created yet. Create your first geofence to get started.
                    </TableCell>
                  </TableRow>
                ) : (
                  geofences.map((geofence) => (
                    <TableRow key={geofence.id}>
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2">
                          {geofence.name}
                          {geofence.isDraft && (
                            <span className="px-2 py-1 text-xs bg-yellow-100 text-yellow-800 rounded">
                              Draft
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-xs sm:text-sm">
                        {parseFloat(geofence.latitude).toFixed(4)}, {parseFloat(geofence.longitude).toFixed(4)}
                      </TableCell>
                      <TableCell className="text-xs sm:text-sm">{geofence.radius}m</TableCell>
                      <TableCell className="text-xs sm:text-sm">
                        <div className="flex items-center gap-1">
                          <span className="text-sm font-medium">
                            {employeeData?.isLoading ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              computeGeofenceEmployeeCount(geofence)
                            )}
                          </span>
                          <span className="text-xs text-gray-500">assigned</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleEdit(geofence)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleDelete(geofence)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* API Logs Table with Filters and Pagination */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Google Maps API Call History ({apiLogsResponse?.total || apiLogs.length})</CardTitle>
              <p className="text-sm text-muted-foreground mt-1">
                View and filter Google Maps API call history
              </p>
            </div>
            <div className="flex items-center gap-2">
              {(selectedType !== "all" || selectedEndpoint !== "all" || 
                (dateRange.from && dateRange.from.getTime() !== subDays(new Date(), 7).getTime()) ||
                (dateRange.to && dateRange.to.getTime() !== new Date().setHours(23, 59, 59, 999))) && (
                <Button
                  variant="outline"
                  onClick={clearFilters}
                  data-testid="button-clear-filters"
                  className="flex items-center gap-2"
                >
                  <X className="h-4 w-4" />
                  Clear Filters
                </Button>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Filters */}
          <div className="border rounded-lg p-4 space-y-4">
            <div className="flex items-center gap-2 mb-3">
              <Filter className="h-4 w-4" />
              <h4 className="text-sm font-medium">Filters</h4>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {/* Date Range Filter */}
              <div className="space-y-2">
                <label className="text-sm font-medium">Date Range</label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className="w-full justify-start text-left font-normal"
                      data-testid="button-date-range"
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {dateRange.from ? (
                        dateRange.to ? (
                          <>
                            {format(dateRange.from, "MMM dd")} -{" "}
                            {format(dateRange.to, "MMM dd, yyyy")}
                          </>
                        ) : (
                          format(dateRange.from, "MMM dd, yyyy")
                        )
                      ) : (
                        <span>Pick a date</span>
                      )}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      initialFocus
                      mode="range"
                      defaultMonth={dateRange.from}
                      selected={dateRange}
                      onSelect={(range) => {
                        if (range?.from && range?.to) {
                          setDateRange({ from: range.from, to: range.to });
                          handleFilterChange();
                        }
                      }}
                      numberOfMonths={2}
                      data-testid="calendar-date-range"
                    />
                  </PopoverContent>
                </Popover>
              </div>

              {/* Type Filter */}
              <div className="space-y-2">
                <label className="text-sm font-medium">Type</label>
                <Select
                  value={selectedType}
                  onValueChange={(value) => {
                    setSelectedType(value);
                    handleFilterChange();
                  }}
                >
                  <SelectTrigger data-testid="select-type">
                    <SelectValue placeholder="All types" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all" data-testid="select-type-all">All types</SelectItem>
                    {filters?.types?.map((type) => (
                      <SelectItem 
                        key={type} 
                        value={type}
                        data-testid={`select-type-${type}`}
                      >
                        {type}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Endpoint Filter */}
              <div className="space-y-2">
                <label className="text-sm font-medium">Endpoint</label>
                <Select
                  value={selectedEndpoint}
                  onValueChange={(value) => {
                    setSelectedEndpoint(value);
                    handleFilterChange();
                  }}
                >
                  <SelectTrigger data-testid="select-endpoint">
                    <SelectValue placeholder="All endpoints" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all" data-testid="select-endpoint-all">All endpoints</SelectItem>
                    {filters?.endpoints?.map((endpoint) => (
                      <SelectItem 
                        key={endpoint} 
                        value={endpoint}
                        data-testid={`select-endpoint-${endpoint}`}
                      >
                        {endpoint}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Page Size Filter */}
              <div className="space-y-2">
                <label className="text-sm font-medium">Page Size</label>
                <Select
                  value={pageSize.toString()}
                  onValueChange={(value) => {
                    setPageSize(parseInt(value));
                    setCurrentPage(1);
                  }}
                >
                  <SelectTrigger data-testid="select-page-size">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="10" data-testid="select-page-size-10">10</SelectItem>
                    <SelectItem value="20" data-testid="select-page-size-20">20</SelectItem>
                    <SelectItem value="50" data-testid="select-page-size-50">50</SelectItem>
                    <SelectItem value="100" data-testid="select-page-size-100">100</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* API Logs Table */}
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-xs sm:text-sm font-medium">Time</TableHead>
                  <TableHead className="text-xs sm:text-sm font-medium">Type</TableHead>
                  <TableHead className="text-xs sm:text-sm font-medium">Endpoint</TableHead>
                  <TableHead className="text-xs sm:text-sm font-medium">Status</TableHead>
                  <TableHead className="text-xs sm:text-sm font-medium">Details</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {apiLogs.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center text-gray-500 py-8">
                      No API calls logged yet. Interact with the map to see API activity.
                    </TableCell>
                  </TableRow>
                ) : (
                  apiLogs.map((log) => (
                    <TableRow key={log.id}>
                      <TableCell className="text-xs sm:text-sm font-mono">{log.timestamp}</TableCell>
                      <TableCell className="text-xs sm:text-sm">
                        <div className="flex items-center gap-2">
                          {log.type === 'autocomplete' && <Search className="h-4 w-4 text-green-500" />}
                          {log.type === 'reverse-geocode' && <MapPin className="h-4 w-4 text-orange-500" />}
                          {log.type === 'map-init' && <Globe className="h-4 w-4 text-blue-500" />}
                          {!['autocomplete', 'reverse-geocode', 'map-init'].includes(log.type) && <Globe className="h-4 w-4 text-gray-500" />}
                          {log.type}
                        </div>
                      </TableCell>
                      <TableCell className="text-xs sm:text-sm font-mono">{log.endpoint}</TableCell>
                      <TableCell>
                        {log.status.toLowerCase() === 'success' ? (
                          <Badge variant="default" className="bg-green-100 text-green-800 border-green-200">
                            <CheckCircle2 className="h-3 w-3 mr-1" />
                            Success
                          </Badge>
                        ) : (
                          <Badge variant="destructive" className="bg-red-100 text-red-800 border-red-200">
                            <AlertCircle className="h-3 w-3 mr-1" />
                            Error
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-xs sm:text-sm text-gray-600">{log.details}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          {apiLogsResponse && apiLogsResponse.total > pageSize && (
            <div className="flex justify-center">
              <Pagination>
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious 
                      onClick={() => currentPage > 1 && handlePageChange(currentPage - 1)}
                      className={currentPage <= 1 ? "pointer-events-none opacity-50" : "cursor-pointer"}
                      data-testid="button-prev-page"
                    />
                  </PaginationItem>
                  
                  {Array.from({ length: Math.ceil(apiLogsResponse.total / pageSize) }, (_, i) => i + 1)
                    .filter(page => 
                      page === 1 || 
                      page === Math.ceil(apiLogsResponse.total / pageSize) ||
                      Math.abs(page - currentPage) <= 1
                    )
                    .map((page, index, array) => (
                      <React.Fragment key={`page-${page}`}>
                        {index > 0 && array[index - 1] !== page - 1 && (
                          <PaginationItem key={`ellipsis-${page}`}>
                            <PaginationEllipsis />
                          </PaginationItem>
                        )}
                        <PaginationItem key={page}>
                          <PaginationLink
                            onClick={() => handlePageChange(page)}
                            isActive={currentPage === page}
                            className="cursor-pointer"
                            data-testid={`button-page-${page}`}
                          >
                            {page}
                          </PaginationLink>
                        </PaginationItem>
                      </React.Fragment>
                    ))
                  }
                  
                  <PaginationItem>
                    <PaginationNext 
                      onClick={() => currentPage < Math.ceil(apiLogsResponse.total / pageSize) && handlePageChange(currentPage + 1)}
                      className={currentPage >= Math.ceil(apiLogsResponse.total / pageSize) ? "pointer-events-none opacity-50" : "cursor-pointer"}
                      data-testid="button-next-page"
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Delete Confirmation Modal */}
      <AlertDialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Geofence</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{geofenceToDelete?.name}"? 
              This action cannot be undone and the geofence will be permanently removed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => {
              setDeleteConfirmOpen(false);
              setGeofenceToDelete(null);
            }}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-red-600 hover:bg-red-700">
              Delete Geofence
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}