'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
import { OrderTrack, OrderStatus } from '@/lib/types';
import { apiClient } from '@/lib/api';
import { StatusBadge } from '@/components/ui/Badges';
import { Button } from '@/components/ui/button';
import { LoadingState, ErrorState, ConfirmDialog } from '@/components/states/UIStates';
import { RatingStars } from '@/components/ui/RatingStars';
import { showToast } from '@/lib/hooks';
import { cn, formatTime, formatRelativeTime, getInitials } from '@/lib/utils';
import { MapPin, Clock, User, Phone, MessageSquare, RefreshCw, ArrowLeft, Check } from 'lucide-react';
import Link from 'next/link';
import { EnhancedMap } from '@/components/map/EnhancedMap';

// ==========================================
// Progress Stepper Component
// ==========================================

const TRACKING_STEPS = [
    { status: OrderStatus.PENDING, label: 'Order Placed' },
    { status: OrderStatus.ASSIGNED, label: 'Driver Assigned' },
    { status: OrderStatus.PICKED_UP, label: 'Picked Up' },
    { status: OrderStatus.DELIVERING, label: 'On the Way' },
    { status: OrderStatus.DELIVERED, label: 'Delivered' },
];

interface ProgressStepperProps {
    currentStatus: OrderStatus;
    className?: string;
}

function ProgressStepper({ currentStatus, className }: ProgressStepperProps) {
    const currentIndex = TRACKING_STEPS.findIndex(s => s.status === currentStatus);
    const isCancelled = currentStatus === OrderStatus.CANCELLED;
    const isFailed = currentStatus === OrderStatus.FAILED;

    if (isCancelled || isFailed) {
        return (
            <div className={cn('text-center p-6', className)}>
                <div className={cn(
                    'w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4',
                    isCancelled ? 'bg-slate-100' : 'bg-red-100'
                )}>
                    <span className="text-2xl">{isCancelled ? '✕' : '!'}</span>
                </div>
                <h3 className={cn(
                    'text-lg font-semibold',
                    isCancelled ? 'text-slate-600' : 'text-red-600'
                )}>
                    {isCancelled ? 'Order Cancelled' : 'Delivery Failed'}
                </h3>
            </div>
        );
    }

    return (
        <div className={cn('flex items-center justify-between', className)}>
            {TRACKING_STEPS.map((step, index) => {
                const isComplete = index < currentIndex;
                const isCurrent = index === currentIndex;
                const isFuture = index > currentIndex;

                return (
                    <div key={step.status} className="flex-1 flex flex-col items-center relative">
                        {/* Connecting line */}
                        {index > 0 && (
                            <div className={cn(
                                'absolute top-4 right-1/2 w-full h-0.5 -z-10',
                                isComplete || isCurrent ? 'bg-emerald-500' : 'bg-slate-200'
                            )} />
                        )}

                        {/* Step circle */}
                        <div className={cn(
                            'w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold z-10',
                            isComplete && 'bg-emerald-500 text-white',
                            isCurrent && 'bg-emerald-500 text-white ring-4 ring-emerald-100',
                            isFuture && 'bg-slate-200 text-slate-400'
                        )}>
                            {isComplete ? (
                                <Check className="h-4 w-4" />
                            ) : (
                                index + 1
                            )}
                        </div>

                        {/* Label */}
                        <span className={cn(
                            'text-xs mt-2 text-center',
                            isCurrent ? 'text-emerald-700 font-medium' : 'text-slate-500'
                        )}>
                            {step.label}
                        </span>
                    </div>
                );
            })}
        </div>
    );
}

// ==========================================
// Sender Tracking Page
// ==========================================

