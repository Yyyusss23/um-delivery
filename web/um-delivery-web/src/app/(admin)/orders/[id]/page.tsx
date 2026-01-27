'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { OrderDetail as OrderDetailType, OrderStatus } from '@/lib/types';
import { apiClient } from '@/lib/api';
import { StatusBadge, PriorityBadge } from '@/components/ui/Badges';
import { OrderTimeline } from '@/components/orders/Timeline';
import { Button } from '@/components/ui/button';
import { LoadingState, ErrorState, ConfirmDialog } from '@/components/states/UIStates';
import { showToast } from '@/lib/hooks';
import { cn, getInitials } from '@/lib/utils';
import { ArrowLeft, MapPin, User, Clock, Phone, RefreshCw, Route, ArrowRight } from 'lucide-react';
import Link from 'next/link';

// ==========================================
// Order Detail Page
// ==========================================

export default function OrderDetailPage() {
    const params = useParams();
    const router = useRouter();
    const orderId = params.id as string;

    const [order, setOrder] = useState<OrderDetailType | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Action states
    const [showCancelDialog, setShowCancelDialog] = useState(false);
    const [showReassignDialog, setShowReassignDialog] = useState(false);
    const [isActioning, setIsActioning] = useState(false);

    // Fetch order detail
    const fetchOrder = useCallback(async () => {
        try {
            setError(null);
            const response = await apiClient.getOrder(orderId);
            setOrder(response);
        } catch (err) {
            setError('Failed to load order');
            console.error(err);
        } finally {
            setIsLoading(false);
        }
    }, [orderId]);

    useEffect(() => {
        fetchOrder();
        // Poll every 5 seconds per spec
        const interval = setInterval(fetchOrder, 5000);
        return () => clearInterval(interval);
    }, [fetchOrder]);

    // Handle cancel
    const handleCancel = async () => {
        if (!order) return;
        setIsActioning(true);
        try {
            await apiClient.cancelOrder(order.id);
            showToast('success', `Order ${order.orderCode} cancelled`);
            setShowCancelDialog(false);
            fetchOrder();
        } catch (err) {
            showToast('error', 'Failed to cancel order');
            console.error(err);
        } finally {
            setIsActioning(false);
        }
    };

    if (isLoading) {
        return <LoadingState />;
    }

    if (error || !order) {
        return <ErrorState message={error || 'Order not found'} onRetry={fetchOrder} />;
    }

    const canCancel = order.status === OrderStatus.PENDING || order.status === OrderStatus.ASSIGNED;
    const canReassign = order.status === OrderStatus.ASSIGNED;

    return (
        <div className="h-full flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-white">
                <div className="flex items-center gap-4">
                    <Link
                        href="/orders"
                        className="p-2 hover:bg-slate-100 rounded-button transition-colors"
                    >
                        <ArrowLeft className="h-5 w-5 text-slate-600" />
                    </Link>
                    <div>
                        <div className="flex items-center gap-3">
                            <h1 className="text-2xl font-bold text-slate-900">{order.orderCode}</h1>
                            {order.priority === 1 && <PriorityBadge priority={1} />}
                            <StatusBadge status={order.status} />
                        </div>
                    </div>
                </div>

                <button
                    onClick={fetchOrder}
                    className="p-2 bg-slate-100 rounded-button text-slate-600 hover:bg-slate-200 transition-colors"
                    title="Refresh"
                >
                    <RefreshCw className="h-4 w-4" />
                </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto">
                <div className="max-w-4xl mx-auto p-6 space-y-6">
                    {/* Customer Info */}
                    <div className="bg-white rounded-card border border-slate-200 p-5">
                        <h2 className="font-semibold text-slate-900 mb-4">Customer</h2>
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center">
                                <User className="h-6 w-6 text-slate-500" />
                            </div>
                            <div>
                                <div className="font-medium text-slate-900">{order.studentName}</div>
                                {order.studentEmail && (
                                    <div className="text-sm text-slate-500">{order.studentEmail}</div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Route */}
                    <div className="bg-white rounded-card border border-slate-200 p-5">
                        <h2 className="font-semibold text-slate-900 mb-4">Route</h2>
                        <div className="space-y-4">
                            <div className="flex items-start gap-3">
                                <div className="w-8 h-8 bg-emerald-100 rounded-full flex items-center justify-center flex-shrink-0">
                                    <MapPin className="h-4 w-4 text-emerald-600" />
                                </div>
                                <div>
                                    <div className="text-xs text-slate-500 uppercase">Pickup</div>
                                    <div className="font-medium text-slate-900">{order.pickupLocation}</div>
                                    <div className="text-sm text-slate-500">{order.pickupLocationCode}</div>
                                </div>
                            </div>

                            <div className="ml-4 h-8 border-l-2 border-dashed border-slate-200" />

                            <div className="flex items-start gap-3">
                                <div className="w-8 h-8 bg-red-100 rounded-full flex items-center justify-center flex-shrink-0">
                                    <MapPin className="h-4 w-4 text-red-600" />
                                </div>
                                <div>
                                    <div className="text-xs text-slate-500 uppercase">Delivery</div>
                                    <div className="font-medium text-slate-900">{order.deliveryLocation}</div>
                                    <div className="text-sm text-slate-500">{order.deliveryLocationCode}</div>
                                </div>
                            </div>
                        </div>

                        {order.route && (
                            <div className="mt-4 pt-4 border-t border-slate-100 flex items-center gap-4 text-sm text-slate-600">
                                <div className="flex items-center gap-1.5">
                                    <Route className="h-4 w-4" />
                                    <span>{order.route.totalDistance}m</span>
                                </div>
                                <div className="flex items-center gap-1.5">
                                    <Clock className="h-4 w-4" />
                                    <span>~{order.route.estimatedMinutes} min</span>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Driver Info */}
                    {order.assignedDriver && (
                        <div className="bg-white rounded-card border border-slate-200 p-5">
                            <h2 className="font-semibold text-slate-900 mb-4">Assigned Driver</h2>
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-4">
                                    <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                                        <span className="text-lg font-semibold text-blue-600">
                                            {getInitials(order.assignedDriver)}
                                        </span>
                                    </div>
                                    <div>
                                        <div className="font-medium text-slate-900">{order.assignedDriver}</div>
                                        <div className="text-sm text-slate-500">{order.assignedDriverCode}</div>
                                    </div>
                                </div>
                                <Button variant="outline" size="sm" className="gap-2">
                                    <Phone className="h-4 w-4" />
                                    Contact
                                </Button>
                            </div>
                        </div>
                    )}

                    {/* Timeline */}
                    <div className="bg-white rounded-card border border-slate-200 p-5">
                        <h2 className="font-semibold text-slate-900 mb-4">Timeline</h2>
                        <OrderTimeline
                            timeline={order.timeline}
                            currentStatus={order.status}
                        />
                    </div>

                    {/* Notes */}
                    {order.notes && (
                        <div className="bg-white rounded-card border border-slate-200 p-5">
                            <h2 className="font-semibold text-slate-900 mb-2">Notes</h2>
                            <p className="text-slate-600">{order.notes}</p>
                        </div>
                    )}

                    {/* Actions */}
                    {(canCancel || canReassign) && (
                        <div className="flex items-center gap-3">
                            {canReassign && (
                                <Button
                                    variant="outline"
                                    onClick={() => setShowReassignDialog(true)}
                                >
                                    Reassign Driver
                                </Button>
                            )}
                            {canCancel && (
                                <Button
                                    variant="destructive"
                                    onClick={() => setShowCancelDialog(true)}
                                >
                                    Cancel Order
                                </Button>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {/* Cancel Dialog */}
            <ConfirmDialog
                isOpen={showCancelDialog}
                title="Cancel Order"
                message={`Cancel order ${order.orderCode}? ${order.assignedDriver ? `Driver ${order.assignedDriver} will be notified.` : ''} This action cannot be undone.`}
                confirmText={isActioning ? 'Cancelling...' : 'Cancel Order'}
                variant="danger"
                onConfirm={handleCancel}
                onCancel={() => setShowCancelDialog(false)}
            />

            {/* Reassign Dialog - placeholder */}
            <ConfirmDialog
                isOpen={showReassignDialog}
                title="Reassign Driver"
                message={`Reassign order ${order.orderCode} from ${order.assignedDriver}? The current driver will be notified.`}
                confirmText="Go to Dispatch"
                onConfirm={() => {
                    router.push(`/dispatch?orderId=${order.id}`);
                }}
                onCancel={() => setShowReassignDialog(false)}
            />
        </div>
    );
}
