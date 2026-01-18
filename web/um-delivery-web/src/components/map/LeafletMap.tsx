'use client';

import { useEffect, useState, useMemo, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap, Polyline } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { UM_CAMPUS_CENTER } from '@/lib/mapConfig';
import { renderToStaticMarkup } from 'react-dom/server';
import { MapPin, Navigation, Package, Truck } from 'lucide-react';

// Fix for default Leaflet markers in Next.js
const DefaultIcon = L.icon({
    iconUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
});
L.Marker.prototype.options.icon = DefaultIcon;

// Custom Icons Generator
const createCustomIcon = (type: 'location' | 'driver' | 'order' | 'hub' | 'start' | 'end', color: string) => {
    let iconComponent = <MapPin className="w-5 h-5 text-white" />;

    if (type === 'driver') iconComponent = <Truck className="w-5 h-5 text-white" />;
    if (type === 'order') iconComponent = <Package className="w-5 h-5 text-white" />;
    if (type === 'hub') iconComponent = <Navigation className="w-5 h-5 text-white" />;
    if (type === 'start') iconComponent = <Navigation className="w-5 h-5 text-white" />;
    if (type === 'end') iconComponent = <MapPin className="w-5 h-5 text-white" />;

    const html = renderToStaticMarkup(
        <div className={`w-8 h-8 rounded-full flex items-center justify-center border-2 border-white shadow-md`} style={{ backgroundColor: color }}>
            {iconComponent}
        </div>
    );

    return L.divIcon({
        html,
        className: '',
        iconSize: [32, 32],
        iconAnchor: [16, 32],
        popupAnchor: [0, -32],
    });
};

interface Location {
    code: string;
    name: string;
    type?: string;
    lat: number;
    lng: number;
}

interface RouteDisplayProps {
    coordinates: [number, number][];
    isFallback?: boolean;
}

interface LeafletMapProps {
    locations?: Location[];
    drivers?: any[];
    orders?: any[];
    height?: string;
    className?: string;
    center?: { lat: number; lng: number };
    zoom?: number;
    followDriver?: string | null;
    onLocationSelect?: (code: string) => void;
    onDriverSelect?: (id: string) => void;
    // Route display props
    routeCoordinates?: [number, number][];
    routeIsFallback?: boolean;
    startPoint?: { lat: number; lng: number; label?: string };
    endPoint?: { lat: number; lng: number; label?: string };
}

function MapController({ center, zoom, followDriver, drivers }: { center: { lat: number, lng: number }, zoom: number, followDriver?: string | null, drivers: any[] }) {
    const map = useMap();
    const prevCenterRef = useRef<{ lat: number, lng: number } | null>(null);

    useEffect(() => {
        if (!followDriver) {
            const prev = prevCenterRef.current;
            const isCenterChanged = !prev || Math.abs(prev.lat - center.lat) > 0.000001 || Math.abs(prev.lng - center.lng) > 0.000001;

            if (isCenterChanged) {
                const currentCenter = map.getCenter();
                const dist = map.distance(currentCenter, center);
                const currentZoom = map.getZoom();

                if (dist > 100 || currentZoom !== zoom) {
                    map.flyTo(center, zoom, { duration: 0.8 });
                } else if (dist > 1) {
                    map.panTo(center, { animate: true, duration: 0.5 });
                }

                prevCenterRef.current = center;
            }
        }
    }, [center, zoom, map, followDriver]);

    useEffect(() => {
        if (followDriver) {
            const driver = drivers.find(d => d.id === followDriver);
            if (driver) {
                map.panTo([driver.lat, driver.lng], { animate: true, duration: 0.8 });
            }
        }
    }, [followDriver, drivers, map]);

    return null;
}

// Auto-fit bounds when route is displayed
function RouteFitter({ coordinates }: { coordinates: [number, number][] }) {
    const map = useMap();

    useEffect(() => {
        if (coordinates.length > 0) {
            const bounds = L.latLngBounds(coordinates);
            map.fitBounds(bounds, { padding: [50, 50], maxZoom: 17 });
        }
    }, [coordinates, map]);

    return null;
}

