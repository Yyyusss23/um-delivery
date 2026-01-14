// Google Maps configuration for UM Delivery
// UM Malaysia approximate center coordinates
export const UM_CAMPUS_CENTER = {
    lat: 3.1209,
    lng: 101.6559,
};

export const DEFAULT_ZOOM = 16;

// Map container style
export const mapContainerStyle = {
    width: '100%',
    height: '100%',
    borderRadius: '12px',
};

// Map styling - light mode with custom colors
export const mapOptions: google.maps.MapOptions = {
    disableDefaultUI: false,
    zoomControl: true,
    streetViewControl: false,
    mapTypeControl: false,
    fullscreenControl: true,
    styles: [
        {
            featureType: 'poi',
            stylers: [{ visibility: 'simplified' }],
        },
        {
            featureType: 'transit',
            stylers: [{ visibility: 'off' }],
        },
    ],
};

// Location type colors for markers
export const locationTypeColors: Record<string, string> = {
    food: '#ef4444',      // Red
    academic: '#3b82f6',  // Blue
    residential: '#22c55e', // Green
    facility: '#f59e0b',  // Amber
    default: '#6366f1',   // Indigo
};

// Marker icon configurations
// Marker icon configurations
// createMarkerIcon removed to avoid 'google is not defined' errors during SSR or early load
// Icons are strictly defined within components after isLoaded check

// Campus location coordinates (mock - replace with real coordinates)
export const campusLocations: Record<string, { lat: number; lng: number; type: string }> = {
    'Main Gate': { lat: 3.1195, lng: 101.6545, type: 'facility' },
    'Library': { lat: 3.1210, lng: 101.6555, type: 'academic' },
    'Cafeteria': { lat: 3.1220, lng: 101.6540, type: 'food' },
    'Main Cafeteria': { lat: 3.1220, lng: 101.6540, type: 'food' },
    'Hostel A': { lat: 3.1235, lng: 101.6560, type: 'residential' },
    'Hostel B': { lat: 3.1240, lng: 101.6575, type: 'residential' },
    'Engineering Block': { lat: 3.1200, lng: 101.6580, type: 'academic' },
    'Faculty of Science': { lat: 3.1215, lng: 101.6590, type: 'academic' },
    'Sports Complex': { lat: 3.1180, lng: 101.6565, type: 'facility' },
    'Student Center': { lat: 3.1205, lng: 101.6550, type: 'facility' },
    'Administration Building': { lat: 3.1190, lng: 101.6560, type: 'facility' },
};

// Get coordinates for a location name
export const getLocationCoords = (name: string) => {
    return campusLocations[name] || UM_CAMPUS_CENTER;
};
