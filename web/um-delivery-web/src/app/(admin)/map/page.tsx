'use client';

import { useState, useMemo, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { apiClient } from '@/lib/api';
import { Location, LocationType } from '@/lib/types';
import { usePolling } from '@/lib/hooks';
import { MapPin, Navigation, Route, Loader2, Car, Bike, Footprints } from 'lucide-react';
import { LoadingState, ErrorState } from '@/components/states/UIStates';
import { LocationSearch } from '@/components/locations/LocationSearch';
import { UM_CAMPUS_CENTER } from '@/lib/mapConfig';
import { fetchRouteCached, parseRouteCoordinates, formatDistance, formatDuration, RoutingProfile } from '@/lib/routing';

// Dynamic import for Leaflet (No SSR)
const LeafletMap = dynamic(
    () => import('@/components/map/LeafletMap'),
    { ssr: false }
);

const typeColors: Record<LocationType, string> = {
    food: 'bg-orange-500',
    academic: 'bg-blue-500',
    residential: 'bg-green-500',
    facility: 'bg-purple-500',
};

const typeLabels: Record<LocationType, string> = {
    food: 'Food',
    academic: 'Academic',
    residential: 'Residential',
    facility: 'Facility',
};

const profileIcons: Record<RoutingProfile, React.ReactNode> = {
    'driving-car': <Car className="w-4 h-4" />,
    'cycling-regular': <Bike className="w-4 h-4" />,
    'foot-walking': <Footprints className="w-4 h-4" />,
};

const profileLabels: Record<RoutingProfile, string> = {
    'driving-car': 'Drive',
    'cycling-regular': 'Cycle',
    'foot-walking': 'Walk',
};

export default function AdminMapPage() {
    const [search, setSearch] = useState('');
    const [activeFilter, setActiveFilter] = useState<LocationType | 'all'>('all');
    const [selectedLocation, setSelectedLocation] = useState<Location | null>(null);

    // Routing state
    const [startLocation, setStartLocation] = useState<Location | null>(null);
    const [endLocation, setEndLocation] = useState<Location | null>(null);
    const [routeProfile, setRouteProfile] = useState<RoutingProfile>('foot-walking');
    const [routeCoordinates, setRouteCoordinates] = useState<[number, number][]>([]);
    const [routeInfo, setRouteInfo] = useState<{ distance: number; duration: number; isFallback: boolean; cacheHit: boolean } | null>(null);
    const [isRouting, setIsRouting] = useState(false);
    const [routeError, setRouteError] = useState<string | null>(null);

    const { data: locations, error, isLoading } = usePolling({
        fetcher: () => apiClient.getLocations(),
        interval: 0,
    });

    const filteredLocations = useMemo(() => {
        if (!locations) return [];
        return locations.filter((loc) => {
            const matchesSearch = loc.name.toLowerCase().includes(search.toLowerCase()) ||
                loc.code.toLowerCase().includes(search.toLowerCase());
            const matchesFilter = activeFilter === 'all' || loc.type === activeFilter;
            return matchesSearch && matchesFilter;
        });
    }, [locations, search, activeFilter]);

    const mapLocations = useMemo(() => {
        return filteredLocations
            .filter(loc => (loc.coordinates?.lat && loc.coordinates?.lng) || (loc.lat && loc.lng))
            .map(loc => ({
                code: loc.code,
                name: loc.name,
                type: loc.type,
                lat: loc.coordinates?.lat || loc.lat || 0,
                lng: loc.coordinates?.lng || loc.lng || 0,
            }));
    }, [filteredLocations]);

    // Compute route handler
    const computeRoute = useCallback(async () => {
        if (!startLocation || !endLocation) return;

        const startLat = startLocation.coordinates?.lat || startLocation.lat;
        const startLng = startLocation.coordinates?.lng || startLocation.lng;
        const endLat = endLocation.coordinates?.lat || endLocation.lat;
        const endLng = endLocation.coordinates?.lng || endLocation.lng;

        if (!startLat || !startLng || !endLat || !endLng) {
            setRouteError('Invalid coordinates for selected locations');
            return;
        }

        setIsRouting(true);
        setRouteError(null);
        setRouteCoordinates([]);
        setRouteInfo(null);

        try {
            const response = await fetchRouteCached(startLat, startLng, endLat, endLng, routeProfile);

            if (response.success && response.geojson) {
                const coords = parseRouteCoordinates(response.geojson);
                setRouteCoordinates(coords);
                setRouteInfo({
                    distance: response.distanceMeters || 0,
                    duration: response.durationSeconds || 0,
                    isFallback: response.isFallback || false,
                    cacheHit: response.cacheHit || false,
                });
            } else {
                setRouteError(response.error || 'Failed to compute route');
            }
        } catch (err) {
            setRouteError('Routing service unavailable');
        } finally {
            setIsRouting(false);
        }
    }, [startLocation, endLocation, routeProfile]);

    // Clear route
    const clearRoute = useCallback(() => {
        setRouteCoordinates([]);
        setRouteInfo(null);
        setRouteError(null);
        setStartLocation(null);
        setEndLocation(null);
    }, []);

    if (isLoading && !locations) return <LoadingState />;
    if (error && !locations) return <ErrorState message={error.message} />;

    const startPoint = startLocation ? {
        lat: startLocation.coordinates?.lat || startLocation.lat || 0,
        lng: startLocation.coordinates?.lng || startLocation.lng || 0,
        label: startLocation.name,
    } : undefined;

    const endPoint = endLocation ? {
        lat: endLocation.coordinates?.lat || endLocation.lat || 0,
        lng: endLocation.coordinates?.lng || endLocation.lng || 0,
        label: endLocation.name,
    } : undefined;

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold tracking-tight text-slate-900">Campus Map</h1>
                <p className="text-slate-500">{locations?.length || 0} locations</p>
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
                {/* Sidebar */}
                <div className="glass-card rounded-2xl p-6 space-y-6">
                    {/* Routing Panel */}
                    <div className="p-4 bg-gradient-to-br from-indigo-50 to-purple-50 rounded-xl border border-indigo-100">
                        <h3 className="text-sm font-semibold text-indigo-900 mb-3 flex items-center gap-2">
                            <Route className="w-4 h-4" />
                            Route Planner
                        </h3>

                        {/* Start Location */}
                        <div className="mb-3">
                            <label className="text-xs text-slate-600 mb-1 block">From</label>
                            <LocationSearch
                                locations={locations || []}
                                value={startLocation?.name}
                                placeholder="Select start..."
                                onSelect={(loc) => setStartLocation(loc)}
                            />
                        </div>

                        {/* End Location */}
                        <div className="mb-3">
                            <label className="text-xs text-slate-600 mb-1 block">To</label>
                            <LocationSearch
                                locations={locations || []}
                                value={endLocation?.name}
                                placeholder="Select destination..."
                                onSelect={(loc) => setEndLocation(loc)}
                            />
                        </div>

                        {/* Profile Selector */}
                        <div className="flex gap-1 mb-3">
                            {(['foot-walking', 'cycling-regular', 'driving-car'] as RoutingProfile[]).map((profile) => (
                                <button
                                    key={profile}
                                    onClick={() => setRouteProfile(profile)}
                                    className={`flex-1 flex items-center justify-center gap-1 py-2 px-2 rounded-lg text-xs font-medium transition ${routeProfile === profile
                                            ? 'bg-indigo-600 text-white'
                                            : 'bg-white text-slate-600 hover:bg-slate-100'
                                        }`}
                                >
                                    {profileIcons[profile]}
                                    <span className="hidden sm:inline">{profileLabels[profile]}</span>
                                </button>
                            ))}
                        </div>

                        {/* Compute Button */}
                        <button
                            onClick={computeRoute}
                            disabled={!startLocation || !endLocation || isRouting}
                            className="w-full py-2.5 bg-indigo-600 text-white rounded-lg font-medium text-sm hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition"
                        >
                            {isRouting ? (
                                <>
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                    Computing...
                                </>
                            ) : (
                                <>
                                    <Navigation className="w-4 h-4" />
                                    Compute Route
                                </>
                            )}
                        </button>

                        {/* Route Info */}
                        {routeInfo && (
                            <div className="mt-3 p-3 bg-white rounded-lg border border-indigo-100">
                                <div className="flex justify-between text-sm">
                                    <span className="text-slate-600">Distance</span>
                                    <span className="font-semibold text-slate-800">{formatDistance(routeInfo.distance)}</span>
                                </div>
                                <div className="flex justify-between text-sm mt-1">
                                    <span className="text-slate-600">Duration</span>
                                    <span className="font-semibold text-slate-800">{formatDuration(routeInfo.duration)}</span>
                                </div>
                                {routeInfo.isFallback && (
                                    <div className="text-xs text-amber-600 mt-2">
                                        ⚠️ Straight-line fallback (no road route found)
                                    </div>
                                )}
                                {routeInfo.cacheHit && (
                                    <div className="text-xs text-green-600 mt-1">
                                        ✓ Cached route
                                    </div>
                                )}
                                <button
                                    onClick={clearRoute}
                                    className="w-full mt-2 py-1.5 text-xs text-slate-500 hover:text-red-600 transition"
                                >
                                    Clear Route
                                </button>
                            </div>
                        )}

                        {/* Route Error */}
                        {routeError && (
                            <div className="mt-3 p-3 bg-red-50 text-red-600 text-sm rounded-lg">
                                {routeError}
                            </div>
                        )}
                    </div>

                    {/* Type Filters */}
                    <div className="flex flex-wrap gap-2">
                        <button
                            onClick={() => setActiveFilter('all')}
                            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${activeFilter === 'all'
                                ? 'bg-slate-800 text-white'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                }`}
                        >
                            All
                        </button>
                        {(Object.keys(typeLabels) as LocationType[]).map((type) => (
                            <button
                                key={type}
                                onClick={() => setActiveFilter(type)}
                                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${activeFilter === type
                                    ? 'bg-slate-800 text-white'
                                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                    }`}
                            >
                                {typeLabels[type]}
                            </button>
                        ))}
                    </div>

                    {/* Location List */}
                    <div className="space-y-2 max-h-[30vh] overflow-y-auto">
                        {filteredLocations.map((loc) => (
                            <button
                                key={loc.code}
                                onClick={() => setSelectedLocation(loc)}
                                className={`w-full flex items-center gap-3 p-3 rounded-xl text-left transition ${selectedLocation?.code === loc.code
                                    ? 'bg-indigo-50 border-2 border-indigo-500'
                                    : 'hover:bg-slate-50 border-2 border-transparent'
                                    }`}
                            >
                                <div className={`w-3 h-3 rounded-full ${typeColors[loc.type]}`} />
                                <div className="flex-1 min-w-0">
                                    <div className="font-medium text-slate-800 truncate">{loc.name}</div>
                                    <div className="text-xs text-slate-500">{loc.code}</div>
                                </div>
                            </button>
                        ))}
                    </div>

                    {/* Legend */}
                    <div className="pt-4 border-t border-slate-100">
                        <div className="text-xs font-medium text-slate-500 mb-2">Legend</div>
                        <div className="grid grid-cols-2 gap-2">
                            {(Object.keys(typeColors) as LocationType[]).map((type) => (
                                <div key={type} className="flex items-center gap-2">
                                    <div className={`w-2 h-2 rounded-full ${typeColors[type]}`} />
                                    <span className="text-xs text-slate-600">{typeLabels[type]}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Map Area */}
                <div className="lg:col-span-2 glass-card rounded-2xl p-6">
                    <LeafletMap
                        locations={mapLocations}
                        center={selectedLocation ? {
                            lat: selectedLocation.coordinates?.lat || selectedLocation.lat || UM_CAMPUS_CENTER.lat,
                            lng: selectedLocation.coordinates?.lng || selectedLocation.lng || UM_CAMPUS_CENTER.lng,
                        } : UM_CAMPUS_CENTER}
                        zoom={selectedLocation ? 18 : 16}
                        onLocationSelect={(code) => {
                            const loc = locations?.find(l => l.code === code);
                            if (loc) setSelectedLocation(loc);
                        }}
                        height="60vh"
                        routeCoordinates={routeCoordinates}
                        routeIsFallback={routeInfo?.isFallback}
                        startPoint={startPoint}
                        endPoint={endPoint}
                    />

                    {/* Selected Location Info */}
                    {selectedLocation && (
                        <div className="mt-4 p-4 bg-slate-50 rounded-xl">
                            <div className="flex items-center gap-3">
                                <div className={`w-10 h-10 rounded-full ${typeColors[selectedLocation.type]} flex items-center justify-center`}>
                                    <MapPin className="h-5 w-5 text-white" />
                                </div>
                                <div className="flex-1">
                                    <h3 className="font-semibold text-slate-800">{selectedLocation.name}</h3>
                                    <p className="text-sm text-slate-500">
                                        {selectedLocation.code} · <span className="capitalize">{selectedLocation.type}</span>
                                    </p>
                                </div>
                                <div className="flex gap-2">
                                    <button
                                        onClick={() => setStartLocation(selectedLocation)}
                                        className="px-3 py-1.5 bg-green-100 text-green-700 rounded-lg text-xs font-medium hover:bg-green-200 transition"
                                    >
                                        Set Start
                                    </button>
                                    <button
                                        onClick={() => setEndLocation(selectedLocation)}
                                        className="px-3 py-1.5 bg-red-100 text-red-700 rounded-lg text-xs font-medium hover:bg-red-200 transition"
                                    >
                                        Set End
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

