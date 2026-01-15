'use client';

import { useState, useMemo } from 'react';
import dynamic from 'next/dynamic';
import { apiClient } from '@/lib/api';
import { Location, LocationType } from '@/lib/types';
import { usePolling } from '@/lib/hooks';
import { MapPin } from 'lucide-react';
import { LoadingState, ErrorState } from '@/components/states/UIStates';
import { LocationSearch } from '@/components/locations/LocationSearch';
import { UM_CAMPUS_CENTER } from '@/lib/mapConfig';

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

export default function AdminMapPage() {
    const [search, setSearch] = useState('');
    const [activeFilter, setActiveFilter] = useState<LocationType | 'all'>('all');
    const [selectedLocation, setSelectedLocation] = useState<Location | null>(null);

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

    // Convert locations to map format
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

    if (isLoading && !locations) return <LoadingState />;
    if (error && !locations) return <ErrorState message={error.message} />;

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold tracking-tight text-slate-900">Campus Map</h1>
                <p className="text-slate-500">{locations?.length || 0} locations</p>
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
                {/* Sidebar */}
                <div className="glass-card rounded-2xl p-6">
                    {/* Search */}
                    <div className="mb-6">
                        <h3 className="text-sm font-semibold text-slate-900 mb-2">Find Location</h3>
                        <LocationSearch
                            locations={locations || []}
                            onSelect={(loc) => {
                                setSelectedLocation(loc);
                                setSearch(loc.name);
                            }}
                        />
                    </div>

                    {/* Type Filters */}
                    <div className="flex flex-wrap gap-2 mb-4">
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
                    <div className="space-y-2 max-h-[50vh] overflow-y-auto">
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
                    <div className="mt-4 pt-4 border-t border-slate-100">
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
                        // Note: If we had riders/orders data here we would pass them.
                        // Currently AdminMapPage mainly shows locations.
                        // We will need to enhance this page or create a "Dispatch Map" 
                        // that includes riders if the user wants live tracking here.
                        // But strictly for replacement:
                        // center={selectedLocation?.coordinates} // Old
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
                    />

                    {/* Selected Location Info */}
                    {selectedLocation && (
                        <div className="mt-4 p-4 bg-slate-50 rounded-xl">
                            <div className="flex items-center gap-3">
                                <div className={`w-10 h-10 rounded-full ${typeColors[selectedLocation.type]} flex items-center justify-center`}>
                                    <MapPin className="h-5 w-5 text-white" />
                                </div>
                                <div>
                                    <h3 className="font-semibold text-slate-800">{selectedLocation.name}</h3>
                                    <p className="text-sm text-slate-500">
                                        {selectedLocation.code} · <span className="capitalize">{selectedLocation.type}</span>
                                    </p>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
