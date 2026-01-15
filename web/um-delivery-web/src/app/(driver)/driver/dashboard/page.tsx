'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { Order, OrderStatus } from '@/lib/types';
import { apiClient } from '@/lib/api';
import { useAuth } from '@/components/auth/AuthProvider';
import { StatusBadge } from '@/components/ui/Badges';
import { Button } from '@/components/ui/button';
import { LoadingState, EmptyState, ErrorState } from '@/components/states/UIStates';
import { showToast } from '@/lib/hooks';
import { cn, formatTime } from '@/lib/utils';
import { MapPin, Navigation, Phone, CheckCircle, Clock, Package, ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { EnhancedMap } from '@/components/map/EnhancedMap';

// ==========================================
// Tap-Hold Button Component
// ==========================================

interface TapHoldButtonProps {
    onComplete: () => void;
    holdDuration?: number;
    disabled?: boolean;
    children: React.ReactNode;
    className?: string;
}

function TapHoldButton({ onComplete, holdDuration = 1000, disabled, children, className }: TapHoldButtonProps) {
    const [progress, setProgress] = useState(0);
    const [isHolding, setIsHolding] = useState(false);
    const intervalRef = useRef<NodeJS.Timeout | null>(null);
    const startTimeRef = useRef<number>(0);

    const startHold = () => {
        if (disabled) return;
        setIsHolding(true);
        startTimeRef.current = Date.now();

        intervalRef.current = setInterval(() => {
            const elapsed = Date.now() - startTimeRef.current;
            const newProgress = Math.min((elapsed / holdDuration) * 100, 100);
            setProgress(newProgress);

            if (elapsed >= holdDuration) {
                endHold(true);
            }
        }, 16);
    };

    const endHold = (completed = false) => {
        if (intervalRef.current) {
            clearInterval(intervalRef.current);
        }
        setIsHolding(false);
        setProgress(0);

        if (completed) {
            onComplete();
        }
    };

    useEffect(() => {
        return () => {
            if (intervalRef.current) {
                clearInterval(intervalRef.current);
            }
        };
    }, []);

    return (
        <button
            onMouseDown={startHold}
            onMouseUp={() => endHold(false)}
            onMouseLeave={() => endHold(false)}
            onTouchStart={startHold}
            onTouchEnd={() => endHold(false)}
            disabled={disabled}
            className={cn(
                'relative h-14 w-full rounded-button font-semibold text-white overflow-hidden transition-colors',
                disabled ? 'bg-slate-300 cursor-not-allowed' : 'bg-emerald-500 active:bg-emerald-600',
                className
            )}
        >
            {/* Progress bar */}
            <div
                className="absolute inset-0 bg-emerald-400 transition-all duration-75"
                style={{ width: `${progress}%` }}
            />

            {/* Content */}
            <span className="relative z-10 flex items-center justify-center gap-2">
                {isHolding ? (
                    <>
                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        Hold...
                    </>
                ) : (
                    children
                )}
            </span>
        </button>
    );
}

// ==========================================
// Driver Dashboard Page
// ==========================================

export default function DriverDashboardPage() {
    const { user } = useAuth();
    const [orders, setOrders] = useState<Order[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [isUpdating, setIsUpdating] = useState(false);
    const [trackData, setTrackData] = useState<any>(null);

    // Fetch driver's orders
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

    useEffect(() => {
        fetchOrders();
        // Poll every 10 seconds per spec
        const interval = setInterval(fetchOrders, 10000);
        return () => clearInterval(interval);
    }, [fetchOrders]);

    // Current active order
    const currentOrder = orders.find(o =>
        o.status === OrderStatus.ASSIGNED ||
        o.status === OrderStatus.PICKED_UP ||
        o.status === OrderStatus.DELIVERING
    );

    // Fetch tracking data for current order
    useEffect(() => {
        if (currentOrder) {
            apiClient.trackOrder(currentOrder.id)
                .then(setTrackData)
                .catch(console.error);
        } else {
            setTrackData(null);
        }
    }, [currentOrder?.id]);

    // Next queued order
    const nextOrder = orders.find(o =>
        o.status === OrderStatus.ASSIGNED && o.id !== currentOrder?.id
    );

    // Today's completed count
    const completedToday = orders.filter(o => o.status === OrderStatus.DELIVERED).length;

    // Handle status update using specific lifecycle methods
    const updateStatus = async (orderId: string, newStatus: OrderStatus) => {
        setIsUpdating(true);
        try {
            // Call the appropriate endpoint based on target status
            switch (newStatus) {
                case OrderStatus.PICKED_UP:
                    await apiClient.markPickedUp(orderId);
                    break;
                case OrderStatus.DELIVERING:
                    await apiClient.markDelivering(orderId);
                    break;
                case OrderStatus.DELIVERED:
                    await apiClient.markDelivered(orderId);
                    break;
                default:
                    throw new Error(`Unsupported status transition: ${newStatus}`);
            }
            showToast(
                'success',
                newStatus === OrderStatus.PICKED_UP ? 'Picked up!' :
                    newStatus === OrderStatus.DELIVERING ? 'Delivery started' :
                        newStatus === OrderStatus.DELIVERED ? '✓ Delivery complete!' : 'Status updated'
            );
            fetchOrders();
            // Refresh tracking data
            if (currentOrder) {
                apiClient.trackOrder(currentOrder.id).then(setTrackData);
            }
        } catch (err) {
            showToast('error', 'Failed to update status');
            console.error(err);
        } finally {
            setIsUpdating(false);
        }
    };

    // Get next action for current order
    const getNextAction = (order: Order) => {
        switch (order.status) {
            case OrderStatus.ASSIGNED:
                return { label: 'Pick Up', action: () => updateStatus(order.id, OrderStatus.PICKED_UP) };
            case OrderStatus.PICKED_UP:
                return { label: 'Start Delivery', action: () => updateStatus(order.id, OrderStatus.DELIVERING) };
            case OrderStatus.DELIVERING:
                return { label: 'Complete Delivery', action: () => updateStatus(order.id, OrderStatus.DELIVERED), tapHold: true };
            default:
                return null;
        }
    };

    // Get current phase location
    const getCurrentLocation = (order: Order) => {
        if (order.status === OrderStatus.ASSIGNED || order.status === OrderStatus.PICKED_UP) {
            return { label: 'GO TO PICKUP', location: order.pickupLocation, code: order.pickupLocationCode };
        }
        return { label: 'DELIVER TO', location: order.deliveryLocation, code: order.deliveryLocationCode };
    };

    if (isLoading) {
        return <LoadingState />;
    }

    if (error) {
        return <ErrorState message={error} onRetry={fetchOrders} />;
    }

    return (
        <div className="min-h-screen bg-slate-50 pb-20">
            {/* Header */}
            <div className="bg-white px-4 py-5 border-b border-slate-200">
                <h1 className="text-xl font-bold text-slate-900">Hey, {user?.name?.split(' ')[0] || 'Driver'}!</h1>
                <p className="text-sm text-slate-500 mt-0.5">{completedToday} deliveries today</p>
            </div>

            <div className="p-4 space-y-4">
                {/* Current Order */}
                {currentOrder ? (
                    <div className="bg-white rounded-card border-2 border-primary shadow-lg overflow-hidden">
                        <div className="bg-primary/5 px-4 py-2 border-b border-primary/20">
                            <span className="text-xs font-semibold text-primary uppercase tracking-wide">
                                Current Order
                            </span>
                        </div>

                        {/* Map View */}
                        <div className="h-64 w-full bg-slate-100 relative">
                            {currentOrder && trackData && (
                                <EnhancedMap
                                    height="100%"
                                    className="w-full h-full"
                                    orders={[{
                                        id: currentOrder.id,
                                        code: currentOrder.orderCode,
                                        pickupLat: trackData.pickupCoords?.lat || 0,
                                        pickupLng: trackData.pickupCoords?.lng || 0,
                                        deliveryLat: trackData.deliveryCoords?.lat || 0,
                                        deliveryLng: trackData.deliveryCoords?.lng || 0,
                                        status: currentOrder.status
                                    }]}
                                    drivers={trackData.driverLocation ? [{
                                        id: 'me',
                                        name: 'Me',
                                        lat: trackData.driverLocation.lat,
                                        lng: trackData.driverLocation.lng,
                                        status: 'delivering'
                                    }] : []}
                                    routePath={trackData.routePath}
                                    showClustering={false}
                                />
                            )}
                            {/* Loading state for map if trackData not ready */}
                            {currentOrder && !trackData && (
                                <div className="absolute inset-0 flex items-center justify-center text-slate-400">
                                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                                </div>
                            )}
                        </div>

                        <div className="p-4 space-y-4">
                            {/* Order header */}
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <span className="font-bold text-lg text-slate-900">{currentOrder.orderCode}</span>
                                    {currentOrder.priority === 1 && (
                                        <span className="px-2 py-0.5 bg-red-100 text-red-700 text-xs font-semibold rounded-badge">
                                            URGENT
                                        </span>
                                    )}
                                </div>
                                <StatusBadge status={currentOrder.status} />
                            </div>

                            {/* Details: Description & Fragile */}
                            {(currentOrder.description || currentOrder.requiresCare) && (
                                <div className="space-y-2">
                                    {currentOrder.description && (
                                        <div className="text-sm text-slate-600 bg-slate-50 p-2 rounded border border-slate-100">
                                            <span className="font-medium text-slate-700">Note:</span> {currentOrder.description}
                                        </div>
                                    )}
                                    {currentOrder.requiresCare && (
                                        <div className="flex">
                                            <span className="px-2 py-1 rounded text-xs font-medium bg-amber-100 text-amber-700 border border-amber-200 flex items-center gap-1">
                                                <Package className="h-3 w-3" />
                                                Fragile / Handle with Care
                                            </span>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Current phase location */}
                            {(() => {
                                const loc = getCurrentLocation(currentOrder);
                                return (
                                    <div className="bg-slate-50 rounded-lg p-4">
                                        <div className="text-xs font-semibold text-slate-500 uppercase mb-1">
                                            {loc.label}
                                        </div>
                                        <div className="flex items-center justify-between">
                                            <div>
                                                <div className="font-semibold text-slate-900 text-lg">{loc.location}</div>
                                                <div className="text-sm text-slate-500">{loc.code}</div>
                                            </div>
                                            <a
                                                href={`https://maps.google.com/?q=${encodeURIComponent(loc.location)}`}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="p-3 bg-blue-500 text-white rounded-full hover:bg-blue-600 transition-colors"
                                            >
                                                <Navigation className="h-5 w-5" />
                                            </a>
                                        </div>
                                    </div>
                                );
                            })()}

                            {/* Customer */}
                            <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                                <div className="flex items-center gap-2 text-sm text-slate-600">
                                    <Package className="h-4 w-4" />
                                    <span>For: {currentOrder.studentName}</span>
                                </div>
                                <button className="p-2 text-blue-500 hover:bg-blue-50 rounded-button">
                                    <Phone className="h-4 w-4" />
                                </button>
                            </div>

                            {/* Action button */}
                            {(() => {
                                const action = getNextAction(currentOrder);
                                if (!action) return null;

                                if (action.tapHold) {
                                    return (
                                        <TapHoldButton
                                            onComplete={action.action}
                                            disabled={isUpdating}
                                        >
                                            <CheckCircle className="h-5 w-5" />
                                            Hold to Complete
                                        </TapHoldButton>
                                    );
                                }

                                return (
                                    <Button
                                        onClick={action.action}
                                        disabled={isUpdating}
                                        className="w-full h-14 text-base font-semibold"
                                    >
                                        {action.label}
                                    </Button>
                                );
                            })()}
                        </div>
                    </div>
                ) : (
                    <EmptyState
                        title="No active orders"
                        description="You'll be notified when a new order is assigned"
                        icon={<Package className="h-8 w-8 text-slate-400" />}
                    />
                )}

                {/* Next Order (muted) */}
                {nextOrder && (
                    <div className="bg-white rounded-card border border-slate-200 p-4 opacity-70">
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-semibold text-slate-500 uppercase">Next Up</span>
                            <StatusBadge status={nextOrder.status} size="compact" />
                        </div>
                        <div className="font-medium text-slate-700">{nextOrder.orderCode}</div>
                        <div className="text-sm text-slate-500 mt-1">
                            {nextOrder.pickupLocation} → {nextOrder.deliveryLocation}
                        </div>
                    </div>
                )}

                {/* Recent Completed */}
                {completedToday > 0 && (
                    <Link
                        href="/driver/orders"
                        className="block bg-emerald-50 rounded-card border border-emerald-200 p-4"
                    >
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 bg-emerald-100 rounded-full flex items-center justify-center">
                                    <CheckCircle className="h-5 w-5 text-emerald-600" />
                                </div>
                                <div>
                                    <div className="font-semibold text-emerald-800">{completedToday} completed today</div>
                                    <div className="text-sm text-emerald-600">Tap to view history</div>
                                </div>
                            </div>
                            <ArrowRight className="h-5 w-5 text-emerald-400" />
                        </div>
                    </Link>
                )}
            </div>
        </div>
    );
}
