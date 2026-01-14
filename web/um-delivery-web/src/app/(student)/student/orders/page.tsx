'use client';

import Link from 'next/link';
import { apiClient } from '@/lib/api';
import { Order, OrderStatus } from '@/lib/types';
import { usePolling, toast } from '@/lib/hooks';
import { Package, MapPin, Clock, ArrowRight, Plus, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LoadingState, ErrorState, EmptyState, ConfirmDialog } from '@/components/states/UIStates';
import { useState } from 'react';

const statusStyles: Record<string, string> = {
    pending: 'bg-amber-100 text-amber-700',
    assigned: 'bg-blue-100 text-blue-700',
    picked_up: 'bg-indigo-100 text-indigo-700',
    delivering: 'bg-purple-100 text-purple-700',
    delivered: 'bg-emerald-100 text-emerald-700',
    cancelled: 'bg-red-100 text-red-700',
};

export default function StudentOrdersPage() {
    const [cancelOrderId, setCancelOrderId] = useState<string | null>(null);
    const [cancelling, setCancelling] = useState(false);

    const { data: ordersData, error, isLoading, refetch } = usePolling({
        fetcher: () => apiClient.getStudentOrders(),
        interval: 15000,
    });

    const orders = ordersData?.orders || [];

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

    if (isLoading && !ordersData) return <LoadingState />;
    if (error && !ordersData) return <ErrorState message={error.message} onRetry={refetch} />;

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">My Orders</h1>
                    <p className="text-slate-500">{orders?.length || 0} total orders</p>
                </div>
                <Link href="/student/orders/new">
                    <Button className="bg-indigo-600 hover:bg-indigo-700 text-white gap-2">
                        <Plus className="h-4 w-4" />
                        New Order
                    </Button>
                </Link>
            </div>

            {orders && orders.length > 0 ? (
                <div className="space-y-4">
                    {orders.map((order) => (
                        <div key={order.id} className="glass-card rounded-xl p-5">
                            <div className="flex items-start justify-between mb-3">
                                <div>
                                    <span className="font-mono text-sm font-semibold text-slate-800">
                                        {order.orderCode}
                                    </span>
                                    <span className={`ml-2 px-2 py-0.5 rounded text-xs font-medium ${statusStyles[order.status] || 'bg-slate-100 text-slate-600'}`}>
                                        {order.status.replace('_', ' ').toUpperCase()}
                                    </span>
                                </div>
                                {order.priority === 1 && (
                                    <span className="px-2 py-0.5 rounded text-xs font-medium bg-red-500 text-white">
                                        URGENT
                                    </span>
                                )}
                            </div>

                            <div className="flex items-center text-sm text-slate-600 mb-2">
                                <MapPin className="h-4 w-4 text-emerald-500 mr-1" />
                                <span>{order.pickupLocation}</span>
                                <ArrowRight className="h-4 w-4 mx-2 text-slate-300" />
                                <MapPin className="h-4 w-4 text-red-500 mr-1" />
                                <span>{order.deliveryLocation}</span>
                            </div>

                            <div className="flex items-center gap-4 text-xs text-slate-400">
                                <div className="flex items-center gap-1">
                                    <Clock className="h-3.5 w-3.5" />
                                    {new Date(order.orderTime).toLocaleString()}
                                </div>
                                {order.assignedRider && (
                                    <span className="text-blue-600">Rider: {order.assignedRider}</span>
                                )}
                            </div>

                            <div className="flex gap-2 mt-4">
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
                                {['assigned', 'picked_up', 'delivering'].includes(order.status) && (
                                    <Link href={`/student/track/${order.id}`}>
                                        <Button size="sm" className="bg-indigo-600 hover:bg-indigo-700 text-white">
                                            Track Order
                                        </Button>
                                    </Link>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <EmptyState
                    icon={<Package className="h-8 w-8 text-slate-400" />}
                    title="No orders yet"
                    description="Create your first delivery order"
                    action={
                        <Link href="/student/orders/new">
                            <Button className="bg-indigo-600 hover:bg-indigo-700 text-white">
                                Create Order
                            </Button>
                        </Link>
                    }
                />
            )}

            <ConfirmDialog
                isOpen={!!cancelOrderId}
                title="Cancel Order"
                message="Are you sure you want to cancel this order?"
                confirmText={cancelling ? 'Cancelling...' : 'Cancel Order'}
                variant="danger"
                onConfirm={handleCancel}
                onCancel={() => setCancelOrderId(null)}
            />
        </div>
    );
}
