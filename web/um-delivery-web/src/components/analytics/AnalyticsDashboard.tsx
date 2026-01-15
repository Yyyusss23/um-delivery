'use client';

import { useState, useEffect, useMemo } from 'react';
import { cn } from '@/lib/utils';
import {
    TrendingUp, TrendingDown, Minus,
    ShoppingBag, Truck, Clock, CheckCircle,
    BarChart3, PieChart as PieIcon
} from 'lucide-react';

// ==========================================
// Analytics Types
// ==========================================

interface DailyStats {
    date: string;
    orders: number;
    delivered: number;
    cancelled: number;
    avgDeliveryTime: number;
}

interface AnalyticsData {
    summary: {
        totalOrders: number;
        totalDelivered: number;
        successRate: number;
        avgDeliveryTime: number;
        totalDrivers: number;
        activeDrivers: number;
    };
    trends: {
        orders: number; // % change from previous period
        deliveryTime: number;
        successRate: number;
    };
    daily: DailyStats[];
    byStatus: Record<string, number>;
    byHour: number[]; // 24 entries for each hour
}

// ==========================================
// Mock Analytics Data Generator
// ==========================================

function generateMockAnalytics(): AnalyticsData {
    const daily: DailyStats[] = [];
    const today = new Date();

    for (let i = 6; i >= 0; i--) {
        const date = new Date(today);
        date.setDate(date.getDate() - i);

        const orders = Math.floor(30 + Math.random() * 40);
        const delivered = Math.floor(orders * (0.85 + Math.random() * 0.1));
        const cancelled = Math.floor((orders - delivered) * 0.5);

        daily.push({
            date: date.toISOString().split('T')[0],
            orders,
            delivered,
            cancelled: orders - delivered - Math.floor(Math.random() * 3),
            avgDeliveryTime: 15 + Math.floor(Math.random() * 10),
        });
    }

    const totalOrders = daily.reduce((sum, d) => sum + d.orders, 0);
    const totalDelivered = daily.reduce((sum, d) => sum + d.delivered, 0);

    return {
        summary: {
            totalOrders,
            totalDelivered,
            successRate: (totalDelivered / totalOrders) * 100,
            avgDeliveryTime: 18,
            totalDrivers: 15,
            activeDrivers: 8,
        },
        trends: {
            orders: 12.5,
            deliveryTime: -8.3,
            successRate: 2.1,
        },
        daily,
        byStatus: {
            pending: 12,
            assigned: 5,
            delivering: 8,
            delivered: totalDelivered,
            cancelled: 15,
            failed: 3,
        },
        byHour: Array.from({ length: 24 }, (_, i) => {
            // Peak hours: 11-14, 18-21
            if ((i >= 11 && i <= 14) || (i >= 18 && i <= 21)) {
                return Math.floor(8 + Math.random() * 12);
            }
            if (i >= 8 && i <= 22) {
                return Math.floor(2 + Math.random() * 6);
            }
            return Math.floor(Math.random() * 2);
        }),
    };
}

// ==========================================
// Trend Indicator
// ==========================================

function TrendIndicator({ value, inverse = false }: { value: number; inverse?: boolean }) {
    const isPositive = inverse ? value < 0 : value > 0;
    const isNegative = inverse ? value > 0 : value < 0;

    return (
        <span className={cn(
            'inline-flex items-center gap-1 text-sm font-medium',
            isPositive && 'text-emerald-600',
            isNegative && 'text-red-600',
            !isPositive && !isNegative && 'text-slate-500'
        )}>
            {isPositive && <TrendingUp className="h-4 w-4" />}
            {isNegative && <TrendingDown className="h-4 w-4" />}
            {!isPositive && !isNegative && <Minus className="h-4 w-4" />}
            {Math.abs(value).toFixed(1)}%
        </span>
    );
}

// ==========================================
// Simple Bar Chart (CSS-based)
// ==========================================

function SimpleBarChart({ data, labels }: { data: number[]; labels?: string[] }) {
    const max = Math.max(...data);

    return (
        <div className="flex items-end gap-1 h-32">
            {data.map((value, i) => (
                <div key={i} className="flex-1 flex flex-col items-center">
                    <div
                        className="w-full bg-indigo-500 rounded-t transition-all hover:bg-indigo-600"
                        style={{ height: `${(value / max) * 100}%`, minHeight: value > 0 ? '4px' : '0' }}
                        title={`${labels?.[i] || i}: ${value}`}
                    />
                    {labels && (
                        <span className="text-xs text-slate-500 mt-1 truncate w-full text-center">
                            {labels[i]}
                        </span>
                    )}
                </div>
            ))}
        </div>
    );
}

// ==========================================
// Status Distribution (Mini Pie alternative)
// ==========================================

function StatusDistribution({ data }: { data: Record<string, number> }) {
    const total = Object.values(data).reduce((sum, v) => sum + v, 0);

    const colors: Record<string, string> = {
        pending: 'bg-amber-500',
        assigned: 'bg-blue-500',
        delivering: 'bg-indigo-500',
        delivered: 'bg-emerald-500',
        cancelled: 'bg-slate-400',
        failed: 'bg-red-500',
    };

    return (
        <div className="space-y-2">
            {Object.entries(data).map(([status, count]) => (
                <div key={status} className="flex items-center gap-3">
                    <div className={cn('w-3 h-3 rounded-full', colors[status] || 'bg-slate-300')} />
                    <span className="flex-1 text-sm text-slate-600 dark:text-slate-300 capitalize">
                        {status.replace('_', ' ')}
                    </span>
                    <span className="text-sm font-medium text-slate-800 dark:text-slate-100">
                        {count}
                    </span>
                    <span className="text-xs text-slate-500 w-12 text-right">
                        {((count / total) * 100).toFixed(0)}%
                    </span>
                </div>
            ))}
        </div>
    );
}

