'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { apiClient } from '@/lib/api';
import { StatsResponse } from '@/lib/types';
import { CheckCircle2, Truck, XCircle } from 'lucide-react';

export function FleetStatus() {
    const [stats, setStats] = useState<StatsResponse | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        apiClient.getStats()
            .then(res => {
                setStats(res);
                setLoading(false);
            })
            .catch(err => {
                console.error(err);
                setLoading(false);
            });
    }, []);

    if (loading || !stats) {
        return <div className="h-64 bg-slate-100 rounded-2xl animate-pulse" />;
    }

    return (
        <div className="bg-white/50 backdrop-blur-xl border border-white/20 rounded-2xl p-6 shadow-sm">
            <h3 className="text-lg font-semibold text-slate-800 mb-6">Driver Fleet Status</h3>
            <div className="space-y-4">
                <Link href="/drivers?status=available" className="flex items-center justify-between p-4 rounded-xl bg-emerald-50 border border-emerald-100 hover:bg-emerald-100 transition-colors cursor-pointer text-decoration-none">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-emerald-500 flex items-center justify-center">
                            <CheckCircle2 className="h-5 w-5 text-white" />
                        </div>
                        <div>
                            <div className="font-semibold text-emerald-800">Available</div>
                            <div className="text-xs text-emerald-600">Ready for dispatch</div>
                        </div>
                    </div>
                    <span className="text-2xl font-bold text-emerald-700">{stats.drivers.available}</span>
                </Link>

                <Link href="/drivers?status=delivering" className="flex items-center justify-between p-4 rounded-xl bg-blue-50 border border-blue-100 hover:bg-blue-100 transition-colors cursor-pointer text-decoration-none">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-blue-500 flex items-center justify-center">
                            <Truck className="h-5 w-5 text-white" />
                        </div>
                        <div>
                            <div className="font-semibold text-blue-800">Delivering</div>
                            <div className="text-xs text-blue-600">On active route</div>
                        </div>
                    </div>
                    <span className="text-2xl font-bold text-blue-700">{stats.drivers.delivering}</span>
                </Link>

                <Link href="/drivers?status=offline" className="flex items-center justify-between p-4 rounded-xl bg-slate-50 border border-slate-100 hover:bg-slate-100 transition-colors cursor-pointer text-decoration-none">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-slate-400 flex items-center justify-center">
                            <XCircle className="h-5 w-5 text-white" />
                        </div>
                        <div>
                            <div className="font-semibold text-slate-700">Offline</div>
                            <div className="text-xs text-slate-500">Not available</div>
                        </div>
                    </div>
                    <span className="text-2xl font-bold text-slate-600">{stats.drivers.offline}</span>
                </Link>
            </div>
        </div>
    );
}
