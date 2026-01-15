'use client';

import { useEffect, useState, useMemo, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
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

// Custom Icons Generator (Moved outside to be pure, but we Memoize the result in component)
// We will simply use fixed icons for now to avoid re-rendering heavy SVG markup
const createCustomIcon = (type: 'location' | 'driver' | 'order' | 'hub', color: string) => {
    let iconComponent = <MapPin className="w-5 h-5 text-white" />;

    if (type === 'driver') iconComponent = <Truck className="w-5 h-5 text-white" />;
    if (type === 'order') iconComponent = <Package className="w-5 h-5 text-white" />;
    if (type === 'hub') iconComponent = <Navigation className="w-5 h-5 text-white" />;

    const html = renderToStaticMarkup(
        <div className={`w-8 h-8 rounded-full flex items-center justify-center border-2 border-white shadow-md`} style={{ backgroundColor: color }}>
            {iconComponent}
        </div>
    );

    return L.divIcon({
        html,
        className: '', // Remove default leaflet class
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

interface LeafletMapProps {
    locations?: Location[];
    drivers?: any[]; // Renamed from riders
    orders?: any[];
    height?: string;
    className?: string;
    center?: { lat: number; lng: number };
    zoom?: number;
    followDriver?: string | null; // Renamed from followRider
    onLocationSelect?: (code: string) => void;
    onDriverSelect?: (id: string) => void; // Renamed from onRiderSelect
}

// ... (imports remain)
function MapController({ center, zoom, followDriver, drivers }: { center: { lat: number, lng: number }, zoom: number, followDriver?: string | null, drivers: any[] }) {
    const map = useMap();
    const prevCenterRef = useRef<{ lat: number, lng: number } | null>(null);

    // Handle Center/Zoom updates
    useEffect(() => {
        if (!followDriver) {
            // Only move if the PROP center actually changed significantly from our last known prop center
            // This prevents the map from fighting with user drag if the prop re-renders with same values
            const prev = prevCenterRef.current;
            const isCenterChanged = !prev || Math.abs(prev.lat - center.lat) > 0.000001 || Math.abs(prev.lng - center.lng) > 0.000001;

            if (isCenterChanged) {
                const currentCenter = map.getCenter();
                const dist = map.distance(currentCenter, center);
                const currentZoom = map.getZoom();

                // If distance is large (>100m) or zoom changed, fly
                // If small distance (e.g. tracking or slight adjustment), just pan or setView
                if (dist > 100 || currentZoom !== zoom) {
                    map.flyTo(center, zoom, { duration: 0.8 });
                } else if (dist > 1) { // Ignore tiny jitters
                    // For small moves, use faster pan
                    map.panTo(center, { animate: true, duration: 0.5 });
                }

                prevCenterRef.current = center;
            }
        }
    }, [center, zoom, map, followDriver]);

    // Handle Follow Mode
    useEffect(() => {
        if (followDriver) {
            const driver = drivers.find(d => d.id === followDriver);
            if (driver) {
                // Smoother follow
                map.panTo([driver.lat, driver.lng], { animate: true, duration: 0.8 });
            }
        }
    }, [followDriver, drivers, map]);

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
    onDriverSelect
}: LeafletMapProps) {
    const [isMounted, setIsMounted] = useState(false);

    useEffect(() => {
        setIsMounted(true);
    }, []);

    // Memoize icons to prevent re-creation on every render
    const locationIcon = useMemo(() => createCustomIcon('location', '#4f46e5'), []);
    const driverActiveIcon = useMemo(() => createCustomIcon('driver', '#3B82F6'), []);
    const driverIdleIcon = useMemo(() => createCustomIcon('driver', '#10b981'), []);
    const orderIcon = useMemo(() => createCustomIcon('order', '#f59e0b'), []);

    if (!isMounted) return <div style={{ height }} className={`bg-slate-100 animate-pulse rounded-xl ${className}`} />;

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
