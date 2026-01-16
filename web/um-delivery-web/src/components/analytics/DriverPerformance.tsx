'use client';

import { useEffect, useState } from 'react';
import { apiClient } from '@/lib/api';
import { cn } from '@/lib/utils';
import { Trophy, Star, TrendingUp } from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import Link from 'next/link';

export function DriverPerformance() {
    const [drivers, setDrivers] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        apiClient.getDriverPerformance()
            .then(res => {
                // Sort by deliveries descending
                const sorted = res.sort((a, b) => b.deliveries - a.deliveries).slice(0, 5);
                setDrivers(sorted);
                setLoading(false);
            })
            .catch(err => {
                console.error("Failed to fetch performance", err);
                setLoading(false);
            });
    }, []);

    if (loading) {
        return <div className="h-[300px] w-full bg-slate-50 animate-pulse rounded-lg" />;
    }

    return (
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm h-full">
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-2">
                    <div className="p-2 bg-emerald-50 rounded-lg">
                        <Trophy className="w-5 h-5 text-emerald-600" />
                    </div>
                    <div>
                        <h3 className="text-lg font-semibold text-slate-900">Top Drivers</h3>
                        <p className="text-sm text-slate-500">Performance Leaderboard</p>
                    </div>
                </div>
                <Link href="/drivers" className="text-sm text-indigo-600 hover:text-indigo-700 font-medium">View All</Link>
            </div>

            <div className="space-y-4">
                {drivers.map((driver, index) => (
                    <div key={index} className="flex items-center justify-between p-3 hover:bg-slate-50 rounded-lg transition-colors group">
                        <div className="flex items-center gap-3">
                            <div className={cn(
                                "flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold",
                                index === 0 ? "bg-amber-100 text-amber-700" :
                                    index === 1 ? "bg-slate-200 text-slate-700" :
                                        index === 2 ? "bg-orange-100 text-orange-800" : "bg-slate-50 text-slate-500"
                            )}>
                                {index + 1}
                            </div>
                            <Avatar className="h-10 w-10 border border-slate-200">
                                <AvatarFallback className="bg-slate-100 text-slate-600">
                                    {driver.name.substring(0, 2).toUpperCase()}
                                </AvatarFallback>
                            </Avatar>
                            <div>
                                <p className="font-medium text-slate-900">{driver.name}</p>
                                <div className="flex items-center gap-1 text-xs text-slate-500">
                                    <span className={cn(
                                        "capitalize px-1.5 py-0.5 rounded-full text-[10px]",
                                        driver.status === 'available' ? 'bg-emerald-100 text-emerald-700' :
                                            driver.status === 'offline' ? 'bg-slate-100 text-slate-600' : 'bg-amber-100 text-amber-700'
                                    )}>
                                        {driver.status}
                                    </span>
                                </div>
                            </div>
                        </div>

                        <div className="flex items-center gap-6 text-right">
                            <div>
                                <p className="text-sm font-semibold text-slate-900">{driver.deliveries}</p>
                                <p className="text-[10px] text-slate-400 uppercase tracking-wider">Delivered</p>
                            </div>
                            <div className="flex items-center gap-1 bg-yellow-50 px-2 py-1 rounded text-yellow-700">
                                <Star className="w-3 h-3 fill-yellow-500 text-yellow-500" />
                                <span className="text-sm font-bold">{driver.rating.toFixed(1)}</span>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
