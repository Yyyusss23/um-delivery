'use client';

import { apiClient } from '@/lib/api';
import { Rider } from '@/lib/types';
import { usePolling } from '@/lib/hooks';
import { Truck, MapPin, Star, Phone, RefreshCw, Plus, Circle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LoadingState, ErrorState, CardSkeleton } from '@/components/states/UIStates';

const statusConfig = {
    available: { color: 'text-emerald-600', bg: 'bg-emerald-100', label: 'Available' },
    delivering: { color: 'text-blue-600', bg: 'bg-blue-100', label: 'Delivering' },
    offline: { color: 'text-slate-400', bg: 'bg-slate-100', label: 'Offline' },
};

export default function AdminRidersPage() {
    const { data: riders, error, isLoading, refetch } = usePolling({
        fetcher: () => apiClient.getRiders(),
        interval: 15000,
    });

    if (isLoading && !riders) {
        return (
            <div className="space-y-6">
                <div className="h-10 w-48" />
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {[1, 2, 3, 4, 5, 6].map(i => <CardSkeleton key={i} />)}
                </div>
            </div>
        );
    }

    if (error && !riders) return <ErrorState message={error.message} onRetry={refetch} />;

    const available = riders?.filter(r => r.status === 'available').length || 0;
    const delivering = riders?.filter(r => r.status === 'delivering').length || 0;
    const offline = riders?.filter(r => r.status === 'offline').length || 0;

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-slate-900">Riders</h1>
                    <p className="text-slate-500">{riders?.length || 0} total riders</p>
                </div>
                <div className="flex gap-3">
                    <Button variant="outline" onClick={refetch}>
                        <RefreshCw className="h-4 w-4" />
                    </Button>
                    <Button className="bg-indigo-600 hover:bg-indigo-700 text-white gap-2">
                        <Plus className="h-4 w-4" />
                        Add Rider
                    </Button>
                </div>
            </div>

            {/* Stats */}
            <div className="flex gap-4">
                <div className="flex items-center gap-2 px-4 py-2 bg-emerald-50 rounded-lg">
                    <Circle className="h-3 w-3 fill-emerald-500 text-emerald-500" />
                    <span className="text-sm font-medium text-emerald-700">{available} Available</span>
                </div>
                <div className="flex items-center gap-2 px-4 py-2 bg-blue-50 rounded-lg">
                    <Circle className="h-3 w-3 fill-blue-500 text-blue-500" />
                    <span className="text-sm font-medium text-blue-700">{delivering} Delivering</span>
                </div>
                <div className="flex items-center gap-2 px-4 py-2 bg-slate-100 rounded-lg">
                    <Circle className="h-3 w-3 fill-slate-400 text-slate-400" />
                    <span className="text-sm font-medium text-slate-600">{offline} Offline</span>
                </div>
            </div>

            {/* Rider Grid */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {riders?.map((rider) => {
                    const config = statusConfig[rider.status] || statusConfig.offline;
                    return (
                        <div key={rider.id} className="glass-card rounded-xl p-5">
                            <div className="flex items-start justify-between mb-4">
                                <div className="flex items-center gap-3">
                                    <div className="w-12 h-12 rounded-full bg-indigo-100 flex items-center justify-center">
                                        <Truck className="h-6 w-6 text-indigo-600" />
                                    </div>
                                    <div>
                                        <div className="font-semibold text-slate-800">{rider.name}</div>
                                        <div className="text-sm text-slate-500">{rider.riderCode}</div>
                                    </div>
                                </div>
                                <span className={`px-2 py-1 rounded-lg text-xs font-medium ${config.bg} ${config.color}`}>
                                    {config.label}
                                </span>
                            </div>

                            <div className="space-y-2 text-sm">
                                {rider.currentLocation && (
                                    <div className="flex items-center gap-2 text-slate-600">
                                        <MapPin className="h-4 w-4 text-slate-400" />
                                        {rider.currentLocation}
                                    </div>
                                )}
                                {rider.phone && (
                                    <div className="flex items-center gap-2 text-slate-600">
                                        <Phone className="h-4 w-4 text-slate-400" />
                                        {rider.phone}
                                    </div>
                                )}
                                {rider.rating && (
                                    <div className="flex items-center gap-2 text-slate-600">
                                        <Star className="h-4 w-4 text-amber-400 fill-amber-400" />
                                        {rider.rating.toFixed(1)}
                                    </div>
                                )}
                            </div>

                            <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between">
                                <span className="text-sm text-slate-500">
                                    {rider.todayDeliveries} deliveries today
                                </span>
                                {rider.activeOrderId && (
                                    <span className="text-xs text-blue-600 font-medium">
                                        On delivery
                                    </span>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
