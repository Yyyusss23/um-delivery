'use client';

import { useSearchParams, useRouter } from 'next/navigation';

import { useState, useEffect, useMemo, useCallback } from 'react';
import { Order, OrderStatus } from '@/lib/types';
import { apiClient } from '@/lib/api';
import { OrderCard, OrderCardList, DensityMode } from '@/components/orders/OrderCard';
import { DensityToggle } from '@/components/ui/Controls';
import { Button } from '@/components/ui/button';
import { LoadingState, EmptyState, ErrorState, ConfirmDialog } from '@/components/states/UIStates';
import { showToast } from '@/lib/hooks';
import { cn } from '@/lib/utils';
import { Plus, Search, RefreshCw, X, ShieldAlert } from 'lucide-react';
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
    const router = useRouter();
    const [orders, setOrders] = useState<Order[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Filters
    const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [priorityFilter, setPriorityFilter] = useState<number | null>(null);
    const [density, setDensity] = useState<DensityMode>('comfortable');

    // Cancel dialog state
    const [cancelOrder, setCancelOrder] = useState<Order | null>(null);
    const [isCancelling, setIsCancelling] = useState(false);

    // Initialize from URL
    const searchParams = useSearchParams();
    useEffect(() => {
        const pFilter = searchParams.get('priority');
        if (pFilter === 'high') {
            setPriorityFilter(1); // Assuming 1 is high
        } else if (pFilter) {
            const p = parseInt(pFilter);
            if (!isNaN(p)) setPriorityFilter(p);
        }
    }, [searchParams]);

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
            .filter(o => !priorityFilter || o.priority === priorityFilter)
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
                return new Date(b.orderTime || 0).getTime() - new Date(a.orderTime || 0).getTime();
            });
    }, [orders, statusFilter, searchQuery, priorityFilter]);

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
                    <div className="flex items-center gap-2 px-3 py-1.5 bg-green-50 text-green-700 rounded-full border border-green-100 text-xs font-medium">
                        <span className="relative flex h-2 w-2">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                        </span>
                        Auto-Dispatch
                    </div>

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
            <div className="px-4 md:px-6 py-4 border-b border-slate-200 bg-white space-y-4">
                {/* Search */}
                <div className="relative w-full md:max-w-md">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                        type="text"
                        placeholder="Search..."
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

                {/* Active Filters Badges */}
                {(statusFilter !== 'all' || priorityFilter || searchQuery) && (
                    <div className="flex items-center gap-2 flex-wrap animate-in fade-in slide-in-from-top-2">
                        {priorityFilter && (
                            <div className="flex items-center gap-1 px-2.5 py-1 bg-rose-50 text-rose-700 rounded-full text-xs font-medium border border-rose-100">
                                <ShieldAlert className="h-3 w-3" /> Priority: High
                                <button onClick={() => setPriorityFilter(null)} className="ml-1 hover:bg-rose-200 rounded-full p-0.5">
                                    <X className="h-3 w-3" />
                                </button>
                            </div>
                        )}
                        {statusFilter !== 'all' && (
                            <div className="flex items-center gap-1 px-2.5 py-1 bg-slate-100 text-slate-700 rounded-full text-xs font-medium border border-slate-200">
                                Status: <span className="capitalize">{statusFilter}</span>
                                <button onClick={() => setStatusFilter('all')} className="ml-1 hover:bg-slate-200 rounded-full p-0.5">
                                    <X className="h-3 w-3" />
                                </button>
                            </div>
                        )}
                        {searchQuery && (
                            <div className="flex items-center gap-1 px-2.5 py-1 bg-indigo-50 text-indigo-700 rounded-full text-xs font-medium border border-indigo-100">
                                Search: "{searchQuery}"
                                <button onClick={() => setSearchQuery('')} className="ml-1 hover:bg-indigo-200 rounded-full p-0.5">
                                    <X className="h-3 w-3" />
                                </button>
                            </div>
                        )}
                    </div>
                )}

                {/* Status Tabs + Density */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg overflow-x-auto max-w-full scrollbar-hide">
                        {STATUS_TABS.map((tab) => (
                            <button
                                key={tab.value}
                                onClick={() => setStatusFilter(tab.value)}
                                className={cn(
                                    'px-3 py-1.5 rounded-md text-sm font-medium transition-colors whitespace-nowrap',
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

                    <div className="flex items-center justify-end gap-2 pl-0 sm:pl-2 sm:border-l border-slate-200">
                        <button
                            onClick={() => setPriorityFilter(priorityFilter === 1 ? null : 1)}
                            className={cn(
                                "p-1.5 rounded-md transition-all border",
                                priorityFilter === 1
                                    ? "bg-rose-50 border-rose-200 text-rose-600 ring-2 ring-rose-100"
                                    : "bg-white border-slate-200 text-slate-400 hover:text-slate-600 hover:border-slate-300"
                            )}
                            title="Filter High Priority"
                        >
                            <ShieldAlert className="h-4 w-4" />
                        </button>
                        <DensityToggle mode={density} onChange={setDensity} />
                    </div>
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
                            (searchQuery || statusFilter !== 'all' || priorityFilter) && (
                                <Button
                                    variant="outline"
                                    onClick={() => {
                                        setSearchQuery('');
                                        setStatusFilter('all');
                                        setPriorityFilter(null);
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
                            // Navigate to order detail (client-side to preserve auth)
                            router.push(`/orders/${order.id}`);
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
                    ? `Cancel order ${cancelOrder.orderCode}? ${cancelOrder.assignedDriver ? `Driver ${cancelOrder.assignedDriver} will be notified.` : ''}`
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
