'use client';

import { useLoadScript, GoogleMap, Marker, InfoWindow } from '@react-google-maps/api';
import { useState, useCallback, useMemo } from 'react';
import { UM_CAMPUS_CENTER, DEFAULT_ZOOM, mapContainerStyle, mapOptions, locationTypeColors } from '@/lib/mapConfig';
import { MapPlaceholder } from './MapPlaceholder';

interface Location {
    code: string;
    name: string;
    type?: string;
    lat: number;
    lng: number;
}

interface CampusMapProps {
    locations: Location[];
    selectedLocation?: string | null;
    onLocationSelect?: (locationCode: string) => void;
    className?: string;
    height?: string;
    showInfoWindows?: boolean;
}

export function CampusMap(props: CampusMapProps) {
    const rawKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
    const googleMapsApiKey = rawKey?.trim() || '';

    // Check if key is present and looks valid (must start with AIza for Google Maps)
    const hasApiKey = googleMapsApiKey.length > 0 &&
        !googleMapsApiKey.includes('YOUR_API_KEY') &&
        googleMapsApiKey !== 'undefined' &&
        googleMapsApiKey !== 'null' &&
        googleMapsApiKey.startsWith('AIza');

    if (!hasApiKey) {
        return <MapPlaceholder className={props.className} height={props.height} state="missing-key" />;
    }

    return <CampusMapContent {...props} apiKey={googleMapsApiKey} />;
}

function CampusMapContent({
    locations,
    selectedLocation,
    onLocationSelect,
    className = '',
    height = '500px',
    showInfoWindows = true,
    apiKey
}: CampusMapProps & { apiKey: string }) {
    const [activeMarker, setActiveMarker] = useState<string | null>(null);

    const { isLoaded, loadError } = useLoadScript({
        googleMapsApiKey: apiKey,
        preventGoogleFontsLoading: true,
    });

    const center = useMemo(() => UM_CAMPUS_CENTER, []);

    const handleMarkerClick = useCallback((locationCode: string) => {
        setActiveMarker(locationCode);
        onLocationSelect?.(locationCode);
    }, [onLocationSelect]);

    const getMarkerIcon = (location: Location, isSelected: boolean) => {
        const color = locationTypeColors[location.type?.toLowerCase() || 'default'] || locationTypeColors.default;
        return {
            path: 'M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z',
            fillColor: isSelected ? '#4f46e5' : color,
            fillOpacity: 1,
            strokeColor: '#ffffff',
            strokeWeight: 2,
            scale: isSelected ? 2 : 1.5,
            anchor: { x: 12, y: 22 } as google.maps.Point,
        };
    };

    if (loadError) {
        return <MapPlaceholder className={className} height={height} state="error" />;
    }

    if (!isLoaded) {
        return <MapPlaceholder className={className} height={height} state="loading" />;
    }

    return (
        <div className={`rounded-xl overflow-hidden shadow-lg ${className}`} style={{ height }}>
            <GoogleMap
                mapContainerStyle={{ ...mapContainerStyle, height: '100%' }}
                center={center}
                zoom={DEFAULT_ZOOM}
                options={mapOptions}
            >
                {locations.map((location) => (
                    <Marker
                        key={location.code}
                        position={{ lat: location.lat, lng: location.lng }}
                        icon={getMarkerIcon(location, selectedLocation === location.code)}
                        onClick={() => handleMarkerClick(location.code)}
                    />
                ))}

                {showInfoWindows && activeMarker && (
                    <InfoWindow
                        position={locations.find(l => l.code === activeMarker)!}
                        onCloseClick={() => setActiveMarker(null)}
                    >
                        <div className="p-2">
                            <h3 className="font-semibold text-slate-800">
                                {locations.find(l => l.code === activeMarker)?.name}
                            </h3>
                            <p className="text-xs text-slate-500 capitalize mt-1">
                                {locations.find(l => l.code === activeMarker)?.type || 'Location'}
                            </p>
                        </div>
                    </InfoWindow>
                )}
            </GoogleMap>
        </div>
    );
}
