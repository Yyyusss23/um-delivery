'use client';

import { useState, useEffect } from 'react';
import { apiClient } from '@/lib/api';
import { DollarSign, TrendingUp, Package, Calendar } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

interface EarningsData {
    totalEarnings: number;
    deliveriesCount: number;
    avgPerDelivery: number;
    thisWeek: number;
    thisMonth: number;
}

export function EarningsSummary({ driverCode }: { driverCode?: string }) {
    const [earnings, setEarnings] = useState<EarningsData | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchEarnings = async () => {
            try {
                // Fetch all orders
                const ordersRes = await apiClient.getOrders({});
                const allOrders = ordersRes?.orders || [];

                // Filter to delivered orders
                const orders = allOrders.filter((o: any) => o.status === 'delivered');

                // Calculate earnings from offerPrice
                const now = new Date();
                const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
                const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

                let total = 0;
                let thisWeekTotal = 0;
                let thisMonthTotal = 0;

                for (const order of orders) {
                    const price = order.offerPrice || 0;
                    total += price;

                    const dateStr = order.updatedAt || order.createdAt;
                    if (dateStr) {
                        const orderDate = new Date(dateStr);
                        if (orderDate >= weekAgo) thisWeekTotal += price;
                        if (orderDate >= monthAgo) thisMonthTotal += price;
                    }
                }

                setEarnings({
                    totalEarnings: total,
                    deliveriesCount: orders.length,
                    avgPerDelivery: orders.length > 0 ? total / orders.length : 0,
                    thisWeek: thisWeekTotal,
                    thisMonth: thisMonthTotal,
                });
            } catch (err) {
                console.error('Failed to fetch earnings:', err);
                setEarnings({
                    totalEarnings: 0,
                    deliveriesCount: 0,
                    avgPerDelivery: 0,
                    thisWeek: 0,
                    thisMonth: 0,
                });
            } finally {
                setLoading(false);
            }
        };

        fetchEarnings();
    }, [driverCode]);

    if (loading) {
        return (
            <Card className="bg-gradient-to-br from-emerald-500 to-emerald-600 text-white">
                <CardContent className="py-6">
                    <div className="animate-pulse space-y-3">
                        <div className="h-6 bg-white/20 rounded w-1/3"></div>
                        <div className="h-10 bg-white/20 rounded w-1/2"></div>
                    </div>
                </CardContent>
            </Card>
        );
    }

    if (!earnings) return null;

    return (
        <div className="space-y-4">
            {/* Main Earnings Card */}
            <Card className="bg-gradient-to-br from-emerald-500 to-emerald-600 text-white border-0 shadow-lg shadow-emerald-200">
                <CardContent className="pt-6">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-emerald-100 text-sm font-medium">Total Earnings</p>
                            <p className="text-3xl font-bold mt-1">
                                RM {earnings.totalEarnings.toFixed(2)}
                            </p>
                            <p className="text-emerald-200 text-sm mt-2">
                                {earnings.deliveriesCount} deliveries completed
                            </p>
                        </div>
                        <div className="h-14 w-14 rounded-full bg-white/20 flex items-center justify-center">
                            <DollarSign className="h-7 w-7" />
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Stats Row */}
            <div className="grid grid-cols-3 gap-3">
                <Card className="bg-white">
                    <CardContent className="pt-4 pb-4 text-center">
                        <Calendar className="h-5 w-5 text-blue-500 mx-auto mb-1" />
                        <p className="text-xs text-slate-500">This Week</p>
                        <p className="text-lg font-bold text-slate-900">RM {earnings.thisWeek.toFixed(0)}</p>
                    </CardContent>
                </Card>
                <Card className="bg-white">
                    <CardContent className="pt-4 pb-4 text-center">
                        <TrendingUp className="h-5 w-5 text-indigo-500 mx-auto mb-1" />
                        <p className="text-xs text-slate-500">This Month</p>
                        <p className="text-lg font-bold text-slate-900">RM {earnings.thisMonth.toFixed(0)}</p>
                    </CardContent>
                </Card>
                <Card className="bg-white">
                    <CardContent className="pt-4 pb-4 text-center">
                        <Package className="h-5 w-5 text-amber-500 mx-auto mb-1" />
                        <p className="text-xs text-slate-500">Avg/Delivery</p>
                        <p className="text-lg font-bold text-slate-900">RM {earnings.avgPerDelivery.toFixed(0)}</p>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