export default function SenderTrackingPage() {
    const params = useParams();
    const orderId = params.id as string;

    const [track, setTrack] = useState<OrderTrack | null>(null);
    const [orderDetails, setOrderDetails] = useState<{
        orderCode: string;
        pickupLocation: string;
        deliveryLocation: string;
        driverName?: string;
        driverPhone?: string;
    } | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [lastUpdate, setLastUpdate] = useState<Date>(new Date());
    const [showCancelDialog, setShowCancelDialog] = useState(false);
    const [isCancelling, setIsCancelling] = useState(false);

    // Rating state
    const [senderHasRated, setSenderHasRated] = useState(false);
    const [ratingValue, setRatingValue] = useState(0);
    const [ratingComment, setRatingComment] = useState('');
    const [isSubmittingRating, setIsSubmittingRating] = useState(false);

    const fetchTracking = useCallback(async () => {
        try {
            setError(null);
            const [trackRes, orderRes] = await Promise.all([
                apiClient.trackOrder(orderId),
                apiClient.getOrder(orderId),
            ]);
            setTrack(trackRes);
            setOrderDetails({
                orderCode: orderRes.orderCode,
                pickupLocation: orderRes.pickupLocation,
                deliveryLocation: orderRes.deliveryLocation,
                driverName: orderRes.assignedDriver,
            });
            setLastUpdate(new Date());
        } catch (err) {
            setError('Failed to load tracking');
            console.error(err);
        } finally {
            setIsLoading(false);
        }
    }, [orderId]);

    useEffect(() => {
        fetchTracking();
        // Poll every 3 seconds per spec
        const interval = setInterval(fetchTracking, 3000);
        return () => clearInterval(interval);
    }, [fetchTracking]);

    // Check if sender has already rated this order
    useEffect(() => {
        if (track?.status === OrderStatus.DELIVERED) {
            apiClient.getOrderRatings(orderId).then(res => {
                setSenderHasRated(res.senderRated);
            }).catch(console.error);
        }
    }, [orderId, track?.status]);

    // Handle cancel
    const handleCancel = async () => {
        setIsCancelling(true);
        try {
            await apiClient.cancelOrder(orderId);
            showToast('success', 'Order cancelled');
            setShowCancelDialog(false);
            fetchTracking();
        } catch (err) {
            showToast('error', 'Failed to cancel order');
            console.error(err);
        } finally {
            setIsCancelling(false);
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
            await apiClient.submitRating(orderId, 'sender', ratingValue, ratingComment);
            showToast('success', 'Thank you for your rating!');
            setSenderHasRated(true);
        } catch (err) {
            showToast('error', 'Failed to submit rating');
            console.error(err);
        } finally {
            setIsSubmittingRating(false);
        }
    };

    // Calculate ETA display
    const getETADisplay = () => {
        if (!track?.estimatedArrival) return null;
        const eta = new Date(track.estimatedArrival);
        const now = new Date();
        const diffMins = Math.ceil((eta.getTime() - now.getTime()) / 60000);

        if (diffMins <= 0) return { time: 'Arriving now', mins: 0 };
        return {
            time: formatTime(track.estimatedArrival),
            mins: diffMins
        };
    };

    if (isLoading) {
        return <LoadingState />;
    }

    if (error || !track) {
        return <ErrorState message={error || 'Order not found'} onRetry={fetchTracking} />;
    }

    const eta = getETADisplay();
    const canCancel = track.status === OrderStatus.PENDING || track.status === OrderStatus.ASSIGNED;
    const isDelivered = track.status === OrderStatus.DELIVERED;

    return (
        <div className="min-h-screen bg-slate-50 pb-20">
            {/* Header */}
            <div className="bg-white px-4 py-4 border-b border-slate-200 flex items-center gap-3">
                <Link href="/sender/orders" className="p-2 hover:bg-slate-100 rounded-button">
                    <ArrowLeft className="h-5 w-5 text-slate-600" />
                </Link>
                <div className="flex-1">
                    <h1 className="text-lg font-bold text-slate-900">Track Order</h1>
                    <p className="text-sm text-slate-500">{orderDetails?.orderCode}</p>
                </div>
            </div>

            {/* ETA Banner */}
            {eta && track.status === OrderStatus.DELIVERING && (
                <div className="bg-emerald-500 text-white px-4 py-6 text-center">
                    {track.etaMessage ? (
                        <div className="text-xl font-bold">
                            {track.etaMessage}
                        </div>
                    ) : (
                        <>
                            <div className="text-3xl font-bold mb-1">
                                Arriving at {eta.time}
                            </div>
                            <div className="text-emerald-100">
                                {eta.mins > 0 ? `in ${eta.mins} minute${eta.mins > 1 ? 's' : ''}` : 'arriving now'}
                            </div>
                        </>
                    )}
                </div>
            )}

            {/* Delivered Banner */}
            {isDelivered && (
                <div className="bg-emerald-50 border-b border-emerald-100 px-4 py-6 text-center">
                    <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-3">
                        <Check className="h-8 w-8 text-emerald-600" />
                    </div>
                    <h2 className="text-xl font-bold text-emerald-800">Delivered!</h2>
                    <p className="text-emerald-600 text-sm mt-1">Your order has been delivered</p>
                </div>
            )}

            {/* Rating Section - Shows when delivered and not yet rated */}
            {isDelivered && !senderHasRated && (
                <div className="bg-white border-b border-slate-200 px-4 py-6">
                    <div className="max-w-md mx-auto text-center">
                        <h3 className="text-lg font-semibold text-slate-900 mb-2">Rate Your Driver</h3>
                        <p className="text-sm text-slate-500 mb-4">How was your delivery experience?</p>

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
            {isDelivered && senderHasRated && (
                <div className="bg-indigo-50 border-b border-indigo-100 px-4 py-4 text-center">
                    <p className="text-indigo-700 font-medium">✓ Thank you for rating your driver!</p>
                </div>
            )}

            {/* Map Area */}
            <div className="h-[40vh] w-full bg-slate-100 relative">
                {track && track.pickupCoords && track.deliveryCoords ? (
                    <EnhancedMap
                        height="100%"
                        className="w-full h-full"
                        orders={[{
                            id: track.orderId,
                            code: orderDetails?.orderCode || '',
                            pickupLat: track.pickupCoords.lat,
                            pickupLng: track.pickupCoords.lng,
                            deliveryLat: track.deliveryCoords.lat,
                            deliveryLng: track.deliveryCoords.lng,
                            status: track.status
                        }]}
                        drivers={track.driverLocation ? [{
                            id: 'assigned-driver',
                            name: orderDetails?.driverName || 'Driver',
                            lat: track.driverLocation.lat,
                            lng: track.driverLocation.lng,
                            status: 'delivering'
                        }] : []}
                        followDriver={track.status === OrderStatus.DELIVERING && track.driverLocation ? 'assigned-driver' : null}
                        routePath={track.routePath ?? undefined}
                        showClustering={false}
                    />
                ) : (
                    <div className="absolute inset-0 flex items-center justify-center bg-slate-50">
                        <div className="text-center p-4">
                            <MapPin className="h-8 w-8 text-slate-400 mx-auto mb-2" />
                            <p className="text-sm text-slate-500 font-medium">Location pending</p>
                            <p className="text-xs text-slate-400 mt-1">Coordinates not yet available</p>
                        </div>
                    </div>
                )}
            </div>

            <div className="p-4 space-y-4 -mt-4 relative z-10 glass-card rounded-t-2xl border-t border-slate-200">
                {/* Progress Stepper */}
                <div className="bg-white rounded-card border border-slate-200 p-4 shadow-sm">
                    <ProgressStepper currentStatus={track.status} />
                </div>

                {/* Route */}
                <div className="bg-white rounded-card border border-slate-200 p-4 shadow-sm">
                    <div className="space-y-3">
                        <div className="flex items-start gap-3">
                            <div className="w-8 h-8 bg-emerald-100 rounded-full flex items-center justify-center flex-shrink-0">
                                <MapPin className="h-4 w-4 text-emerald-600" />
                            </div>
                            <div>
                                <div className="text-xs text-slate-500 uppercase">From</div>
                                <div className="font-medium text-slate-900">{orderDetails?.pickupLocation}</div>
                            </div>
                        </div>

                        <div className="ml-4 h-4 border-l-2 border-dashed border-slate-200" />

                        <div className="flex items-start gap-3">
                            <div className="w-8 h-8 bg-red-100 rounded-full flex items-center justify-center flex-shrink-0">
                                <MapPin className="h-4 w-4 text-red-600" />
                            </div>
                            <div>
                                <div className="text-xs text-slate-500 uppercase">To</div>
                                <div className="font-medium text-slate-900">{orderDetails?.deliveryLocation}</div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Tracking Code Details */}
                <div className="bg-white rounded-card border border-slate-200 p-4 shadow-sm space-y-3">
                    {/* Description */}
                    {track.description && (
                        <div className="p-3 bg-slate-50 rounded text-sm text-slate-700">
                            <span className="font-semibold block mb-1">Description:</span>
                            {track.description}
                        </div>
                    )}

                    {/* Badges */}
                    <div className="flex flex-wrap gap-2">
                        {track.priority === 1 && (
                            <span className="px-3 py-1.5 rounded text-xs font-semibold bg-red-100 text-red-700 border border-red-200 uppercase tracking-wide">
                                Urgent Priority
                            </span>
                        )}
                        {track.requiresCare && (
                            <span className="px-3 py-1.5 rounded text-xs font-semibold bg-amber-100 text-amber-700 border border-amber-200 uppercase tracking-wide flex items-center gap-1">
                                <span className="text-sm">📦</span> Handle with Care
                            </span>
                        )}
                        <span className="px-3 py-1.5 rounded text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-100 uppercase tracking-wide">
                            {track.status.replace('_', ' ')}
                        </span>
                    </div>
                </div>

                {/* Driver Info */}
                {orderDetails?.driverName && (
                    <div className="bg-white rounded-card border border-slate-200 p-4 shadow-sm">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                                    <span className="text-lg font-semibold text-blue-600">
                                        {getInitials(orderDetails.driverName)}
                                    </span>
                                </div>
                                <div>
                                    <div className="font-medium text-slate-900">{orderDetails.driverName}</div>
                                    <div className="text-sm text-slate-500">Your driver</div>
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                <a href={`tel:${orderDetails.driverPhone || ''}`} className="p-3 bg-slate-100 rounded-full hover:bg-slate-200 transition">
                                    <Phone className="h-5 w-5 text-slate-600" />
                                </a>
                                <a href={`sms:${orderDetails.driverPhone || ''}`} className="p-3 bg-slate-100 rounded-full hover:bg-slate-200 transition">
                                    <MessageSquare className="h-5 w-5 text-slate-600" />
                                </a>
                            </div>
                        </div>
                    </div>
                )}

                {/* Last Update */}
                <div className="flex items-center justify-center gap-2 text-sm text-slate-500">
                    <Clock className="h-3.5 w-3.5" />
                    <span>Updated {formatRelativeTime(lastUpdate.toISOString())}</span>
                </div>

                {/* Cancel Button */}
                {canCancel && (
                    <Button
                        variant="outline"
                        onClick={() => setShowCancelDialog(true)}
                        className="w-full text-red-600 border-red-200 hover:bg-red-50"
                    >
                        Cancel Order
                    </Button>
                )}
            </div>

            {/* Cancel Dialog */}
            <ConfirmDialog
                isOpen={showCancelDialog}
                title="Cancel Order"
                message="Are you sure you want to cancel this order? This action cannot be undone."
                confirmText={isCancelling ? 'Cancelling...' : 'Cancel Order'}
                cancelText="Keep Order"
                variant="danger"
                onConfirm={handleCancel}
                onCancel={() => setShowCancelDialog(false)}
            />
        </div>
    );
}