export default function LeafletMap({
    locations = [],
    drivers = [],
    orders = [],
    height = '500px',
    className = '',
    center = UM_CAMPUS_CENTER,
    zoom = 15,
    followDriver,
    onLocationSelect,
    onDriverSelect,
    routeCoordinates = [],
    routeIsFallback = false,
    startPoint,
    endPoint
}: LeafletMapProps) {
    const [isMounted, setIsMounted] = useState(false);

    useEffect(() => {
        setIsMounted(true);
    }, []);

    // Memoize icons
    const locationIcon = useMemo(() => createCustomIcon('location', '#4f46e5'), []);
    const driverActiveIcon = useMemo(() => createCustomIcon('driver', '#3B82F6'), []);
    const driverIdleIcon = useMemo(() => createCustomIcon('driver', '#10b981'), []);
    const orderIcon = useMemo(() => createCustomIcon('order', '#f59e0b'), []);
    const startIcon = useMemo(() => createCustomIcon('start', '#22c55e'), []);
    const endIcon = useMemo(() => createCustomIcon('end', '#ef4444'), []);

    if (!isMounted) return <div style={{ height }} className={`bg-slate-100 animate-pulse rounded-xl ${className}`} />;

    // Route line style
    const routeStyle = routeIsFallback
        ? { color: '#94a3b8', weight: 3, dashArray: '10, 10', opacity: 0.7 }
        : { color: '#4f46e5', weight: 5, opacity: 0.8 };

    return (
        <div style={{ height }} className={`rounded-xl overflow-hidden shadow-lg border border-slate-200 z-0 relative ${className}`}>
            <MapContainer
                center={center}
                zoom={zoom}
                style={{ height: '100%', width: '100%' }}
                scrollWheelZoom={true}
            >
                <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />

                <MapController center={center} zoom={zoom} followDriver={followDriver} drivers={drivers} />

                {/* Route Polyline */}
                {routeCoordinates.length > 0 && (
                    <>
                        <Polyline positions={routeCoordinates} pathOptions={routeStyle} />
                        <RouteFitter coordinates={routeCoordinates} />
                    </>
                )}

                {/* Start Point Marker */}
                {startPoint && (
                    <Marker position={[startPoint.lat, startPoint.lng]} icon={startIcon}>
                        <Popup>
                            <div className="font-semibold text-green-600">Start</div>
                            {startPoint.label && <div className="text-xs">{startPoint.label}</div>}
                        </Popup>
                    </Marker>
                )}

                {/* End Point Marker */}
                {endPoint && (
                    <Marker position={[endPoint.lat, endPoint.lng]} icon={endIcon}>
                        <Popup>
                            <div className="font-semibold text-red-600">End</div>
                            {endPoint.label && <div className="text-xs">{endPoint.label}</div>}
                        </Popup>
                    </Marker>
                )}

                {/* Locations */}
                {locations.map(loc => (
                    <Marker
                        key={`loc-${loc.code}`}
                        position={[loc.lat, loc.lng]}
                        icon={locationIcon}
                        eventHandlers={{ click: () => onLocationSelect?.(loc.code) }}
                    >
                        <Popup>
                            <div className="font-semibold">{loc.name}</div>
                            <div className="text-xs text-slate-500 capitalize">{loc.type}</div>
                        </Popup>
                    </Marker>
                ))}

                {/* Drivers */}
                {drivers.map(driver => (
                    <Marker
                        key={`driver-${driver.id}`}
                        position={[driver.lat, driver.lng]}
                        icon={driver.status === 'delivering' ? driverActiveIcon : driverIdleIcon}
                        zIndexOffset={100}
                        eventHandlers={{ click: () => onDriverSelect?.(driver.id) }}
                    >
                        <Popup>
                            <div className="font-semibold">Driver: {driver.name}</div>
                            <div className="text-xs capitalize">{driver.status}</div>
                        </Popup>
                    </Marker>
                ))}

                {/* Orders */}
                {orders.map(order => (
                    <Marker
                        key={`order-${order.id}`}
                        position={[order.pickupLat || order.lat, order.pickupLng || order.lng]}
                        icon={orderIcon}
                    >
                        <Popup>
                            <div className="font-semibold">{order.code}</div>
                            {order.pickupLocation && <div className="text-xs">Pickup: {order.pickupLocation}</div>}
                        </Popup>
                    </Marker>
                ))}

            </MapContainer>
        </div>
    );
}

