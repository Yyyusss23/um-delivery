import { useState, useEffect, useRef } from 'react';
import { Order, OrderStatus, OrderTrack } from '@/lib/types';
import { apiClient } from '@/lib/api';
import { showToast } from '@/lib/hooks';
import { cn } from '@/lib/utils';
import { MapPin, Navigation, CheckCircle, Phone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EnhancedMap } from '@/components/map/EnhancedMap';
import { StatusBadge } from '@/components/ui/Badges';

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

export function TapHoldButton({ onComplete, holdDuration = 1000, disabled, children, className }: TapHoldButtonProps) {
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
// Active Order Card Component
// ==========================================

interface ActiveOrderCardProps {
    order: Order;
    onUpdate: () => void;
}

export function ActiveOrderCard({ order, onUpdate }: ActiveOrderCardProps) {
    const [isUpdating, setIsUpdating] = useState(false);
    const [trackData, setTrackData] = useState<OrderTrack | null>(null);

    // Fetch tracking data specifically for this order
    useEffect(() => {
        let isMounted = true;

        const fetchTrackData = async () => {
            try {
                const data = await apiClient.trackOrder(order.id, true);
                if (isMounted) setTrackData(data);
            } catch (err) {
                console.error("Failed to track order", order.id, err);
            }
        };

        fetchTrackData();
        // Poll every 10s for this specific order
        const interval = setInterval(fetchTrackData, 10000);

        return () => {
            isMounted = false;
            clearInterval(interval);
        };
    }, [order.id]);

    const updateStatus = async (newStatus: OrderStatus) => {
        setIsUpdating(true);
        try {
            switch (newStatus) {
                case OrderStatus.PICKED_UP:
                    await apiClient.markPickedUp(order.id);
                    break;
                case OrderStatus.DELIVERING:
                    await apiClient.markDelivering(order.id);
                    break;
                case OrderStatus.DELIVERED:
                    await apiClient.markDelivered(order.id);
                    break;
            }
            showToast('success', 'Status updated');
            onUpdate(); // Trigger parent refresh
        } catch (err) {
            showToast('error', 'Failed to update status');
            console.error(err);
        } finally {
            setIsUpdating(false);
        }
    };

    const getNextAction = () => {
        switch (order.status) {
            case OrderStatus.ASSIGNED:
                return { label: 'Pick Up', action: () => updateStatus(OrderStatus.PICKED_UP) };
            case OrderStatus.PICKED_UP:
                return { label: 'Start Delivery', action: () => updateStatus(OrderStatus.DELIVERING) };
            case OrderStatus.DELIVERING:
                return { label: 'Complete Delivery', action: () => updateStatus(OrderStatus.DELIVERED), tapHold: true };
            default:
                return null;
        }
    };

    const getCurrentLocation = () => {
        if (order.status === OrderStatus.ASSIGNED || order.status === OrderStatus.PICKED_UP) {
            return { label: 'GO TO PICKUP', location: order.pickupLocation, code: order.pickupLocationCode };
        }
        return { label: 'DELIVER TO', location: order.deliveryLocation, code: order.deliveryLocationCode };
    };

    return (
        <div className="bg-white rounded-card border-2 border-primary shadow-lg overflow-hidden mb-6 last:mb-0">
            <div className="bg-primary/5 px-4 py-2 border-b border-primary/20 flex justify-between items-center">
                <span className="text-xs font-semibold text-primary uppercase tracking-wide">
                    Active Order
                </span>
                <span className="text-xs font-bold text-primary">IN PROGRESS</span>
            </div>

            {/* Map View */}
            <div className="h-48 w-full bg-slate-100 relative border-b border-slate-100">
                {trackData && trackData.pickupCoords && trackData.deliveryCoords ? (
                    <EnhancedMap
                        height="100%"
                        className="w-full h-full"
                        orders={[{
                            id: order.id,
                            code: order.orderCode,
                            pickupLat: trackData.pickupCoords.lat,
                            pickupLng: trackData.pickupCoords.lng,
                            deliveryLat: trackData.deliveryCoords.lat,
                            deliveryLng: trackData.deliveryCoords.lng,
                            status: order.status
                        }]}
                        drivers={trackData.driverLocation ? [{
                            id: 'me',
                            name: 'Me',
                            lat: trackData.driverLocation.lat,
                            lng: trackData.driverLocation.lng,
                            status: 'delivering'
                        }] : []}
                        routePath={trackData.routePath ?? undefined}
                        showClustering={false}
                    />
                ) : trackData ? (
                    <div className="absolute inset-0 flex items-center justify-center bg-slate-50">
                        <div className="text-center p-4">
                            <Navigation className="h-6 w-6 text-slate-400 mx-auto mb-1" />
                            <p className="text-xs text-slate-500 font-medium">Location pending</p>
                        </div>
                    </div>
                ) : (
                    <div className="absolute inset-0 flex items-center justify-center text-slate-400">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                    </div>
                )}
            </div>

            <div className="p-4 space-y-4">
                <div className="flex items-center justify-between">
                    <div>
                        <div className="font-bold text-lg text-slate-900 flex items-center gap-2">
                            {order.orderCode}
                            <span className="text-sm font-normal text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
                                {order.offerPrice ? `RM${order.offerPrice.toFixed(2)}` : 'Standard'}
                            </span>
                        </div>
                    </div>
                    <StatusBadge status={order.status} />
                </div>

                {(() => {
                    const loc = getCurrentLocation();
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
                                <a href={`https://maps.google.com/?q=${encodeURIComponent(loc.location || '')}`} target="_blank" rel="noopener noreferrer" className="p-3 bg-blue-500 text-white rounded-full hover:bg-blue-600 transition-colors">
                                    <Navigation className="h-5 w-5" />
                                </a>
                            </div>
                        </div>
                    );
                })()}

                {(() => {
                    const action = getNextAction();
                    if (!action) return null;
                    if (action.tapHold) {
                        return (
                            <TapHoldButton onComplete={action.action} disabled={isUpdating}>
                                <CheckCircle className="h-5 w-5" /> Hold to Complete
                            </TapHoldButton>
                        );
                    }
                    return (
                        <Button
                            onClick={action.action}
                            disabled={isUpdating}
                            className="w-full h-14 text-base font-semibold shadow-md active:scale-[0.98] transition-transform"
                        >
                            {action.label}
                        </Button>
                    );
                })()}
            </div>
        </div>
    );
}
