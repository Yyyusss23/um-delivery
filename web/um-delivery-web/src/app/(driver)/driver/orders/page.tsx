'use client';

import { useState, useEffect, useCallback } from 'react';
import { Order, OrderStatus } from '@/lib/types';
import { apiClient } from '@/lib/api';
import { StatusBadge } from '@/components/ui/Badges';
import { LoadingState, EmptyState, ErrorState } from '@/components/states/UIStates';
import { cn, formatRelativeTime } from '@/lib/utils';
import { MapPin, Clock, ArrowRight, Package } from 'lucide-react';
import Link from 'next/link';

// ==========================================
// Driver Orders Page
// ==========================================

type OrderFilter = 'active' | 'completed';

import { useAuth } from '@/components/auth/AuthProvider';
import { useWebSocket } from '@/hooks/useWebSocket';

export default function DriverOrdersPage() {
    const { user } = useAuth();
    const [orders, setOrders] = useState<Order[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [filter, setFilter] = useState<OrderFilter>('active');

    const fetchOrders = useCallback(async () => {
        try {
            setError(null);
            const response = await apiClient.getDriverOrders(user?.driverId);
            setOrders(response.orders);
        } catch (err) {
            setError('Failed to load orders');
            console.error(err);
        } finally {
            setIsLoading(false);
        }
    }, [user?.driverId]);

    // WebSocket Integration for Real-time Updates
    useWebSocket((message) => {
        console.log('Order update received:', message);
        // Refresh list when any order update occurs
        fetchOrders();
    });

    useEffect(() => {
        fetchOrders();
        // Keep polling as backup
        const interval = setInterval(fetchOrders, 30000); // Relaxed polling to 30s
        return () => clearInterval(interval);
    }, [fetchOrders]);

    const activeOrders = orders.filter(o =>
        o.status === OrderStatus.ASSIGNED ||
        o.status === OrderStatus.PICKED_UP ||
        o.status === OrderStatus.DELIVERING
    );

    const completedOrders = orders.filter(o =>
        o.status === OrderStatus.DELIVERED ||
        o.status === OrderStatus.FAILED ||
        o.status === OrderStatus.CANCELLED
    );

    const displayedOrders = filter === 'active' ? activeOrders : completedOrders;

    if (isLoading) {
        return <LoadingState />;
    }

    if (error) {
        return <ErrorState message={error} onRetry={fetchOrders} />;
    }

    return (
        <div className="min-h-screen bg-slate-50 pb-20">
            {/* Header */}
            <div className="bg-white px-4 py-4 border-b border-slate-200">
                <h1 className="text-xl font-bold text-slate-900">My Orders</h1>
            </div>

            {/* Filter Tabs */}
            <div className="bg-white px-4 py-2 border-b border-slate-200">
                <div className="flex gap-1 bg-slate-100 p-1 rounded-lg">
                    <button
                        onClick={() => setFilter('active')}
                        className={cn(
                            'flex-1 py-2 text-sm font-medium rounded-md transition-colors',
                            filter === 'active'
                                ? 'bg-white text-slate-900 shadow-sm'
                                : 'text-slate-600'
                        )}
                    >
                        Active ({activeOrders.length})
                    </button>
                    <button
                        onClick={() => setFilter('completed')}
                        className={cn(
                            'flex-1 py-2 text-sm font-medium rounded-md transition-colors',
                            filter === 'completed'
                                ? 'bg-white text-slate-900 shadow-sm'
                                : 'text-slate-600'
                        )}
                    >
                        Completed ({completedOrders.length})
                    </button>
                </div>
            </div>

            {/* Orders List */}
            <div className="p-4 space-y-3">
                {displayedOrders.length === 0 ? (
                    <EmptyState
                        title={filter === 'active' ? 'No active orders' : 'No completed orders'}
                        description={filter === 'active'
                            ? "You'll see new orders here when assigned"
                            : "Your completed deliveries will appear here"
                        }
                    />
                ) : (
                    displayedOrders.map((order) => (
                        <Link
                            key={order.id}
                            href={`/driver/orders/${order.id}`}
                            className="block bg-white rounded-card border border-slate-200 p-4 hover:border-slate-300 transition-colors"
                        >
                            <div className="flex items-center justify-between mb-2">
                                <div className="flex items-center gap-2">
                                    <span className="font-semibold text-slate-900">{order.orderCode}</span>
                                    {order.priority === 1 && (
                                        <span className="px-1.5 py-0.5 bg-red-100 text-red-700 text-xs font-bold rounded">
                                            URGENT
                                        </span>
                                    )}
                                </div>
                                <StatusBadge status={order.status} size="compact" />
                            </div>

                            <div className="flex items-center gap-1.5 text-sm text-slate-600">
                                <MapPin className="h-3.5 w-3.5 text-emerald-500" />
                                <span className="truncate">{order.pickupLocation}</span>
                                <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                                <MapPin className="h-3.5 w-3.5 text-red-500" />
                                <span className="truncate">{order.deliveryLocation}</span>
                            </div>

                            {/* Details: Description & Fragile */}
                            {(order.description || order.requiresCare) && (
                                <div className="mt-3 space-y-2">
                                    {order.description && (
                                        <div className="text-sm text-slate-600 bg-slate-50 p-2 rounded border border-slate-100">
                                            <span className="font-medium text-slate-700">Note:</span> {order.description}
                                        </div>
                                    )}
                                    {order.requiresCare && (
                                        <div className="flex">
                                            <span className="px-2 py-1 rounded text-xs font-medium bg-amber-100 text-amber-700 border border-amber-200 flex items-center gap-1">
                                                <Package className="h-3 w-3" />
                                                Fragile / Handle with Care
                                            </span>
                                        </div>
                                    )}
                                </div>
                            )}

                            <div className="flex items-center justify-between mt-3 pt-3 border-t border-slate-50 text-xs text-slate-500">
                                <span>{order.studentName}</span>
                                <div className="flex items-center gap-1">
                                    <Clock className="h-3 w-3" />
                                    <span>{order.orderTime ? formatRelativeTime(order.orderTime) : 'Just now'}</span>
                                </div>
                            </div>
                        </Link>
                    ))
                )}
            </div>
        </div>
    );
}
