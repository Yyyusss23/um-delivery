'use client';

import { useEffect, useState } from 'react';
import { apiClient } from '@/lib/api';
import { cn } from '@/lib/utils';
import { Clock } from 'lucide-react';

export function ActivityHeatmap() {
    const [data, setData] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        apiClient.getActivityStats()
            .then(res => {
                setData(res);
                setLoading(false);
            })
            .catch(err => {
                console.error("Failed to fetch activity", err);
                setLoading(false);
            });
    }, []);

    const getColorClass = (count: number) => {
        if (count === 0) return 'bg-slate-100';
        if (count < 5) return 'bg-indigo-100';
        if (count < 15) return 'bg-indigo-300';
        if (count < 30) return 'bg-indigo-500';
        return 'bg-indigo-700';
    };

    if (loading) {
        return <div className="h-[200px] w-full bg-slate-50 animate-pulse rounded-lg" />;
    }

    return (
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
            <div className="flex items-center gap-2 mb-6">
                <div className="p-2 bg-indigo-50 rounded-lg">
                    <Clock className="w-5 h-5 text-indigo-600" />
                </div>
                <div>
                    <h3 className="text-lg font-semibold text-slate-900">Activity Heatmap</h3>
                    <p className="text-sm text-slate-500">Hourly order density (Last 24h)</p>
                </div>
            </div>

            <div className="grid grid-cols-12 gap-2">
                {data.map((item, index) => (
                    <div key={index} className="flex flex-col items-center group relative">
                        <div
                            className={cn(
                                "w-full aspect-square rounded-md transition-all hover:scale-110",
                                getColorClass(item.orders)
                            )}
                        />
                        <span className="text-[10px] text-slate-400 mt-1">{index % 6 === 0 ? item.hour : ''}</span>

                        {/* Tooltip */}
                        <div className="absolute bottom-full mb-2 hidden group-hover:block z-10">
                            <div className="bg-slate-900 text-white text-xs py-1 px-2 rounded whitespace-nowrap">
                                {item.hour}: {item.orders} orders
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            <div className="flex items-center gap-4 mt-6 text-xs text-slate-500 justify-end">
                <div className="flex items-center gap-1"><span className="w-3 h-3 bg-slate-100 rounded-sm"></span> Idle</div>
                <div className="flex items-center gap-1"><span className="w-3 h-3 bg-indigo-100 rounded-sm"></span> Low</div>
                <div className="flex items-center gap-1"><span className="w-3 h-3 bg-indigo-300 rounded-sm"></span> Medium</div>
                <div className="flex items-center gap-1"><span className="w-3 h-3 bg-indigo-700 rounded-sm"></span> Peak</div>
            </div>
        </div>
    );
}
