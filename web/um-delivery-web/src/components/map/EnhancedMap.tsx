'use client';

import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import { Icon, DivIcon } from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useState, useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';
import { MapPlaceholder } from './MapPlaceholder';

// Fix for default Leaflet marker icons in Next.js
const defaultIcon = new Icon({
    iconUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon.png',
    iconRetinaUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon-2x.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
});

// Custom Icons
const createDriverIcon = (status: string, heading?: number) => {
    const color = status === 'delivering' ? '#3B82F6' : '#10B981';

    return new DivIcon({
        className: 'custom-driver-icon',
        html: `
            <div style="
                background-color: ${color};
                width: 30px;
                height: 30px;
                border-radius: 50%;
                border: 2px solid white;
                box-shadow: 0 2px 4px rgba(0,0,0,0.2);
                display: flex;
                align-items: center;
                justify-content: center;
                transform: rotate(${heading || 0}deg);
            ">
                ${status === 'delivering' ?
                '<svg width="16" height="16" viewBox="0 0 24 24" fill="white"><path d="M12 2L22 22H2L12 2Z"/></svg>' :
                '<div style="width: 8px; height: 8px; background: white; border-radius: 50%;"></div>'
            }
            </div>
        `,
        iconSize: [30, 30],
        iconAnchor: [15, 15],
    });
};

const createLocationIcon = (type: string, isSelected: boolean) => {
    const color = isSelected ? '#4f46e5' : '#6366f1';
    return new DivIcon({
        className: 'custom-location-icon',
        html: `
            <div style="
                background-color: ${color};
                width: 24px;
                height: 24px;
                border-radius: 50%;
                border: 2px solid white;
                box-shadow: 0 2px 4px rgba(0,0,0,0.2);
                display: flex;
                align-items: center;
                justify-content: center;
            ">
                <div style="width: 6px; height: 6px; background: white; border-radius: 50%;"></div>
            </div>
        `,
        iconSize: [24, 24],
        iconAnchor: [12, 12],
    });
};

interface EnhancedMapProps {
    locations?: Array<{ code: string; name: string; type?: string; lat: number; lng: number }>;
    drivers?: Array<{ id: string; name: string; lat: number; lng: number; status: 'available' | 'delivering' | 'offline'; heading?: number }>;
    orders?: Array<{ id: string; code: string; pickupLat: number; pickupLng: number; deliveryLat: number; deliveryLng: number; status: string; isUrgent?: boolean }>;
    routePath?: Array<{ lat: number; lng: number }>; // New prop for real route
    selectedLocation?: string | null;
    selectedDriver?: string | null;
    followDriver?: string | null;
    onLocationSelect?: (code: string) => void;
    onDriverSelect?: (id: string) => void;
    className?: string;
    height?: string;
    showClustering?: boolean;
}

// Component to handle map center updates
function MapUpdater({ center, zoom }: { center: [number, number]; zoom: number }) {
    const map = useMap();
    useEffect(() => {
        map.setView(center, zoom);
    }, [center, zoom, map]);
    return null;
}

export function EnhancedMap({
    locations = [],
    drivers = [],
    orders = [],
    routePath, // Destructure here
    selectedLocation,
    selectedDriver,
    followDriver, // currently not auto-panning in this simplified logic, but props kept for compatibility
    onLocationSelect,
    onDriverSelect,
    className = '',
    height = '500px',
}: EnhancedMapProps) {
    // Default center (UM Campus)
    const defaultCenter: [number, number] = [3.1209, 101.6538];
    const [isMounted, setIsMounted] = useState(false);

    useEffect(() => {
        setIsMounted(true);
    }, []);

    if (!isMounted) {
        return <MapPlaceholder className={className} height={height} state="loading" />;
    }

    return (
        <div className={cn("rounded-xl overflow-hidden shadow-lg relative z-0", className)} style={{ height }}>
            <MapContainer
                center={defaultCenter}
                zoom={15}
                style={{ height: '100%', width: '100%' }}
                scrollWheelZoom={true}
            >
                <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />

                {/* Locations */}
                {locations.map(loc => (
                    <Marker
                        key={loc.code}
                        position={[loc.lat, loc.lng]}
                        icon={createLocationIcon(loc.type || 'default', selectedLocation === loc.code)}
                        eventHandlers={{
                            click: () => onLocationSelect?.(loc.code),
                        }}
                    >
                        <Popup>
                            <div className="text-sm font-semibold">{loc.name}</div>
                            <div className="text-xs text-slate-500 capitalize">{loc.type}</div>
                        </Popup>
                    </Marker>
                ))}

                {/* Drivers */}
                {drivers.map(driver => (
                    <Marker
                        key={driver.id}
                        position={[driver.lat, driver.lng]}
                        icon={createDriverIcon(driver.status, driver.heading)}
                        eventHandlers={{
                            click: () => onDriverSelect?.(driver.id),
                        }}
                    >
                        <Popup>
                            <div className="text-sm font-semibold">{driver.name}</div>
                            <div className="text-xs text-slate-500 capitalize">{driver.status}</div>
                        </Popup>
                    </Marker>
                ))}

                {/* Orders (Pickup & Delivery) */}
                {orders.map(order => (
                    <div key={order.id}>
                        {/* Pickup Marker */}
                        <Marker
                            position={[order.pickupLat, order.pickupLng]}
                            icon={new DivIcon({
                                className: 'order-pickup-icon',
                                html: `<div style="background-color: #10B981; width: 14px; height: 14px; border-radius: 50%; border: 3px solid white; box-shadow: 0 0 4px rgba(0,0,0,0.4);"></div>`,
                                iconSize: [14, 14]
                            })}
                        >
                            <Popup>Pickup: {order.code}</Popup>
                        </Marker>

                        {/* Delivery Marker */}
                        <Marker
                            position={[order.deliveryLat, order.deliveryLng]}
                            icon={new DivIcon({
                                className: 'order-delivery-icon',
                                html: `<div style="background-color: #EF4444; width: 14px; height: 14px; border-radius: 50%; border: 3px solid white; box-shadow: 0 0 4px rgba(0,0,0,0.4);"></div>`,
                                iconSize: [14, 14]
                            })}
                        >
                            <Popup>Delivery: {order.code}</Popup>
                        </Marker>

                        {/* Line connecting points */}
                        {/* If real route path exists, render it. Otherwise, fallback to straight dashed line */}
                        <Polyline
                            positions={
                                (orders.length === 1 && orders[0].id === order.id && routePath && routePath.length > 0)
                                    ? routePath.map(p => [p.lat, p.lng])
                                    : [
                                        [order.pickupLat, order.pickupLng],
                                        [order.deliveryLat, order.deliveryLng]
                                    ]
                            }
                            pathOptions={{
                                color: (orders.length === 1 && orders[0].id === order.id && routePath && routePath.length > 0) ? '#4f46e5' : '#6366f1',
                                weight: 5, // Bolder line
                                dashArray: (orders.length === 1 && orders[0].id === order.id && routePath && routePath.length > 0) ? undefined : '5, 10',
                                opacity: 0.8
                            }}
                        />
                    </div>
                ))}
            </MapContainer>
        </div>
    );
}

// Hook shim for compatibility with existing code
export function useFollowMode() {
    return {
        followingDriverId: null,
        startFollowing: () => { },
        stopFollowing: () => { },
        toggleFollowing: () => { },
        isFollowing: () => false,
    };
}
