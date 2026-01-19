'use client';

import { useState, useEffect, useCallback, use } from 'react';
import { OrderDetail, OrderStatus, OrderTrack } from '@/lib/types';
import { apiClient } from '@/lib/api';
import { StatusBadge } from '@/components/ui/Badges';
import { Button } from '@/components/ui/button';
import { LoadingState, ErrorState } from '@/components/states/UIStates';
import { RatingStars } from '@/components/ui/RatingStars';
import { showToast } from '@/lib/hooks';
import { formatTime } from '@/lib/utils';
import {
    MapPin, Navigation, Clock, Package, ArrowLeft, Phone, Shield,
    CheckCircle, User, CreditCard, ChevronRight
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { EnhancedMap } from '@/components/map/EnhancedMap';
import { cn } from '@/lib/utils';

export default function OrderDetailsPage({ params }: { params: Promise<{ id: string }> }) {
    const router = useRouter();
    const resolvedParams = use(params);
    const orderId = resolvedParams.id;

    const [order, setOrder] = useState<OrderDetail | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [isUpdating, setIsUpdating] = useState(false);
    const [trackData, setTrackData] = useState<OrderTrack | null>(null);

    // Rating state
    const [driverHasRated, setDriverHasRated] = useState(false);
    const [ratingValue, setRatingValue] = useState(0);
    const [ratingComment, setRatingComment] = useState('');
    const [isSubmittingRating, setIsSubmittingRating] = useState(false);

    const fetchOrder = useCallback(async () => {
        try {
            setError(null);
            const data = await apiClient.getOrder(orderId);
            setOrder(data);

            if ([OrderStatus.ASSIGNED, OrderStatus.PICKED_UP, OrderStatus.DELIVERING].includes(data.status)) {
                try {
                    const track = await apiClient.trackOrder(orderId);
                    setTrackData(track);
                } catch (e) {
                    console.warn("Tracking data unavailable", e);
                }
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to load order');
        } finally {
            setIsLoading(false);
        }
    }, [orderId]);

    useEffect(() => {
        fetchOrder();
        const interval = setInterval(() => {
            if (document.visibilityState === 'visible') {
                fetchOrder();
            }
        }, 10000);
        return () => clearInterval(interval);
    }, [fetchOrder]);

    // Check if driver has already rated this order
    useEffect(() => {
        if (order?.status === OrderStatus.DELIVERED) {
            apiClient.getOrderRatings(orderId).then(res => {
                setDriverHasRated(res.driverRated);
            }).catch(console.error);
        }
    }, [orderId, order?.status]);

    const handleStatusUpdate = async (newStatus: OrderStatus) => {
        setIsUpdating(true);
        try {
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
            }
            showToast('success', 'Order status updated');
            fetchOrder();
        } catch (err) {
            showToast('error', 'Failed to update status');
            console.error(err);
        } finally {
            setIsUpdating(false);
        }
    };

    // Handle rating submission
    const handleSubmitRating = async () => {
        if (ratingValue === 0) {
            showToast('error', 'Please select a rating');
            return;
        }
        setIsSubmittingRating(true);
        try {
            await apiClient.submitRating(orderId, 'driver', ratingValue, ratingComment);
            showToast('success', 'Rating submitted!');
            setDriverHasRated(true);
        } catch (err) {
            showToast('error', 'Failed to submit rating');
            console.error(err);
        } finally {
            setIsSubmittingRating(false);
        }
    };

    if (isLoading) return <LoadingState />;
    if (error || !order) return <ErrorState message={error || 'Order not found'} onRetry={fetchOrder} />;

    const canPickUp = order.status === OrderStatus.ASSIGNED;
    const canStartDelivery = order.status === OrderStatus.PICKED_UP;
    const canComplete = order.status === OrderStatus.DELIVERING;
    const isCompleted = [OrderStatus.DELIVERED, OrderStatus.CANCELLED, OrderStatus.FAILED].includes(order.status);
    const isActive = !isCompleted;

    return (
        <div className="min-h-screen bg-slate-50 flex flex-col">
            {/* 1. Header (Fixed) */}
            <div className="bg-white/80 backdrop-blur-md border-b border-slate-200 sticky top-0 z-20 px-4 py-3 flex items-center gap-3">
                <Button variant="ghost" size="icon" onClick={() => router.back()} className="-ml-2 hover:bg-slate-100/50">
                    <ArrowLeft className="h-5 w-5 text-slate-700" />
                </Button>
                <div className="flex-1 min-w-0">
                    <h1 className="text-base font-bold text-slate-900 truncate">Order {order.orderCode}</h1>
                    <p className="text-xs text-slate-500 truncate">{order.studentName}</p>
                </div>
                <StatusBadge status={order.status} size="compact" />
            </div>

            <div className="flex-1 pb-32"> {/* Padding for bottom bar */}

                {/* 2. Map Section (Conditional) */}
                {isActive && trackData && trackData.pickupCoords && trackData.deliveryCoords ? (
                    <div className="h-48 w-full bg-slate-200 relative mb-4">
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
                        />
                        <div className="absolute inset-x-0 bottom-0 h-4 bg-gradient-to-t from-slate-50 to-transparent pointer-events-none" />
                    </div>
                ) : isActive && trackData ? (
                    <div className="h-48 w-full bg-slate-100 relative mb-4 flex items-center justify-center">
                        <div className="text-center p-4">
                            <Navigation className="h-6 w-6 text-slate-400 mx-auto mb-1" />
                            <p className="text-xs text-slate-500 font-medium">Location pending</p>
                        </div>
                    </div>
                ) : null}

                <div className="px-4 space-y-4">

                    {/* 3. Summary Card */}
                    <div className="grid grid-cols-2 gap-3">
                        <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-sm flex items-center gap-3">
                            <div className="h-10 w-10 rounded-full bg-indigo-50 flex items-center justify-center shrink-0">
                                <CreditCard className="h-5 w-5 text-indigo-600" />
                            </div>
                            <div>
                                <div className="text-xs text-slate-500 font-medium">Earn</div>
                                <div className="text-lg font-bold text-slate-900">RM {order.offerPrice?.toFixed(2)}</div>
                            </div>
                        </div>
                        <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-sm flex items-center gap-3">
                            <div className="h-10 w-10 rounded-full bg-slate-50 flex items-center justify-center shrink-0">
                                <Clock className="h-5 w-5 text-slate-600" />
                            </div>
                            <div>
                                <div className="text-xs text-slate-500 font-medium">Posted</div>
                                <div className="text-sm font-bold text-slate-900">{order.createdAt ? formatTime(order.createdAt) : '-'}</div>
                            </div>
                        </div>
                    </div>

                    {/* 4. Journey Timeline Card */}
                    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                        <div className="p-4 relative">
                            {/* Timeline Line */}
                            <div className="absolute left-[29px] top-8 bottom-8 w-0.5 bg-slate-200" />

                            {/* Pickup Node */}
                            <div className="relative flex gap-4 mb-8">
                                <div className="relative z-10 flex flex-col items-center">
                                    <div className={cn(
                                        "w-8 h-8 rounded-full border-2 flex items-center justify-center bg-white shadow-sm",
                                        "border-indigo-500"
                                    )}>
                                        <div className="w-2.5 h-2.5 rounded-full bg-indigo-500" />
                                    </div>
                                </div>
                                <div className="flex-1 pt-1 min-w-0">
                                    <div className="flex justify-between items-start">
                                        <div>
                                            <div className="text-xs font-bold text-indigo-600 uppercase tracking-wide mb-0.5">Pick Up</div>
                                            <div className="font-semibold text-slate-900 text-base leading-snug">{order.pickupLocation}</div>
                                            <div className="text-sm text-slate-500 mt-0.5">{order.pickupLocationCode}</div>
                                        </div>
                                    </div>
                                    {isActive && (
                                        <a
                                            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(order.pickupLocation)}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex items-center gap-1.5 mt-3 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium rounded-lg transition-colors"
                                        >
                                            <Navigation className="h-3.5 w-3.5 text-indigo-500" />
                                            Get Directions
                                        </a>
                                    )}
                                </div>
                            </div>

                            {/* Dropoff Node */}
                            <div className="relative flex gap-4">
                                <div className="relative z-10 flex flex-col items-center">
                                    <div className={cn(
                                        "w-8 h-8 rounded-full border-2 flex items-center justify-center bg-white shadow-sm",
                                        "border-emerald-500"
                                    )}>
                                        <MapPin className="h-4 w-4 text-emerald-600" />
                                    </div>
                                </div>
                                <div className="flex-1 pt-1 min-w-0">
                                    <div className="flex justify-between items-start">
                                        <div>
                                            <div className="text-xs font-bold text-emerald-600 uppercase tracking-wide mb-0.5">Deliver To</div>
                                            <div className="font-semibold text-slate-900 text-base leading-snug">{order.deliveryLocation}</div>
                                            <div className="text-sm text-slate-500 mt-0.5">{order.deliveryLocationCode}</div>
                                        </div>
                                    </div>
                                    {isActive && (
                                        <a
                                            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(order.deliveryLocation)}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex items-center gap-1.5 mt-3 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium rounded-lg transition-colors"
                                        >
                                            <Navigation className="h-3.5 w-3.5 text-emerald-500" />
                                            Get Directions
                                        </a>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* 5. Requirements & Notes */}
                    {(order.requiresCare || order.description) && (
                        <div className="bg-amber-50/50 p-4 rounded-xl border border-amber-100/60 shadow-sm space-y-3">
                            {order.requiresCare && (
                                <div className="flex items-center gap-2 text-amber-800 font-bold text-sm bg-white/60 p-2 rounded-lg border border-amber-100/50 w-fit">
                                    <Shield className="h-4 w-4 text-amber-600" />
                                    Fragile - Handle with Care
                                </div>
                            )}
                            {order.description && (
                                <div className="text-sm text-slate-700">
                                    <span className="font-semibold text-slate-900 block mb-1">Note:</span>
                                    {order.description}
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* 5b. Driver Rating Section (when delivered) */}
                {order.status === OrderStatus.DELIVERED && !driverHasRated && (
                    <div className="px-4 pb-4">
                        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4">
                            <h3 className="text-base font-semibold text-slate-900 mb-2">Rate the Sender</h3>
                            <p className="text-sm text-slate-500 mb-4">How was your experience with this sender?</p>

                            <div className="flex justify-center mb-4">
                                <RatingStars
                                    value={ratingValue}
                                    onChange={setRatingValue}
                                    size="lg"
                                    showValue={false}
                                />
                            </div>

                            <textarea
                                value={ratingComment}
                                onChange={(e) => setRatingComment(e.target.value)}
                                placeholder="Add a comment (optional)"
                                className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-white text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 resize-none mb-4"
                                rows={2}
                            />

                            <Button
                                onClick={handleSubmitRating}
                                disabled={isSubmittingRating || ratingValue === 0}
                                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white"
                            >
                                {isSubmittingRating ? 'Submitting...' : 'Submit Rating'}
                            </Button>
                        </div>
                    </div>
                )}

                {/* Thank you message if already rated */}
                {order.status === OrderStatus.DELIVERED && driverHasRated && (
                    <div className="px-4 pb-4">
                        <div className="bg-indigo-50 rounded-xl border border-indigo-100 p-4 text-center">
                            <p className="text-indigo-700 font-medium">✓ Thanks for rating!</p>
                        </div>
                    </div>
                )}
            </div>

            {/* 6. Sticky Bottom Action Bar */}
            {isActive && (
                <div className="fixed bottom-16 left-0 right-0 p-4 bg-white border-t border-slate-200 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)] z-30 safe-area-bottom">
                    <div className="max-w-screen-md mx-auto flex gap-3">
                        {/* Secondary: Contact */}
                        {order.studentEmail && (
                            <Button variant="outline" size="lg" className="aspect-square p-0 shrink-0 border-slate-300" onClick={() => window.location.href = `mailto:${order.studentEmail}`}>
                                <User className="h-5 w-5 text-slate-600" />
                            </Button>
                        )}

                        {/* Primary Action */}
                        <div className="flex-1">
                            {canPickUp && (
                                <Button
                                    size="lg"
                                    className="w-full bg-indigo-600 hover:bg-indigo-700 font-bold text-base shadow-lg shadow-indigo-200"
                                    onClick={() => handleStatusUpdate(OrderStatus.PICKED_UP)}
                                    disabled={isUpdating}
                                >
                                    {isUpdating ? 'Updating...' : 'Slide to Confirm Pickup'}
                                    <ChevronRight className="ml-1 h-5 w-5 opacity-60" />
                                </Button>
                            )}

                            {canStartDelivery && (
                                <Button
                                    size="lg"
                                    className="w-full bg-indigo-600 hover:bg-indigo-700 font-bold text-base shadow-lg shadow-indigo-200"
                                    onClick={() => handleStatusUpdate(OrderStatus.DELIVERING)}
                                    disabled={isUpdating}
                                >
                                    <Navigation className="mr-2 h-5 w-5" />
                                    {isUpdating ? 'Updating...' : 'Start Delivery'}
                                </Button>
                            )}

                            {canComplete && (
                                <Button
                                    size="lg"
                                    className="w-full bg-emerald-600 hover:bg-emerald-700 font-bold text-base shadow-lg shadow-emerald-200"
                                    onClick={() => handleStatusUpdate(OrderStatus.DELIVERED)}
                                    disabled={isUpdating}
                                >
                                    <CheckCircle className="mr-2 h-5 w-5" />
                                    {isUpdating ? 'Updating...' : 'Complete Delivery'}
                                </Button>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
