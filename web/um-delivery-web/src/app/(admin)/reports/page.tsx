'use client';

import { useState, useEffect } from 'react';
import { apiClient } from '@/lib/api';
import { Order } from '@/lib/types';
import { LoadingState, ErrorState } from '@/components/states/UIStates';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { TrendingUp, Package, Users, DollarSign, Clock, CheckCircle, XCircle, Calendar, Download, FileText, Filter, Loader2 } from 'lucide-react';

interface ReportStats {
    orders: {
        total: number;
        pending: number;
        delivered: number;
        cancelled: number;
        todayCount: number;
        weekCount: number;
    };
    drivers: {
        total: number;
        available: number;
        delivering: number;
    };
    revenue: {
        total: number;
        today: number;
        week: number;
    };
}

interface CustomReportData {
    orders: Order[];
    totalRevenue: number;
    orderCount: number;
}

export default function AdminReportsPage() {
    const [stats, setStats] = useState<ReportStats | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Custom report state
    const [fromDate, setFromDate] = useState('');
    const [toDate, setToDate] = useState('');
    const [statusFilter, setStatusFilter] = useState<string>('all');
    const [customReport, setCustomReport] = useState<CustomReportData | null>(null);
    const [generatingReport, setGeneratingReport] = useState(false);
    const [allOrders, setAllOrders] = useState<Order[]>([]);

    const fetchStats = async () => {
        setLoading(true);
        setError(null);
        try {
            // Fetch orders
            const ordersRes = await apiClient.getOrders({});
            const orders = ordersRes?.orders || [];
            setAllOrders(orders);

            // Fetch drivers - getDrivers returns array directly
            const drivers = await apiClient.getDrivers() || [];

            // Calculate stats
            const now = new Date();
            const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
            const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

            let todayCount = 0;
            let weekCount = 0;
            let totalRevenue = 0;
            let todayRevenue = 0;
            let weekRevenue = 0;
            let pending = 0;
            let delivered = 0;
            let cancelled = 0;

            for (const order of orders) {
                const dateStr = order.createdAt || order.updatedAt;
                const orderDate = dateStr ? new Date(dateStr) : new Date();
                if (orderDate >= todayStart) todayCount++;
                if (orderDate >= weekAgo) weekCount++;

                if (order.status === 'delivered') {
                    delivered++;
                    const price = order.offerPrice || 0;
                    totalRevenue += price;
                    if (orderDate >= todayStart) todayRevenue += price;
                    if (orderDate >= weekAgo) weekRevenue += price;
                } else if (order.status === 'pending') {
                    pending++;
                } else if (order.status === 'cancelled') {
                    cancelled++;
                }
            }

            let available = 0;
            let delivering = 0;
            for (const driver of drivers) {
                if (driver.status === 'available') available++;
                if (driver.status === 'delivering') delivering++;
            }

            setStats({
                orders: {
                    total: orders.length,
                    pending,
                    delivered,
                    cancelled,
                    todayCount,
                    weekCount,
                },
                drivers: {
                    total: drivers.length,
                    available,
                    delivering,
                },
                revenue: {
                    total: totalRevenue,
                    today: todayRevenue,
                    week: weekRevenue,
                },
            });
        } catch (err) {
            setError('Failed to load reports');
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchStats();
        // Set default date range to last 30 days
        const now = new Date();
        const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        setFromDate(thirtyDaysAgo.toISOString().split('T')[0]);
        setToDate(now.toISOString().split('T')[0]);
    }, []);

    // Generate custom report
    const generateCustomReport = async () => {
        setGeneratingReport(true);
        try {
            const fromDateObj = fromDate ? new Date(fromDate) : null;
            const toDateObj = toDate ? new Date(toDate + 'T23:59:59') : null;

            let filteredOrders = allOrders.filter((order: Order) => {
                // Date filter
                const dateStr = order.createdAt || order.updatedAt;
                if (dateStr && fromDateObj && toDateObj) {
                    const orderDate = new Date(dateStr);
                    if (orderDate < fromDateObj || orderDate > toDateObj) return false;
                }

                // Status filter
                if (statusFilter !== 'all' && order.status !== statusFilter) return false;

                return true;
            });

            const totalRevenue = filteredOrders.reduce((sum: number, o: Order) =>
                sum + (o.status === 'delivered' ? (o.offerPrice || 0) : 0), 0);

            setCustomReport({
                orders: filteredOrders,
                totalRevenue,
                orderCount: filteredOrders.length,
            });
        } catch (err) {
            console.error('Failed to generate report:', err);
        } finally {
            setGeneratingReport(false);
        }
    };

    // Export to CSV
    const exportToCSV = () => {
        if (!customReport || customReport.orders.length === 0) return;

        const headers = ['Order Code', 'Customer', 'Pickup', 'Delivery', 'Status', 'Price (RM)', 'Created At'];
        const rows = customReport.orders.map((o: Order) => [
            o.orderCode,
            o.studentName,
            o.pickupLocation,
            o.deliveryLocation,
            o.status,
            (o.offerPrice || 0).toFixed(2),
            o.createdAt ? new Date(o.createdAt).toLocaleString() : '-'
        ]);

        const csvContent = [
            headers.join(','),
            ...rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
        ].join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        const statusLabel = statusFilter === 'all' ? 'all_orders' : statusFilter;
        link.download = `um_delivery_${statusLabel}_${fromDate}_to_${toDate}.csv`;
        link.click();
    };

    if (loading) return <LoadingState />;
    if (error) return <ErrorState message={error} onRetry={fetchStats} />;
    if (!stats) return null;

    const statCards = [
        { title: 'Total Orders', value: stats.orders.total, icon: Package, color: 'bg-blue-500', subtitle: `${stats.orders.todayCount} today` },
        { title: 'Delivered', value: stats.orders.delivered, icon: CheckCircle, color: 'bg-emerald-500', subtitle: `${((stats.orders.delivered / Math.max(stats.orders.total, 1)) * 100).toFixed(0)}% success rate` },
        { title: 'Pending', value: stats.orders.pending, icon: Clock, color: 'bg-amber-500', subtitle: 'Awaiting pickup' },
        { title: 'Cancelled', value: stats.orders.cancelled, icon: XCircle, color: 'bg-red-500', subtitle: 'Orders cancelled' },
        { title: 'Total Drivers', value: stats.drivers.total, icon: Users, color: 'bg-indigo-500', subtitle: `${stats.drivers.available} available` },
        { title: 'Active Deliveries', value: stats.drivers.delivering, icon: TrendingUp, color: 'bg-purple-500', subtitle: 'Currently delivering' },
    ];

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-slate-900">Reports</h1>
                <p className="text-slate-500">Overview of platform performance</p>
            </div>

            {/* Revenue Summary */}
            <Card className="bg-gradient-to-br from-indigo-500 to-purple-600 text-white border-0">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-white/90">
                        <DollarSign className="h-5 w-5" />
                        Revenue Summary
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-3 gap-6">
                        <div>
                            <p className="text-indigo-200 text-sm">Today</p>
                            <p className="text-2xl font-bold">RM {stats.revenue.today.toFixed(2)}</p>
                        </div>
                        <div>
                            <p className="text-indigo-200 text-sm">This Week</p>
                            <p className="text-2xl font-bold">RM {stats.revenue.week.toFixed(2)}</p>
                        </div>
                        <div>
                            <p className="text-indigo-200 text-sm">All Time</p>
                            <p className="text-2xl font-bold">RM {stats.revenue.total.toFixed(2)}</p>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Stats Grid */}
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {statCards.map((stat) => (
                    <Card key={stat.title} className="bg-white">
                        <CardContent className="pt-6">
                            <div className="flex items-start justify-between">
                                <div>
                                    <p className="text-sm text-slate-500">{stat.title}</p>
                                    <p className="text-3xl font-bold text-slate-900 mt-1">{stat.value}</p>
                                    <p className="text-xs text-slate-400 mt-1">{stat.subtitle}</p>
                                </div>
                                <div className={`h-10 w-10 rounded-lg ${stat.color} flex items-center justify-center`}>
                                    <stat.icon className="h-5 w-5 text-white" />
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                ))}
            </div>

            {/* Custom Report Generator */}
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <FileText className="h-5 w-5 text-slate-500" />
                        Generate Custom Report
                    </CardTitle>
                    <CardDescription>Filter orders by date range and status, then export to CSV</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    {/* Filters */}
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">From Date</label>
                            <input
                                type="date"
                                value={fromDate}
                                onChange={(e) => setFromDate(e.target.value)}
                                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">To Date</label>
                            <input
                                type="date"
                                value={toDate}
                                onChange={(e) => setToDate(e.target.value)}
                                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Status</label>
                            <select
                                value={statusFilter}
                                onChange={(e) => setStatusFilter(e.target.value)}
                                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white"
                            >
                                <option value="all">All Statuses</option>
                                <option value="pending">Pending</option>
                                <option value="assigned">Assigned</option>
                                <option value="picked_up">Picked Up</option>
                                <option value="delivering">Delivering</option>
                                <option value="delivered">Delivered</option>
                                <option value="cancelled">Cancelled</option>
                            </select>
                        </div>
                        <div className="flex items-end">
                            <Button
                                onClick={generateCustomReport}
                                disabled={generatingReport}
                                className="w-full bg-indigo-600 hover:bg-indigo-700"
                            >
                                {generatingReport ? (
                                    <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Generating...</>
                                ) : (
                                    <><Filter className="h-4 w-4 mr-2" /> Generate Report</>
                                )}
                            </Button>
                        </div>
                    </div>

                    {/* Report Results */}
                    {customReport && (
                        <div className="mt-6 border-t border-slate-200 pt-6">
                            <div className="flex items-center justify-between mb-4">
                                <div>
                                    <h3 className="text-lg font-semibold text-slate-900">Report Results</h3>
                                    <p className="text-sm text-slate-500">
                                        {customReport.orderCount} orders found | Total Revenue: RM {customReport.totalRevenue.toFixed(2)}
                                    </p>
                                </div>
                                <Button
                                    onClick={exportToCSV}
                                    disabled={customReport.orders.length === 0}
                                    variant="outline"
                                    className="gap-2"
                                >
                                    <Download className="h-4 w-4" />
                                    Export CSV
                                </Button>
                            </div>

                            {customReport.orders.length === 0 ? (
                                <div className="text-center py-8 text-slate-500 flex flex-col items-center">
                                    <p>No orders found matching your criteria</p>
                                    {statusFilter !== 'all' && (
                                        <p className="text-xs mt-2 text-indigo-500">
                                            Try changing the status filter to &quot;All Statuses&quot; or &quot;Pending&quot;
                                        </p>
                                    )}
                                </div>
                            ) : (
                                <div className="overflow-x-auto">
                                    <table className="w-full text-sm">
                                        <thead>
                                            <tr className="border-b border-slate-200">
                                                <th className="text-left py-3 px-2 font-medium text-slate-600">Order Code</th>
                                                <th className="text-left py-3 px-2 font-medium text-slate-600">Customer</th>
                                                <th className="text-left py-3 px-2 font-medium text-slate-600">Route</th>
                                                <th className="text-left py-3 px-2 font-medium text-slate-600">Status</th>
                                                <th className="text-right py-3 px-2 font-medium text-slate-600">Price</th>
                                                <th className="text-right py-3 px-2 font-medium text-slate-600">Date</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {customReport.orders.slice(0, 10).map((order: Order) => (
                                                <tr key={order.id} className="border-b border-slate-100 hover:bg-slate-50">
                                                    <td className="py-3 px-2 font-mono text-xs">{order.orderCode}</td>
                                                    <td className="py-3 px-2">{order.studentName}</td>
                                                    <td className="py-3 px-2 text-xs text-slate-500">
                                                        {order.pickupLocation} → {order.deliveryLocation}
                                                    </td>
                                                    <td className="py-3 px-2">
                                                        <span className={`px-2 py-0.5 rounded text-xs font-medium ${order.status === 'delivered' ? 'bg-emerald-100 text-emerald-700' :
                                                            order.status === 'pending' ? 'bg-amber-100 text-amber-700' :
                                                                order.status === 'cancelled' ? 'bg-red-100 text-red-700' :
                                                                    'bg-blue-100 text-blue-700'
                                                            }`}>
                                                            {order.status.replace('_', ' ').toUpperCase()}
                                                        </span>
                                                    </td>
                                                    <td className="py-3 px-2 text-right font-medium">
                                                        RM {(order.offerPrice || 0).toFixed(2)}
                                                    </td>
                                                    <td className="py-3 px-2 text-right text-xs text-slate-500">
                                                        {order.createdAt ? new Date(order.createdAt).toLocaleDateString() : '-'}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                    {customReport.orders.length > 10 && (
                                        <p className="text-center text-sm text-slate-500 mt-4">
                                            Showing 10 of {customReport.orders.length} orders. Export CSV for full data.
                                        </p>
                                    )}
                                </div>
                            )}
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Weekly Summary */}
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Calendar className="h-5 w-5 text-slate-500" />
                        Weekly Summary
                    </CardTitle>
                    <CardDescription>Orders and revenue from the last 7 days</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-2 gap-6">
                        <div className="p-4 bg-slate-50 rounded-lg">
                            <p className="text-sm text-slate-500">Orders This Week</p>
                            <p className="text-3xl font-bold text-slate-900">{stats.orders.weekCount}</p>
                        </div>
                        <div className="p-4 bg-emerald-50 rounded-lg">
                            <p className="text-sm text-emerald-600">Revenue This Week</p>
                            <p className="text-3xl font-bold text-emerald-700">RM {stats.revenue.week.toFixed(2)}</p>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
