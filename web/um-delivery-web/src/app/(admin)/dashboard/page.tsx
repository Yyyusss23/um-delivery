'use client';

import { DashboardGrid } from '@/components/dashboard-engine/DashboardGrid';
import { FreshnessIndicator } from '@/components/ui/Controls';
import { useState } from 'react';

export default function AdminDashboard() {
    const [lastUpdated, setLastUpdated] = useState<Date>(new Date());

    return (
        <div className="space-y-8">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900">Dashboard</h1>
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 mt-1">
                        <p className="text-sm md:text-base text-slate-500">Welcome back! Manage your analytics and delivery fleet.</p>
                        <FreshnessIndicator
                            lastUpdated={lastUpdated}
                            pollingInterval={30000}
                            onRetry={() => window.location.reload()} // For now simple reload or connect to grid refresh
                        />
                    </div>
                </div>
                <div className="flex gap-3">
                    <div className="flex items-center gap-2 px-3 py-1.5 bg-green-50 text-green-700 rounded-full border border-green-100 text-xs md:text-sm font-medium">
                        <span className="relative flex h-2 w-2">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                        </span>
                        System Online
                    </div>
                </div>
            </div>

            {/* Configurable Grid */}
            <DashboardGrid />
        </div>
    );
}