// ==========================================
// Analytics Dashboard Page
// ==========================================

export function AnalyticsDashboard() {
    const [data, setData] = useState<AnalyticsData | null>(null);
    const [period, setPeriod] = useState<'7d' | '30d' | '90d'>('7d');

    useEffect(() => {
        // In production, fetch from API
        setData(generateMockAnalytics());
    }, [period]);

    const dailyLabels = useMemo(() => {
        if (!data) return [];
        return data.daily.map(d => {
            const date = new Date(d.date);
            return date.toLocaleDateString('en', { weekday: 'short' });
        });
    }, [data]);

    if (!data) {
        return (
            <div className="animate-pulse space-y-6">
                <div className="h-32 bg-slate-200 rounded-xl" />
                <div className="grid grid-cols-2 gap-4">
                    <div className="h-48 bg-slate-200 rounded-xl" />
                    <div className="h-48 bg-slate-200 rounded-xl" />
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Analytics</h1>
                    <p className="text-slate-500 dark:text-slate-400">Performance overview</p>
                </div>

                <div className="flex gap-2">
                    {(['7d', '30d', '90d'] as const).map((p) => (
                        <button
                            key={p}
                            onClick={() => setPeriod(p)}
                            className={cn(
                                'px-3 py-1.5 text-sm font-medium rounded-lg transition',
                                period === p
                                    ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/50 dark:text-indigo-300'
                                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                            )}
                        >
                            {p === '7d' ? '7 Days' : p === '30d' ? '30 Days' : '90 Days'}
                        </button>
                    ))}
                </div>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="glass-card rounded-xl p-4">
                    <div className="flex items-center gap-3 mb-3">
                        <div className="p-2 bg-indigo-100 dark:bg-indigo-900/50 rounded-lg">
                            <ShoppingBag className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                        </div>
                        <TrendIndicator value={data.trends.orders} />
                    </div>
                    <div className="text-2xl font-bold text-slate-900 dark:text-white">
                        {data.summary.totalOrders}
                    </div>
                    <div className="text-sm text-slate-500 dark:text-slate-400">Total Orders</div>
                </div>

                <div className="glass-card rounded-xl p-4">
                    <div className="flex items-center gap-3 mb-3">
                        <div className="p-2 bg-emerald-100 dark:bg-emerald-900/50 rounded-lg">
                            <CheckCircle className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                        </div>
                        <TrendIndicator value={data.trends.successRate} />
                    </div>
                    <div className="text-2xl font-bold text-slate-900 dark:text-white">
                        {data.summary.successRate.toFixed(1)}%
                    </div>
                    <div className="text-sm text-slate-500 dark:text-slate-400">Success Rate</div>
                </div>

                <div className="glass-card rounded-xl p-4">
                    <div className="flex items-center gap-3 mb-3">
                        <div className="p-2 bg-amber-100 dark:bg-amber-900/50 rounded-lg">
                            <Clock className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                        </div>
                        <TrendIndicator value={data.trends.deliveryTime} inverse />
                    </div>
                    <div className="text-2xl font-bold text-slate-900 dark:text-white">
                        {data.summary.avgDeliveryTime} min
                    </div>
                    <div className="text-sm text-slate-500 dark:text-slate-400">Avg Delivery</div>
                </div>

                <div className="glass-card rounded-xl p-4">
                    <div className="flex items-center gap-3 mb-3">
                        <div className="p-2 bg-blue-100 dark:bg-blue-900/50 rounded-lg">
                            <Truck className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                        </div>
                    </div>
                    <div className="text-2xl font-bold text-slate-900 dark:text-white">
                        {data.summary.activeDrivers}/{data.summary.totalDrivers}
                    </div>
                    <div className="text-sm text-slate-500 dark:text-slate-400">Active Drivers</div>
                </div>
            </div>

            {/* Charts Row */}
            <div className="grid md:grid-cols-2 gap-6">
                {/* Daily Orders Chart */}
                <div className="glass-card rounded-xl p-6">
                    <div className="flex items-center gap-2 mb-4">
                        <BarChart3 className="h-5 w-5 text-slate-400" />
                        <h3 className="font-semibold text-slate-900 dark:text-white">Daily Orders</h3>
                    </div>
                    <SimpleBarChart
                        data={data.daily.map(d => d.orders)}
                        labels={dailyLabels}
                    />
                </div>

                {/* Status Distribution */}
                <div className="glass-card rounded-xl p-6">
                    <div className="flex items-center gap-2 mb-4">
                        <PieIcon className="h-5 w-5 text-slate-400" />
                        <h3 className="font-semibold text-slate-900 dark:text-white">Order Status</h3>
                    </div>
                    <StatusDistribution data={data.byStatus} />
                </div>
            </div>

            {/* Hourly Distribution */}
            <div className="glass-card rounded-xl p-6">
                <div className="flex items-center gap-2 mb-4">
                    <Clock className="h-5 w-5 text-slate-400" />
                    <h3 className="font-semibold text-slate-900 dark:text-white">Orders by Hour</h3>
                </div>
                <SimpleBarChart
                    data={data.byHour}
                    labels={Array.from({ length: 24 }, (_, i) => `${i}:00`)}
                />
            </div>
        </div>
    );
}

// ==========================================
// Export Analytics Page
// ==========================================

export default AnalyticsDashboard;
