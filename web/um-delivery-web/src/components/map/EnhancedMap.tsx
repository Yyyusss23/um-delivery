'use client';

import { useLoadScript, GoogleMap, Marker, InfoWindow, MarkerClusterer } from '@react-google-maps/api';
import { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { UM_CAMPUS_CENTER, DEFAULT_ZOOM, mapContainerStyle, mapOptions, locationTypeColors } from '@/lib/mapConfig';
import { cn } from '@/lib/utils';
import { MapPlaceholder } from './MapPlaceholder';

// ==========================================
// Types
// ==========================================

interface Location {
    code: string;
    name: string;
    type?: string;
    lat: number;
    lng: number;
}

interface RiderMarker {
    id: string;
    name: string;
    lat: number;
    lng: number;
    status: 'available' | 'delivering' | 'offline';
    heading?: number; // Direction in degrees
    lastUpdate?: Date;
}

interface OrderMarker {
    id: string;
    code: string;
    pickupLat: number;
    pickupLng: number;
    deliveryLat: number;
    deliveryLng: number;
    status: string;
    isUrgent?: boolean;
}

interface EnhancedMapProps {
    locations?: Location[];
    riders?: RiderMarker[];
    orders?: OrderMarker[];
    selectedLocation?: string | null;
    selectedRider?: string | null;
    followRider?: string | null;
    onLocationSelect?: (code: string) => void;
    onRiderSelect?: (id: string) => void;
    className?: string;
    height?: string;
    showClustering?: boolean;
    clusterZoomThreshold?: number;
}

// ==========================================
// Rider Status Colors
// ==========================================

const RIDER_STATUS_COLORS = {
    available: '#10B981', // Green
    delivering: '#3B82F6', // Blue
    offline: '#9CA3AF', // Gray
};

// ==========================================
// Enhanced Map Component
// ==========================================

export function EnhancedMap(props: EnhancedMapProps) {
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

    return <EnhancedMapContent {...props} apiKey={googleMapsApiKey} />;
}

function EnhancedMapContent({
    locations = [],
    riders = [],
    orders = [],
    selectedLocation,
    selectedRider,
    followRider,
    onLocationSelect,
    onRiderSelect,
    className = '',
    height = '500px',
    showClustering = true,
    clusterZoomThreshold = 14,
    apiKey
}: EnhancedMapProps & { apiKey: string }) {
    const [activeMarker, setActiveMarker] = useState<{ type: 'location' | 'rider'; id: string } | null>(null);
    const [mapInstance, setMapInstance] = useState<google.maps.Map | null>(null);
    const [currentZoom, setCurrentZoom] = useState(DEFAULT_ZOOM);
    const riderPositionsRef = useRef<Map<string, { lat: number; lng: number }>>(new Map());
    const animationFrameRef = useRef<number | null>(null);

    const { isLoaded, loadError } = useLoadScript({
        googleMapsApiKey: apiKey,
    });

    const center = useMemo(() => UM_CAMPUS_CENTER, []);

    // ==========================================
    // Follow Mode: Auto-pan to rider
    // ==========================================

    useEffect(() => {
        if (!mapInstance || !followRider) return;

        const rider = riders.find(r => r.id === followRider);
        if (!rider) return;

        // Smooth pan to rider
        mapInstance.panTo({ lat: rider.lat, lng: rider.lng });
    }, [mapInstance, followRider, riders]);

    // ==========================================
    // Rider Marker Interpolation (smooth movement)
    // ==========================================

    const interpolateRiderPosition = useCallback((
        riderId: string,
        targetLat: number,
        targetLng: number
    ): { lat: number; lng: number } => {
        const currentPos = riderPositionsRef.current.get(riderId);

        if (!currentPos) {
            // First position, no interpolation
            riderPositionsRef.current.set(riderId, { lat: targetLat, lng: targetLng });
            return { lat: targetLat, lng: targetLng };
        }

        // Calculate distance
        const latDiff = targetLat - currentPos.lat;
        const lngDiff = targetLng - currentPos.lng;
        const distance = Math.sqrt(latDiff * latDiff + lngDiff * lngDiff);

        // If jump > ~500m (roughly 0.005 in lat/lng), fade out/in instead of animate
        if (distance > 0.005) {
            riderPositionsRef.current.set(riderId, { lat: targetLat, lng: targetLng });
            return { lat: targetLat, lng: targetLng };
        }

        // Smooth interpolation (lerp)
        const lerpFactor = 0.1; // 10% per frame for smooth movement
        const newLat = currentPos.lat + latDiff * lerpFactor;
        const newLng = currentPos.lng + lngDiff * lerpFactor;

        riderPositionsRef.current.set(riderId, { lat: newLat, lng: newLng });
        return { lat: newLat, lng: newLng };
    }, []);

    // Run animation loop for smooth rider movement
    useEffect(() => {
        if (!isLoaded) return;

        const animate = () => {
            riders.forEach(rider => {
                interpolateRiderPosition(rider.id, rider.lat, rider.lng);
            });
            animationFrameRef.current = requestAnimationFrame(animate);
        };

        animationFrameRef.current = requestAnimationFrame(animate);

        return () => {
            if (animationFrameRef.current) {
                cancelAnimationFrame(animationFrameRef.current);
            }
        };
    }, [isLoaded, riders, interpolateRiderPosition]);

    // ==========================================
    // Marker Icons
    // ==========================================

    const getLocationIcon = useCallback((location: Location, isSelected: boolean) => {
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
    }, []);

    const getRiderIcon = useCallback((rider: RiderMarker, isSelected: boolean) => {
        const color = RIDER_STATUS_COLORS[rider.status];
        const scale = isSelected ? 1.8 : 1.4;

        // Circle with direction arrow for delivering riders
        if (rider.status === 'delivering' && rider.heading !== undefined) {
            return {
                path: google.maps.SymbolPath.FORWARD_CLOSED_ARROW,
                fillColor: color,
                fillOpacity: 1,
                strokeColor: '#ffffff',
                strokeWeight: 2,
                scale: scale * 5,
                rotation: rider.heading,
            };
        }

        // Simple circle for available/offline
        return {
            path: google.maps.SymbolPath.CIRCLE,
            fillColor: color,
            fillOpacity: 1,
            strokeColor: isSelected ? '#4f46e5' : '#ffffff',
            strokeWeight: isSelected ? 3 : 2,
            scale: scale * 8,
        };
    }, []);

    const getOrderPickupIcon = useCallback((order: OrderMarker) => ({
        path: 'M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z',
        fillColor: '#10B981', // Green for pickup
        fillOpacity: 1,
        strokeColor: order.isUrgent ? '#EF4444' : '#ffffff',
        strokeWeight: order.isUrgent ? 3 : 2,
        scale: 1.5,
        anchor: { x: 12, y: 22 } as google.maps.Point,
    }), []);

    const getOrderDeliveryIcon = useCallback((order: OrderMarker) => ({
        path: 'M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z',
        fillColor: '#EF4444', // Red for delivery
        fillOpacity: 1,
        strokeColor: order.isUrgent ? '#EF4444' : '#ffffff',
        strokeWeight: order.isUrgent ? 3 : 2,
        scale: 1.5,
        anchor: { x: 12, y: 22 } as google.maps.Point,
    }), []);

    // ==========================================
    // Event Handlers
    // ==========================================

    const handleLocationClick = useCallback((code: string) => {
        setActiveMarker({ type: 'location', id: code });
        onLocationSelect?.(code);
    }, [onLocationSelect]);

    const handleRiderClick = useCallback((id: string) => {
        setActiveMarker({ type: 'rider', id });
        onRiderSelect?.(id);
    }, [onRiderSelect]);

    const handleZoomChanged = useCallback(() => {
        if (mapInstance) {
            setCurrentZoom(mapInstance.getZoom() || DEFAULT_ZOOM);
        }
    }, [mapInstance]);

    const handleMapLoad = useCallback((map: google.maps.Map) => {
        setMapInstance(map);
    }, []);

    // ==========================================
    // Render States
    // ==========================================

    if (loadError) {
        return <MapPlaceholder className={className} height={height} state="error" />;
    }

    if (!isLoaded) {
        return <MapPlaceholder className={className} height={height} state="loading" />;
    }

    // Determine if we should cluster (zoom < threshold)
    const shouldCluster = showClustering && currentZoom < clusterZoomThreshold;

    // Get location markers
    const locationMarkers = locations.map((location) => (
        <Marker
            key={`loc-${location.code}`}
            position={{ lat: location.lat, lng: location.lng }}
            icon={getLocationIcon(location, selectedLocation === location.code)}
            onClick={() => handleLocationClick(location.code)}
            title={location.name}
        />
    ));

    return (
        <div className={cn("rounded-xl overflow-hidden shadow-lg relative", className)} style={{ height }}>
            {/* Follow Mode Badge */}
            {followRider && (
                <div className="absolute top-4 left-4 z-10 px-3 py-1.5 bg-blue-500 text-white rounded-full text-sm font-medium shadow-lg">
                    Following {riders.find(r => r.id === followRider)?.name || 'Rider'}
                </div>
            )}

            <GoogleMap
                mapContainerStyle={{ ...mapContainerStyle, height: '100%' }}
                center={center}
                zoom={DEFAULT_ZOOM}
                options={mapOptions}
                onLoad={handleMapLoad}
                onZoomChanged={handleZoomChanged}
            >
                {/* Location Markers (optionally clustered) */}
                {shouldCluster && locations.length > 5 ? (
                    <MarkerClusterer>
                        {(clusterer) => (
                            <>
                                {locations.map((location) => (
                                    <Marker
                                        key={`loc-${location.code}`}
                                        position={{ lat: location.lat, lng: location.lng }}
                                        icon={getLocationIcon(location, selectedLocation === location.code)}
                                        onClick={() => handleLocationClick(location.code)}
                                        title={location.name}
                                        clusterer={clusterer}
                                    />
                                ))}
                            </>
                        )}
                    </MarkerClusterer>
                ) : (
                    locationMarkers
                )}

                {/* Order Markers */}
                {orders.map((order) => (
                    <>
                        <Marker
                            key={`order-pickup-${order.id}`}
                            position={{ lat: order.pickupLat, lng: order.pickupLng }}
                            icon={getOrderPickupIcon(order)}
                            title={`Pickup: ${order.code}`}
                        />
                        <Marker
                            key={`order-delivery-${order.id}`}
                            position={{ lat: order.deliveryLat, lng: order.deliveryLng }}
                            icon={getOrderDeliveryIcon(order)}
                            title={`Delivery: ${order.code}`}
                        />
                    </>
                ))}

                {/* Rider Markers with interpolated positions */}
                {riders.map((rider) => {
                    const interpolatedPos = riderPositionsRef.current.get(rider.id) || { lat: rider.lat, lng: rider.lng };
                    return (
                        <Marker
                            key={`rider-${rider.id}`}
                            position={interpolatedPos}
                            icon={getRiderIcon(rider, selectedRider === rider.id)}
                            onClick={() => handleRiderClick(rider.id)}
                            title={rider.name}
                            zIndex={selectedRider === rider.id ? 1000 : 100}
                        />
                    );
                })}

                {/* Info Windows */}
                {activeMarker?.type === 'location' && (
                    <InfoWindow
                        position={locations.find(l => l.code === activeMarker.id)!}
                        onCloseClick={() => setActiveMarker(null)}
                    >
                        <div className="p-2">
                            <h3 className="font-semibold text-slate-800">
                                {locations.find(l => l.code === activeMarker.id)?.name}
                            </h3>
                            <p className="text-xs text-slate-500 capitalize mt-1">
                                {locations.find(l => l.code === activeMarker.id)?.type || 'Location'}
                            </p>
                        </div>
                    </InfoWindow>
                )}

                {activeMarker?.type === 'rider' && (
                    <InfoWindow
                        position={riders.find(r => r.id === activeMarker.id)!}
                        onCloseClick={() => setActiveMarker(null)}
                    >
                        <div className="p-2">
                            <h3 className="font-semibold text-slate-800">
                                {riders.find(r => r.id === activeMarker.id)?.name}
                            </h3>
                            <p className="text-xs text-slate-500 capitalize mt-1">
                                {riders.find(r => r.id === activeMarker.id)?.status}
                            </p>
                        </div>
                    </InfoWindow>
                )}
            </GoogleMap>
        </div>
    );
}

// ==========================================
// useFollowMode Hook
// ==========================================

export function useFollowMode() {
    const [followingRiderId, setFollowingRiderId] = useState<string | null>(null);

    const startFollowing = useCallback((riderId: string) => {
        setFollowingRiderId(riderId);
    }, []);

    const stopFollowing = useCallback(() => {
        setFollowingRiderId(null);
    }, []);

    const toggleFollowing = useCallback((riderId: string) => {
        setFollowingRiderId(current => current === riderId ? null : riderId);
    }, []);

    return {
        followingRiderId,
        startFollowing,
        stopFollowing,
        toggleFollowing,
        isFollowing: (riderId: string) => followingRiderId === riderId,
    };
}
