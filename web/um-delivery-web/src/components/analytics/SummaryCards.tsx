'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { apiClient } from '@/lib/api';
import { StatsResponse } from '@/lib/types';
import { ShoppingCart, Truck, Search, AlertCircle } from 'lucide-react';

export function SummaryCards() {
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
        return <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 animate-pulse">
            {[1, 2, 3, 4].map(i => <div key={i} className="h-32 bg-slate-100 rounded-2xl" />)}
        </div>;
    }

    const totalActive = stats.orders.pending + stats.orders.assigned + stats.orders.delivering;

    return (
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
            <Link href="/orders" className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-500 to-indigo-600 p-6 text-white shadow-lg shadow-indigo-500/20 transition-transform hover:scale-[1.02] active:scale-[0.98]">
                <div className="relative z-10">
                    <div className="flex items-center justify-between">
                        <span className="text-indigo-100 text-sm font-medium">Total Orders</span>
                        <ShoppingCart className="h-5 w-5 text-indigo-200" />
                    </div>
                    <div className="mt-3 text-4xl font-bold">{stats.orders.total}</div>
                    <p className="mt-1 text-sm text-indigo-200">{totalActive} active today</p>
                </div>
                <div className="absolute -right-4 -bottom-4 h-24 w-24 rounded-full bg-white/10" />
            </Link>

            <Link href="/orders?status=pending&priority=high" className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-rose-500 to-red-600 p-6 text-white shadow-lg shadow-rose-500/20 transition-transform hover:scale-[1.02] active:scale-[0.98]">
                <div className="relative z-10">
                    <div className="flex items-center justify-between">
                        <span className="text-rose-100 text-sm font-medium">Urgent Pending</span>
                        <AlertCircle className="h-5 w-5 text-rose-200" />
                    </div>
                    <div className="mt-3 text-4xl font-bold">{stats.urgentPending}</div>
                    <p className="mt-1 text-sm text-rose-200">High priority orders</p>
                </div>
                <div className="absolute -right-4 -bottom-4 h-24 w-24 rounded-full bg-white/10" />
            </Link>

            <Link href="/drivers?status=available" className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-500 to-green-600 p-6 text-white shadow-lg shadow-emerald-500/20 transition-transform hover:scale-[1.02] active:scale-[0.98]">
                <div className="relative z-10">
                    <div className="flex items-center justify-between">
                        <span className="text-emerald-100 text-sm font-medium">Available Drivers</span>
                        <Truck className="h-5 w-5 text-emerald-200" />
                    </div>
                    <div className="mt-3 text-4xl font-bold">{stats.drivers.available}</div>
                    <p className="mt-1 text-sm text-emerald-200">{stats.drivers.total} total fleet</p>
                </div>
                <div className="absolute -right-4 -bottom-4 h-24 w-24 rounded-full bg-white/10" />
            </Link>

            <Link href="/map" className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 p-6 text-white shadow-lg shadow-amber-500/20 transition-transform hover:scale-[1.02] active:scale-[0.98]">
                <div className="relative z-10">
                    <div className="flex items-center justify-between">
                        <span className="text-amber-100 text-sm font-medium">Find Location</span>
                        <Search className="h-5 w-5 text-amber-200" />
                    </div>
                    <div className="mt-3 text-4xl font-bold">{stats.locations}</div>
                    <p className="mt-1 text-sm text-amber-200">AI Map Search</p>
                </div>
                <div className="absolute -right-4 -bottom-4 h-24 w-24 rounded-full bg-white/10" />
            </Link>
        </div>
    );
}
