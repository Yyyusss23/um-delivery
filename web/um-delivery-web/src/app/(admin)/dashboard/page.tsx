'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { apiClient } from '@/lib/api';
import { StatsResponse, Order } from '@/lib/types';
import { ShoppingCart, Truck, MapPin, AlertCircle, CheckCircle2, XCircle, ArrowRight, Plus, Navigation, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ErrorState, CardSkeleton } from '@/components/states/UIStates';
import { FreshnessIndicator } from '@/components/ui/Controls';

const POLLING_INTERVAL = 30000; // 30s per spec

export default function AdminDashboard() {
    const [stats, setStats] = useState<StatsResponse | null>(null);
    const [recentOrders, setRecentOrders] = useState<Order[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

    const fetchData = useCallback(async () => {
        try {
            setError(null);
            const [statsRes, ordersRes] = await Promise.all([
                apiClient.getStats(),
                apiClient.getOrders({ pageSize: 5 }),
            ]);
            setStats(statsRes);
            setRecentOrders(ordersRes.orders);
            setLastUpdated(new Date());
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to load dashboard');
            console.error(err);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchData();
        const interval = setInterval(fetchData, POLLING_INTERVAL);
        return () => clearInterval(interval);
    }, [fetchData]);

    if (isLoading && !stats) {
        return (
            <div className="space-y-6">
                <div className="h-10 w-48" />
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                    {[1, 2, 3, 4].map((i) => <CardSkeleton key={i} />)}
                </div>
            </div>
        );
    }

    if (error && !stats) {
        return <ErrorState title="Unable to load dashboard" message={error} onRetry={fetchData} />;
    }

    if (!stats) return null;

    const totalActive = stats.orders.pending + stats.orders.assigned + stats.orders.delivering;

    return (
        <div className="space-y-8">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-slate-900">Dashboard</h1>
                    <div className="flex items-center gap-3 mt-1">
                        <p className="text-slate-500">Welcome back! Here's what's happening today.</p>
                        <FreshnessIndicator
                            lastUpdated={lastUpdated}
                            pollingInterval={POLLING_INTERVAL}
                            onRetry={fetchData}
                        />
                    </div>
                </div>
                <div className="flex gap-3">
                    <Link href="/orders">
                        <Button variant="outline" className="gap-2">
                            <Plus className="h-4 w-4" />
                            New Order
                        </Button>
                    </Link>
                    <Link href="/dispatch">
                        <Button className="gap-2 bg-indigo-600 hover:bg-indigo-700 text-white">
                            <Navigation className="h-4 w-4" />
                            Dispatch
                        </Button>
                    </Link>
                </div>
            </div>


            {/* Stat Cards */}
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-500 to-indigo-600 p-6 text-white shadow-lg shadow-indigo-500/20">
                    <div className="relative z-10">
                        <div className="flex items-center justify-between">
                            <span className="text-indigo-100 text-sm font-medium">Total Orders</span>
                            <ShoppingCart className="h-5 w-5 text-indigo-200" />
                        </div>
                        <div className="mt-3 text-4xl font-bold">{stats.orders.total}</div>
                        <p className="mt-1 text-sm text-indigo-200">{totalActive} active today</p>
                    </div>
                    <div className="absolute -right-4 -bottom-4 h-24 w-24 rounded-full bg-white/10" />
                </div>

                <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-rose-500 to-red-600 p-6 text-white shadow-lg shadow-rose-500/20">
                    <div className="relative z-10">
                        <div className="flex items-center justify-between">
                            <span className="text-rose-100 text-sm font-medium">Urgent Pending</span>
                            <AlertCircle className="h-5 w-5 text-rose-200" />
                        </div>
                        <div className="mt-3 text-4xl font-bold">{stats.urgentPending}</div>
                        <p className="mt-1 text-sm text-rose-200">High priority orders</p>
                    </div>
                    <div className="absolute -right-4 -bottom-4 h-24 w-24 rounded-full bg-white/10" />
                </div>

                <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-500 to-green-600 p-6 text-white shadow-lg shadow-emerald-500/20">
                    <div className="relative z-10">
                        <div className="flex items-center justify-between">
                            <span className="text-emerald-100 text-sm font-medium">Available Riders</span>
                            <Truck className="h-5 w-5 text-emerald-200" />
                        </div>
                        <div className="mt-3 text-4xl font-bold">{stats.riders.available}</div>
                        <p className="mt-1 text-sm text-emerald-200">{stats.riders.total} total fleet</p>
                    </div>
                    <div className="absolute -right-4 -bottom-4 h-24 w-24 rounded-full bg-white/10" />
                </div>

                <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 p-6 text-white shadow-lg shadow-amber-500/20">
                    <div className="relative z-10">
                        <div className="flex items-center justify-between">
                            <span className="text-amber-100 text-sm font-medium">Campus Locations</span>
                            <MapPin className="h-5 w-5 text-amber-200" />
                        </div>
                        <div className="mt-3 text-4xl font-bold">{stats.locations}</div>
                        <p className="mt-1 text-sm text-amber-200">Active delivery points</p>
                    </div>
                    <div className="absolute -right-4 -bottom-4 h-24 w-24 rounded-full bg-white/10" />
                </div>
            </div>

            {/* Main Content Grid */}
            <div className="grid gap-6 lg:grid-cols-3">
                {/* Order Status Distribution */}
                <div className="lg:col-span-2 glass-card rounded-2xl p-6">
                    <h3 className="text-lg font-semibold text-slate-800 mb-6">Order Status Distribution</h3>
                    <div className="space-y-4">
                        {[
                            { key: 'pending', label: 'Pending', value: stats.orders.pending, color: 'bg-amber-500', bgColor: 'bg-amber-100' },
                            { key: 'assigned', label: 'Assigned', value: stats.orders.assigned, color: 'bg-blue-500', bgColor: 'bg-blue-100' },
                            { key: 'delivering', label: 'Delivering', value: stats.orders.delivering, color: 'bg-indigo-500', bgColor: 'bg-indigo-100' },
                            { key: 'delivered', label: 'Delivered', value: stats.orders.delivered, color: 'bg-emerald-500', bgColor: 'bg-emerald-100' },
                            { key: 'cancelled', label: 'Cancelled', value: stats.orders.cancelled, color: 'bg-slate-400', bgColor: 'bg-slate-100' },
                        ].map((item) => {
                            const percentage = stats.orders.total > 0 ? (item.value / stats.orders.total) * 100 : 0;
                            return (
                                <div key={item.key} className="group">
                                    <div className="flex items-center justify-between mb-2">
                                        <span className="text-sm font-medium text-slate-700">{item.label}</span>
                                        <span className="text-sm font-bold text-slate-800">{item.value}</span>
                                    </div>
                                    <div className={`h-2.5 rounded-full ${item.bgColor} overflow-hidden`}>
                                        <div
                                            className={`h-full rounded-full ${item.color} transition-all duration-500`}
                                            style={{ width: `${percentage}%` }}
                                        />
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Rider Fleet Status */}
                <div className="glass-card rounded-2xl p-6">
                    <h3 className="text-lg font-semibold text-slate-800 mb-6">Rider Fleet Status</h3>
                    <div className="space-y-4">
                        <div className="flex items-center justify-between p-4 rounded-xl bg-emerald-50 border border-emerald-100">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-emerald-500 flex items-center justify-center">
                                    <CheckCircle2 className="h-5 w-5 text-white" />
                                </div>
                                <div>
                                    <div className="font-semibold text-emerald-800">Available</div>
                                    <div className="text-xs text-emerald-600">Ready for dispatch</div>
                                </div>
                            </div>
                            <span className="text-2xl font-bold text-emerald-700">{stats.riders.available}</span>
                        </div>

                        <div className="flex items-center justify-between p-4 rounded-xl bg-blue-50 border border-blue-100">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-blue-500 flex items-center justify-center">
                                    <Truck className="h-5 w-5 text-white" />
                                </div>
                                <div>
                                    <div className="font-semibold text-blue-800">Delivering</div>
                                    <div className="text-xs text-blue-600">On active route</div>
                                </div>
                            </div>
                            <span className="text-2xl font-bold text-blue-700">{stats.riders.delivering}</span>
                        </div>

                        <div className="flex items-center justify-between p-4 rounded-xl bg-slate-50 border border-slate-100">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-slate-400 flex items-center justify-center">
                                    <XCircle className="h-5 w-5 text-white" />
                                </div>
                                <div>
                                    <div className="font-semibold text-slate-700">Offline</div>
                                    <div className="text-xs text-slate-500">Not available</div>
                                </div>
                            </div>
                            <span className="text-2xl font-bold text-slate-600">{stats.riders.offline}</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Recent Orders */}
            <div className="glass-card rounded-2xl p-6">
                <div className="flex items-center justify-between mb-6">
                    <h3 className="text-lg font-semibold text-slate-800">Recent Orders</h3>
                    <Link href="/orders" className="text-sm text-indigo-600 hover:text-indigo-700 font-medium flex items-center gap-1">
                        View all <ArrowRight className="h-4 w-4" />
                    </Link>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead>
                            <tr className="border-b border-slate-100">
                                <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Order</th>
                                <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Customer</th>
                                <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Route</th>
                                <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Status</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                            {recentOrders.map((order) => (
                                <tr key={order.id} className="hover:bg-slate-50/50 transition-colors">
                                    <td className="py-4 px-4">
                                        <Link href={`/orders/${order.id}`} className="font-mono text-sm font-medium text-indigo-600 hover:text-indigo-700">
                                            {order.orderCode}
                                        </Link>
                                    </td>
                                    <td className="py-4 px-4 text-sm text-slate-600">{order.studentName}</td>
                                    <td className="py-4 px-4">
                                        <span className="text-sm text-slate-600">
                                            {order.pickupLocation} → {order.deliveryLocation}
                                        </span>
                                    </td>
                                    <td className="py-4 px-4">
                                        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${order.status === 'pending' ? 'bg-amber-100 text-amber-700' :
                                            order.status === 'delivering' ? 'bg-blue-100 text-blue-700' :
                                                order.status === 'delivered' ? 'bg-emerald-100 text-emerald-700' :
                                                    order.status === 'cancelled' ? 'bg-red-100 text-red-700' :
                                                        'bg-slate-100 text-slate-600'
                                            }`}>
                                            {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                                        </span>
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
