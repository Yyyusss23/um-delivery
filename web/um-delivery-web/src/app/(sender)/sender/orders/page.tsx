'use client';

import Link from 'next/link';
import { apiClient } from '@/lib/api';
import { Order, OrderStatus, Bid } from '@/lib/types';
import { usePolling, toast } from '@/lib/hooks';
import { Package, MapPin, Clock, ArrowRight, Plus, X, Inbox, Loader2, User, History } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LoadingState, ErrorState, EmptyState, ConfirmDialog } from '@/components/states/UIStates';
import { useState } from 'react';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

const statusStyles: Record<string, string> = {
    pending: 'bg-amber-100 text-amber-700',
    assigned: 'bg-blue-100 text-blue-700',
    picked_up: 'bg-indigo-100 text-indigo-700',
    delivering: 'bg-purple-100 text-purple-700',
    delivered: 'bg-emerald-100 text-emerald-700',
    cancelled: 'bg-red-100 text-red-700',
};

export default function SenderOrdersPage() {
    const [cancelOrderId, setCancelOrderId] = useState<string | null>(null);
    const [cancelling, setCancelling] = useState(false);
    const [activeTab, setActiveTab] = useState<'active' | 'history'>('active');

    // Bidding State
    const [viewBidsOrderId, setViewBidsOrderId] = useState<string | null>(null);
    const [bids, setBids] = useState<Bid[]>([]);
    const [loadingBids, setLoadingBids] = useState(false);
    const [acceptingBidId, setAcceptingBidId] = useState<string | null>(null);

    const { data: ordersData, error, isLoading, refetch } = usePolling({
        fetcher: () => apiClient.getSenderOrders(),
        interval: 15000,
    });

    const orders = ordersData?.orders || [];

    // Split orders into active and history
    const activeOrders = orders.filter((o: Order) =>
        ['pending', 'assigned', 'picked_up', 'delivering'].includes(o.status)
    );
    const historyOrders = orders.filter((o: Order) =>
        ['delivered', 'cancelled', 'failed'].includes(o.status)
    );
    const displayOrders = activeTab === 'active' ? activeOrders : historyOrders;

    const handleCancel = async () => {
        if (!cancelOrderId) return;
        setCancelling(true);
        try {
            await apiClient.cancelOrder(cancelOrderId);
            toast.success('Order cancelled');
            refetch();
        } catch (err) {
            toast.error(err instanceof Error ? err.message : 'Failed to cancel order');
        } finally {
            setCancelling(false);
            setCancelOrderId(null);
        }
    };

    const handleViewBids = async (orderId: string) => {
        setViewBidsOrderId(orderId);
        setLoadingBids(true);
        try {
            const data = await apiClient.getBids(orderId);
            setBids(data);
        } catch (err) {
            toast.error('Failed to load bids');
            setBids([]);
        } finally {
            setLoadingBids(false);
        }
    };

    const handleAcceptBid = async (bid: Bid) => {
        setAcceptingBidId(bid.id);
        try {
            await apiClient.acceptBid(bid.id);
            toast.success('Bid accepted! Driver assigned.');
            setViewBidsOrderId(null);
            refetch(); // Refresh orders to show updated status
        } catch (err) {
            toast.error(err instanceof Error ? err.message : 'Failed to accept bid');
        } finally {
            setAcceptingBidId(null);
        }
    };

    if (isLoading && !ordersData) return <LoadingState />;
    if (error && !ordersData) return <ErrorState message={error.message} onRetry={refetch} />;

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">My Orders</h1>
                    <p className="text-slate-500">{orders?.length || 0} total orders</p>
                </div>
                <Link href="/sender/orders/new">
                    <Button className="bg-indigo-600 hover:bg-indigo-700 text-white gap-2">
                        <Plus className="h-4 w-4" />
                        New Order
                    </Button>
                </Link>
            </div>

            {/* Tabs */}
            <div className="flex gap-1 p-1 bg-slate-100 rounded-lg w-fit">
                <button
                    onClick={() => setActiveTab('active')}
                    className={cn(
                        'px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-1.5',
                        activeTab === 'active'
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                    )}
                >
                    <Package className="h-4 w-4" />
                    Active ({activeOrders.length})
                </button>
                <button
                    onClick={() => setActiveTab('history')}
                    className={cn(
                        'px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-1.5',
                        activeTab === 'history'
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                    )}
                >
                    <History className="h-4 w-4" />
                    History ({historyOrders.length})
                </button>
            </div>

            {displayOrders && displayOrders.length > 0 ? (
                <div className="space-y-4">
                    {displayOrders.map((order: Order) => (
                        <div key={order.id} className="glass-card rounded-xl p-5">
                            {/* Header: Code & Date */}
                            <div className="flex items-center justify-between mb-2">
                                <span className="font-mono text-sm font-semibold text-slate-800">
                                    {order.orderCode}
                                </span>
                                <div className="flex items-center gap-1 text-xs text-slate-400">
                                    <Clock className="h-3.5 w-3.5" />
                                    {order.updatedAt ? new Date(order.updatedAt).toLocaleString() : (order.createdAt ? new Date(order.createdAt).toLocaleString() : 'Recently')}
                                </div>
                            </div>

                            {/* Status Row */}
                            <div className="flex items-center gap-2 mb-3">
                                <span className={`px-2 py-0.5 rounded text-xs font-medium ${statusStyles[order.status] || 'bg-slate-100 text-slate-600'}`}>
                                    {order.status.replace('_', ' ').toUpperCase()}
                                </span>
                                {order.priority === 1 && (
                                    <span className="px-2 py-0.5 rounded text-xs font-medium bg-red-500 text-white">
                                        URGENT
                                    </span>
                                )}
                            </div>

                            {/* Location Info */}
                            <div className="flex items-center text-sm text-slate-600 mb-3 bg-slate-50/50 p-2 rounded-lg border border-slate-100">
                                <div className="flex items-center gap-2 flex-1">
                                    <MapPin className="h-4 w-4 text-emerald-500 shrink-0" />
                                    <span className="truncate">{order.pickupLocation}</span>
                                </div>
                                <ArrowRight className="h-4 w-4 mx-2 text-slate-300 shrink-0" />
                                <div className="flex items-center gap-2 flex-1 justify-end text-right">
                                    <span className="truncate">{order.deliveryLocation}</span>
                                    <MapPin className="h-4 w-4 text-red-500 shrink-0" />
                                </div>
                            </div>

                            {/* Driver Info */}
                            {order.assignedDriver && (
                                <div className="mb-3 text-xs flex items-center gap-2 text-blue-600 bg-blue-50/50 px-2 py-1.5 rounded w-fit">
                                    <span className="font-medium">Driver:</span> {order.assignedDriver}
                                </div>
                            )}

                            {/* New Details Section */}
                            <div className="mt-3">
                                {order.description && (
                                    <div className="w-full text-sm text-slate-600 bg-slate-50 p-2 rounded mb-1 border border-slate-100">
                                        <span className="font-medium">Note:</span> {order.description}
                                    </div>
                                )}
                            </div>

                            <div className="flex items-center justify-between mt-4 border-t border-slate-100 pt-3">
                                <div>
                                    {order.requiresCare && (
                                        <span className="px-2 py-1 rounded text-xs font-medium bg-amber-100 text-amber-700 border border-amber-200 flex items-center gap-1">
                                            <Package className="h-3 w-3" />
                                            Fragile / Care
                                        </span>
                                    )}
                                </div>
                                <div className="flex gap-2">
                                    {order.status === 'pending' && (
                                        <Button
                                            variant="secondary"
                                            size="sm"
                                            onClick={() => handleViewBids(order.id)}
                                            className="text-indigo-600 bg-indigo-50 border-indigo-200 hover:bg-indigo-100"
                                        >
                                            <Inbox className="h-4 w-4 mr-1" />
                                            View Bids
                                        </Button>
                                    )}
                                    {['pending', 'assigned'].includes(order.status) && (
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => setCancelOrderId(order.id)}
                                            className="text-red-600 border-red-200 hover:bg-red-50"
                                        >
                                            <X className="h-4 w-4 mr-1" />
                                            Cancel
                                        </Button>
                                    )}
                                    {['assigned', 'picked_up', 'delivering', 'pending', 'delivered'].includes(order.status) && (
                                        <Link href={`/sender/track/${order.id}`}>
                                            <Button size="sm" className="bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm shadow-indigo-200">
                                                {order.status === 'delivered' ? 'View Details' : 'Track Order'}
                                            </Button>
                                        </Link>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <EmptyState
                    icon={activeTab === 'history' ? <History className="h-8 w-8 text-slate-400" /> : <Package className="h-8 w-8 text-slate-400" />}
                    title={activeTab === 'history' ? 'No order history' : 'No active orders'}
                    description={activeTab === 'history' ? 'Completed and cancelled orders will appear here' : 'Create your first delivery order'}
                    action={activeTab === 'active' ? (
                        <Link href="/sender/orders/new">
                            <Button className="bg-indigo-600 hover:bg-indigo-700 text-white">
                                Create Order
                            </Button>
                        </Link>
                    ) : undefined}
                />
            )}

            <ConfirmDialog
                isOpen={!!cancelOrderId}
                title="Cancel Order"
                message="Are you sure you want to cancel this order?"
                confirmText={cancelling ? 'Cancelling...' : 'Cancel Order'}
                cancelText="Keep Order"
                variant="danger"
                onConfirm={handleCancel}
                onCancel={() => setCancelOrderId(null)}
            />

            <Dialog open={!!viewBidsOrderId} onOpenChange={(open) => !open && setViewBidsOrderId(null)}>
                <DialogContent className="bg-white sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle className="text-xl font-semibold text-slate-900">Bids for Order</DialogTitle>
                        <DialogDescription className="text-slate-500">
                            Review delivery offers from drivers.
                        </DialogDescription>
                    </DialogHeader>

                    {loadingBids ? (
                        <div className="flex justify-center py-12">
                            <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
                        </div>
                    ) : bids.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-12 text-center">
                            <div className="h-16 w-16 rounded-full bg-slate-50 flex items-center justify-center mb-4">
                                <Inbox className="h-8 w-8 text-slate-400" />
                            </div>
                            <h3 className="text-lg font-medium text-slate-900 mb-1">No bids yet</h3>
                            <p className="text-sm text-slate-500 max-w-xs">
                                Drivers haven't placed any bids on this order yet. Check back later or notify drivers.
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-3 mt-4">
                            {bids.map((bid) => (
                                <div key={bid.id} className="flex items-center justify-between p-3 rounded-lg border border-slate-200 hover:bg-slate-50">
                                    <div className="flex items-center gap-3">
                                        <div className="h-10 w-10 rounded-full bg-slate-100 flex items-center justify-center">
                                            <User className="h-5 w-5 text-slate-500" />
                                        </div>
                                        <div>
                                            <p className="font-medium text-slate-900">{bid.driverName}</p>
                                            <p className="text-xs text-slate-500">{new Date(bid.createdAt).toLocaleTimeString()}</p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <span className="font-bold text-lg text-green-600">${bid.amount.toFixed(2)}</span>
                                        {bid.status === 'PENDING' ? (
                                            <Button
                                                size="sm"
                                                onClick={() => handleAcceptBid(bid)}
                                                disabled={!!acceptingBidId}
                                                className="bg-indigo-600 hover:bg-indigo-700"
                                            >
                                                {acceptingBidId === bid.id ? (
                                                    <Loader2 className="h-4 w-4 animate-spin" />
                                                ) : 'Accept'}
                                            </Button>
                                        ) : (
                                            <Badge variant={bid.status === 'ACCEPTED' ? 'default' : 'secondary'}>
                                                {bid.status}
                                            </Badge>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </DialogContent>
            </Dialog>
        </div>
    );
}
