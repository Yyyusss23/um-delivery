'use client';

import { useState } from 'react';
import { apiClient } from '@/lib/api';
import { usePolling } from '@/lib/hooks';
import { Location } from '@/lib/types';

import { LoadingState, ErrorState } from '@/components/states/UIStates';
import { MapPin, RefreshCw, Copy, ExternalLink, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { showToast } from '@/lib/hooks';

export default function LocationsPage() {
    const { data: locations, error, isLoading, refetch } = usePolling({
        fetcher: () => apiClient.getLocations(),
        interval: 0,
    });

    const [highlightedLoc, setHighlightedLoc] = useState<string | null>(null);

    const handleCopy = (text: string) => {
        navigator.clipboard.writeText(text);
        showToast('success', 'Copied to clipboard');
    };

    if (isLoading && !locations) return <LoadingState />;
    if (error && !locations) return <ErrorState message={error.message} onRetry={refetch} />;

    return (
        <div className="space-y-8 max-w-5xl mx-auto">
            {/* Header */}
            <div>
                <h1 className="text-3xl font-bold text-slate-900">Locations Directory</h1>
                <p className="text-slate-500 mt-2">
                    Manage and view all {locations?.length || 0} active campus points.
                </p>
            </div>



            {/* Locations Table */}
            <div className="glass-card rounded-2xl overflow-hidden">
                <div className="flex items-center justify-between p-6 border-b border-slate-100">
                    <h3 className="font-semibold text-slate-800">All Locations</h3>
                    <Button variant="outline" size="sm" onClick={refetch}>
                        <RefreshCw className="h-4 w-4 mr-2" />
                        Refresh
                    </Button>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead className="bg-slate-50/50">
                            <tr>
                                <th className="text-left py-3 px-6 text-xs font-semibold text-slate-500 uppercase">Code</th>
                                <th className="text-left py-3 px-6 text-xs font-semibold text-slate-500 uppercase">Name</th>
                                <th className="text-left py-3 px-6 text-xs font-semibold text-slate-500 uppercase">Type</th>
                                <th className="text-left py-3 px-6 text-xs font-semibold text-slate-500 uppercase">Coordinates</th>
                                <th className="text-right py-3 px-6 text-xs font-semibold text-slate-500 uppercase">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {locations?.map((loc) => (
                                <tr
                                    key={loc.code}
                                    id={`loc-${loc.code}`}
                                    className={`hover:bg-slate-50 transition-colors ${highlightedLoc === loc.code ? 'bg-indigo-50' : ''}`}
                                >
                                    <td className="py-4 px-6">
                                        <span className="font-mono text-xs font-medium bg-slate-100 px-2 py-1 rounded text-slate-600">
                                            {loc.code}
                                        </span>
                                    </td>
                                    <td className="py-4 px-6">
                                        <div className="font-medium text-slate-900">{loc.name}</div>
                                    </td>
                                    <td className="py-4 px-6">
                                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize
                                            ${loc.type === 'food' ? 'bg-orange-100 text-orange-800' :
                                                loc.type === 'residential' ? 'bg-green-100 text-green-800' :
                                                    loc.type === 'academic' ? 'bg-blue-100 text-blue-800' :
                                                        'bg-slate-100 text-slate-800'}`}>
                                            {loc.type}
                                        </span>
                                    </td>
                                    <td className="py-4 px-6 text-slate-500 text-sm font-mono">
                                        {loc.coordinates ? (
                                            <span className="flex items-center gap-1">
                                                {loc.coordinates.lat.toFixed(4)}, {loc.coordinates.lng.toFixed(4)}
                                            </span>
                                        ) : (
                                            <span className="text-slate-400 italic">No GPS</span>
                                        )}
                                    </td>
                                    <td className="py-4 px-6 text-right">
                                        <div className="flex items-center justify-end gap-2">
                                            <button
                                                onClick={() => handleCopy(loc.code)}
                                                className="p-1 text-slate-400 hover:text-indigo-600 transition-colors"
                                                title="Copy Code"
                                            >
                                                <Copy className="h-4 w-4" />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
