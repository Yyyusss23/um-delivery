'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import { Order, OrderStatus } from '@/lib/types';
import { apiClient } from '@/lib/api';
import { OrderCard, OrderCardList, DensityMode } from '@/components/orders/OrderCard';
import { DensityToggle } from '@/components/ui/Controls';
import { Button } from '@/components/ui/button';
import { LoadingState, EmptyState, ErrorState, ConfirmDialog } from '@/components/states/UIStates';
import { showToast } from '@/lib/hooks';
import { cn } from '@/lib/utils';
import { Plus, Search, RefreshCw, X } from 'lucide-react';
import Link from 'next/link';

// ==========================================
// Status Tabs
// ==========================================

const STATUS_TABS = [
    { value: 'all', label: 'All' },
    { value: OrderStatus.PENDING, label: 'Pending' },
    { value: OrderStatus.ASSIGNED, label: 'Assigned' },
    { value: OrderStatus.DELIVERING, label: 'Delivering' },
    { value: OrderStatus.DELIVERED, label: 'Delivered' },
    { value: OrderStatus.CANCELLED, label: 'Cancelled' },
] as const;

type StatusFilter = 'all' | OrderStatus;

// ==========================================
// Orders List Page
// ==========================================

export default function OrdersPage() {
    const [orders, setOrders] = useState<Order[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Filters
    const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [density, setDensity] = useState<DensityMode>('comfortable');

    // Cancel dialog state
    const [cancelOrder, setCancelOrder] = useState<Order | null>(null);
    const [isCancelling, setIsCancelling] = useState(false);

    // Fetch orders
    const fetchOrders = useCallback(async () => {
        try {
            setError(null);
            const response = await apiClient.getOrders();
            setOrders(response.orders);
        } catch (err) {
            setError('Failed to load orders');
            console.error(err);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchOrders();
        // Poll every 15 seconds per spec
        const interval = setInterval(fetchOrders, 15000);
        return () => clearInterval(interval);
    }, [fetchOrders]);

    // Filter and search orders
    const filteredOrders = useMemo(() => {
        return orders
            .filter(o => statusFilter === 'all' || o.status === statusFilter)
            .filter(o => {
                if (!searchQuery) return true;
                const query = searchQuery.toLowerCase();
                return (
                    o.orderCode.toLowerCase().includes(query) ||
                    o.studentName.toLowerCase().includes(query) ||
                    o.pickupLocation.toLowerCase().includes(query) ||
                    o.deliveryLocation.toLowerCase().includes(query)
                );
            })
            .sort((a, b) => {
                // Sort by priority first, then by order time (newest first)
                if (a.priority !== b.priority) return a.priority - b.priority;
                return new Date(b.orderTime).getTime() - new Date(a.orderTime).getTime();
            });
    }, [orders, statusFilter, searchQuery]);

    // Status counts for tabs
    const statusCounts = useMemo(() => {
        const counts: Record<string, number> = { all: orders.length };
        for (const status of Object.values(OrderStatus)) {
            counts[status] = orders.filter(o => o.status === status).length;
        }
        return counts;
    }, [orders]);

    // Handle cancel
    const handleCancel = async () => {
        if (!cancelOrder) return;

        setIsCancelling(true);
        try {
            await apiClient.cancelOrder(cancelOrder.id);
            setOrders(prev => prev.map(o =>
                o.id === cancelOrder.id
                    ? { ...o, status: OrderStatus.CANCELLED }
                    : o
            ));
            showToast('success', `Order ${cancelOrder.orderCode} cancelled`);
            setCancelOrder(null);
        } catch (err) {
            showToast('error', 'Failed to cancel order');
            console.error(err);
        } finally {
            setIsCancelling(false);
        }
    };

    if (isLoading) {
        return <LoadingState />;
    }

    if (error) {
        return <ErrorState message={error} onRetry={fetchOrders} />;
    }

    return (
        <div className="h-full flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-white">
                <div className="flex items-center gap-4">
                    <h1 className="text-2xl font-bold text-slate-900">Orders</h1>
                    <span className="text-slate-500">({orders.length})</span>
                </div>

                <div className="flex items-center gap-3">
                    <Link
                        href="/dispatch"
                        className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-white text-sm font-medium rounded-button hover:bg-primary/90 transition-colors"
                    >
                        <Plus className="h-4 w-4" />
                        Dispatch
                    </Link>

                    <button
                        onClick={fetchOrders}
                        className="p-2 bg-slate-100 rounded-button text-slate-600 hover:bg-slate-200 transition-colors"
                        title="Refresh"
                    >
                        <RefreshCw className="h-4 w-4" />
                    </button>
                </div>
            </div>

            {/* Filters */}
            <div className="px-6 py-4 border-b border-slate-200 bg-white space-y-4">
                {/* Search */}
                <div className="relative max-w-md">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                        type="text"
                        placeholder="Search orders, customers, locations..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-button text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    />
                    {searchQuery && (
                        <button
                            onClick={() => setSearchQuery('')}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    )}
                </div>

                {/* Status Tabs + Density */}
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
                        {STATUS_TABS.map((tab) => (
                            <button
                                key={tab.value}
                                onClick={() => setStatusFilter(tab.value)}
                                className={cn(
                                    'px-3 py-1.5 rounded-md text-sm font-medium transition-colors',
                                    statusFilter === tab.value
                                        ? 'bg-white text-slate-900 shadow-sm'
                                        : 'text-slate-600 hover:text-slate-900'
                                )}
                            >
                                {tab.label}
                                <span className="ml-1.5 text-xs text-slate-400">
                                    {statusCounts[tab.value] || 0}
                                </span>
                            </button>
                        ))}
                    </div>

                    <DensityToggle mode={density} onChange={setDensity} />
                </div>
            </div>

            {/* Orders List */}
            <div className="flex-1 overflow-y-auto p-6 bg-slate-50">
                {filteredOrders.length === 0 ? (
                    <EmptyState
                        title="No orders found"
                        description={
                            searchQuery
                                ? `No orders match "${searchQuery}"`
                                : statusFilter !== 'all'
                                    ? `No ${statusFilter} orders`
                                    : 'No orders yet'
                        }
                        action={
                            (searchQuery || statusFilter !== 'all') && (
                                <Button
                                    variant="outline"
                                    onClick={() => {
                                        setSearchQuery('');
                                        setStatusFilter('all');
                                    }}
                                >
                                    Clear Filters
                                </Button>
                            )
                        }
                    />
                ) : (
                    <OrderCardList
                        orders={filteredOrders}
                        density={density}
                        onSelect={(order) => {
                            // Navigate to order detail
                            window.location.href = `/orders/${order.id}`;
                        }}
                        onCancel={(order) => setCancelOrder(order)}
                    />
                )}
            </div>

            {/* Cancel Confirmation Dialog */}
            <ConfirmDialog
                isOpen={!!cancelOrder}
                title="Cancel Order"
                message={cancelOrder
                    ? `Cancel order ${cancelOrder.orderCode}? ${cancelOrder.assignedRider ? `Rider ${cancelOrder.assignedRider} will be notified.` : ''}`
                    : ''
                }
                confirmText={isCancelling ? 'Cancelling...' : 'Cancel Order'}
                variant="danger"
                onConfirm={handleCancel}
                onCancel={() => setCancelOrder(null)}
            />
        </div>
    );
}
