'use client';

import { useState, useEffect, useCallback } from 'react';
import { Order } from '@/lib/types';
import { apiClient } from '@/lib/api';
// REMOVED useAuth import to enforce separation
// import { useAuth } from '@/components/auth/AuthProvider'; 
import { Button } from '@/components/ui/button';
import { LoadingState, ErrorState } from '@/components/states/UIStates';
import { showToast } from '@/lib/hooks';
import { formatTime } from '@/lib/utils';
import { MapPin, Clock, Package, ArrowRight, Gavel, RefreshCw, Loader2, ListChecks } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { formatDistanceToNow } from 'date-fns';
import { EarningsSummary } from '@/components/driver/EarningsSummary';
import { ActiveOrderCard } from '@/components/driver/ActiveOrderCard';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import DriverGuard from '@/components/auth/DriverGuard';
import { useDriverAuth } from '@/lib/auth/DriverAuthContext';

export default function DriverDashboardPage() {
    const { driver, refreshDriver } = useDriverAuth();

    // Dashboard State
    const [myOrders, setMyOrders] = useState<Order[]>([]);
    const [availableOrders, setAvailableOrders] = useState<Order[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Marketplace Interaction State
    const [acceptingId, setAcceptingId] = useState<string | null>(null);
    const [biddingId, setBiddingId] = useState<string | null>(null);
    const [bidAmount, setBidAmount] = useState<string>('');
    const [isBidDialogOpen, setIsBidDialogOpen] = useState(false);
    const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
    const [isViewDialogOpen, setIsViewDialogOpen] = useState(false);

    // Computed
    const activeOrders = myOrders.filter(o => o.status !== 'delivered' && o.status !== 'cancelled' && o.status !== 'failed');
    const completedToday = myOrders.filter(o => {
        if (o.status !== 'delivered') return false;
        const date = o.deliveredTime || o.updatedAt;
        if (!date) return false;
        return new Date(date).toDateString() === new Date().toDateString();
    }).length;

    // Fetch all data
    const fetchAllData = useCallback(async () => {
        // PRE-FETCH GUARD: Don't fetch if no driver id
        const idToUse = driver?.driverId || driver?.id;
        if (!idToUse) return;

        setIsRefreshing(true);
        try {
            setError(null);
            // Parallel fetch
            const [myOrdersRes, availableOrdersRes] = await Promise.all([
                apiClient.getDriverOrders(idToUse),
                apiClient.getAvailableOrders()
            ]);

            setMyOrders(myOrdersRes.orders);
            setAvailableOrders(availableOrdersRes);
        } catch (err: any) {
            // IGNORE NO_DRIVER_TOKEN error (handled by guard/api)
            if (err.message === 'NO_DRIVER_TOKEN') return;

            setError('Failed to load dashboard data');
            console.error(err);
        } finally {
            setIsLoading(false);
            setIsRefreshing(false);
        }
    }, [driver]);

    useEffect(() => {
        if (driver) fetchAllData();
        // Poll every 15 seconds (Fallback)
        const interval = setInterval(() => {
            if (driver) fetchAllData();
        }, 15000);
        return () => clearInterval(interval);
    }, [fetchAllData, driver]);


    // Marketplace Actions
    const handleAccept = async (order: Order) => {
        const idToUse = driver?.driverId || driver?.id;
        if (!idToUse) {
            showToast('error', 'Profile Incomplete: You need an active driver profile.');
            return;
        }

        // Limit active orders to 3
        if (activeOrders.length >= 3) {
            showToast('error', 'Order Limit Reached: Finish some deliveries first!');
            return;
        }

        setAcceptingId(order.id);
        try {
            await apiClient.acceptOrder(order.id, idToUse);
            showToast('success', `Order Accepted! You have assigned ${order.orderCode} to yourself.`);
            // Optimistic update
            setAvailableOrders(prev => prev.filter(o => o.id !== order.id));
            fetchAllData(); // Full refresh to sync state
        } catch (error: any) {
            showToast('error', error.message || 'Could not accept order');
        } finally {
            setAcceptingId(null);
        }
    };

    const openBidDialog = (order: Order) => {
        const idToUse = driver?.driverId || driver?.id;
        if (!idToUse) {
            showToast('error', 'Profile Incomplete: You need an active driver profile.');
            return;
        }
        setSelectedOrder(order);
        setBidAmount(order.offerPrice ? order.offerPrice.toString() : '5.00');
        setIsBidDialogOpen(true);
    };

    const openViewDialog = (order: Order) => {
        setSelectedOrder(order);
        setIsViewDialogOpen(true);
    };

    const handlePlaceBid = async () => {
        const idToUse = driver?.driverId || driver?.id;
        if (!selectedOrder || !idToUse) return;

        setBiddingId(selectedOrder.id);
        const amount = parseFloat(bidAmount);

        if (isNaN(amount) || amount <= 0) {
            showToast('error', 'Please enter a valid bid amount.');
            setBiddingId(null);
            return;
        }

        try {
            await apiClient.placeBid(selectedOrder.id, idToUse, amount);
            showToast('success', `Bid Placed! You placed a bid of RM${amount.toFixed(2)} for ${selectedOrder.orderCode}.`);
            setIsBidDialogOpen(false);
        } catch (error: any) {
            showToast('error', error.message || 'Could not place bid');
        } finally {
            setBiddingId(null);
        }
    };

    if (isLoading) {
        return <LoadingState />;
    }

    if (error) {
        return <ErrorState message={error} onRetry={fetchAllData} />;
    }

    return (
        <DriverGuard>
            <div className="min-h-screen bg-slate-50 pb-20">
                {/* Header */}
                <div className="bg-white px-4 py-5 border-b border-slate-200 sticky top-0 z-20 shadow-sm">
                    <div className="flex items-center justify-between">
                        <div>
                            <h1 className="text-xl font-bold text-slate-900">Hey, {driver?.name?.split(' ')[0] || 'Driver'}!</h1>
                            <p className="text-sm text-slate-500 mt-0.5">{completedToday} deliveries today</p>
                        </div>
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={fetchAllData}
                            disabled={isRefreshing}
                            className={isRefreshing ? "animate-spin text-indigo-600" : "text-slate-500 hover:text-indigo-600"}
                        >
                            <RefreshCw className="h-5 w-5" />
                        </Button>
                    </div>
                </div>

                <div className="p-4 space-y-8">
                    {/* SECTION 1: ACTIVE JOBS */}
                    <div className="space-y-4">
                        {activeOrders.length > 0 ? (
                            <>
                                <div className="flex items-center justify-between">
                                    <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                                        <ListChecks className="w-5 h-5 text-emerald-600" />
                                        Active Orders ({activeOrders.length})
                                    </h2>
                                    {activeOrders.length >= 3 && (
                                        <span className="text-xs font-bold text-red-500 bg-red-50 px-2 py-1 rounded-full">
                                            MAX CAPACITY
                                        </span>
                                    )}
                                </div>

                                {/* Render Active Order Cards */}
                                <div className="space-y-4">
                                    {activeOrders.map(order => (
                                        <ActiveOrderCard key={order.id} order={order} onUpdate={fetchAllData} />
                                    ))}
                                </div>
                            </>
                        ) : (
                            <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-6 text-center">
                                <h3 className="font-semibold text-indigo-900 mb-1">You are online</h3>
                                <p className="text-sm text-indigo-700">Accept an order below to get started.</p>
                            </div>
                        )}
                    </div>

                    {/* SECTION 2: EARNINGS */}
                    <div className="space-y-4">
                        <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                            💰 My Earnings
                        </h2>
                        <EarningsSummary driverCode={driver?.driverId} />
                    </div>

                    {/* SECTION 3: MARKETPLACE / AVAILABLE ORDERS */}
                    <div className="space-y-4">
                        <div className="flex items-center justify-between">
                            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                                <Package className="w-5 h-5 text-indigo-600" />
                                Available Orders
                            </h2>
                            <span className="text-xs font-medium px-2 py-1 bg-slate-100 rounded-full text-slate-600">
                                {availableOrders.length} near you
                            </span>
                        </div>

                        {availableOrders.length === 0 ? (
                            <div className="text-center py-12 bg-slate-100 rounded-xl border border-dashed border-slate-300">
                                <p className="text-slate-500 text-sm">No new orders available right now.</p>
                                <Button variant="link" onClick={fetchAllData} className="mt-2 text-indigo-600">Check again</Button>
                            </div>
                        ) : (
                            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                                {availableOrders.map((order) => (
                                    <Card key={order.id} className="group relative overflow-hidden transition-all hover:border-indigo-300 hover:shadow-md border-slate-200">
                                        <div className="absolute top-0 left-0 w-1 h-full bg-indigo-500 opacity-0 group-hover:opacity-100 transition-opacity" />
                                        <CardHeader className="pb-3 pl-5">
                                            <div className="flex items-start justify-between">
                                                <div className="space-y-1">
                                                    <CardTitle className="flex items-center gap-2">
                                                        {order.orderCode}
                                                        {order.requiresCare && <Badge variant="destructive" className="text-[10px]">FRAGILE</Badge>}
                                                    </CardTitle>
                                                    <CardDescription className="flex items-center gap-1 text-xs">
                                                        <Clock className="h-3 w-3" />
                                                        {order.createdAt ? formatDistanceToNow(new Date(order.createdAt), { addSuffix: true }) : 'Recently'}
                                                    </CardDescription>
                                                </div>
                                                <div className="text-right">
                                                    <div className="flex items-center justify-end text-lg font-bold text-green-600">
                                                        <span className="text-sm font-medium mr-1">RM</span>
                                                        {order.offerPrice != null ? order.offerPrice.toFixed(2) : '—'}
                                                    </div>
                                                    <span className="text-xs text-muted-foreground">
                                                        {order.offerPrice != null ? 'Offer' : 'No offer set'}
                                                    </span>
                                                </div>
                                            </div>
                                        </CardHeader>
                                        <CardContent className="space-y-4 pl-5 pb-4 cursor-pointer" onClick={() => openViewDialog(order)}>
                                            <div className="space-y-2 text-sm bg-slate-50 p-3 rounded-lg border border-slate-100">
                                                <div className="flex items-center justify-between gap-2">
                                                    <div className="flex items-center gap-2 text-slate-700 overflow-hidden">
                                                        <div className="w-2 h-2 min-w-2 rounded-full bg-slate-400" />
                                                        <span className="truncate font-medium" title={order.pickupLocation}>{order.pickupLocation}</span>
                                                    </div>
                                                    <ArrowRight className="w-3 h-3 min-w-3 text-slate-300 shrink-0" />
                                                    <div className="flex items-center gap-2 text-slate-900 overflow-hidden justify-end">
                                                        <MapPin className="w-3 h-3 min-w-3 text-indigo-500" />
                                                        <span className="truncate font-bold" title={order.deliveryLocation}>{order.deliveryLocation}</span>
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="flex gap-2 pt-2">
                                                <Button
                                                    className="flex-1 font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm"
                                                    onClick={(e) => { e.stopPropagation(); handleAccept(order); }}
                                                    disabled={acceptingId === order.id || biddingId === order.id || activeOrders.length >= 3}
                                                >
                                                    {acceptingId === order.id ? (
                                                        <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Accepting...</>
                                                    ) : 'Accept'}
                                                </Button>
                                                <Button
                                                    variant="outline"
                                                    className="flex-1 border-slate-300 hover:bg-slate-50 text-slate-700"
                                                    onClick={(e) => { e.stopPropagation(); openBidDialog(order); }}
                                                    disabled={acceptingId === order.id || biddingId === order.id}
                                                >
                                                    <Gavel className="mr-2 h-4 w-4" />
                                                    Bid
                                                </Button>
                                            </div>
                                        </CardContent>
                                    </Card>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                {/* Bid Dialog */}
                <Dialog open={isBidDialogOpen} onOpenChange={setIsBidDialogOpen}>
                    <DialogContent className="sm:max-w-md bg-white">
                        <DialogHeader>
                            <DialogTitle>Place a Bid</DialogTitle>
                            <DialogDescription>
                                Propose a new price for <span className="font-mono font-bold text-slate-900">{selectedOrder?.orderCode}</span>
                            </DialogDescription>
                        </DialogHeader>
                        <div className="py-4 space-y-4">
                            <div className="bg-slate-50 p-4 rounded-lg flex justify-between items-center">
                                <span className="text-sm text-slate-500">Current Offer</span>
                                <span className="text-xl font-bold text-slate-900">RM{selectedOrder?.offerPrice?.toFixed(2)}</span>
                            </div>
                            <div className="space-y-2">
                                <Label>Your Bid Amount (RM)</Label>
                                <Input
                                    type="number"
                                    value={bidAmount}
                                    onChange={(e) => setBidAmount(e.target.value)}
                                    className="text-lg font-bold"
                                    autoFocus
                                />
                            </div>
                        </div>
                        <DialogFooter>
                            <Button variant="outline" onClick={() => setIsBidDialogOpen(false)}>Cancel</Button>
                            <Button onClick={handlePlaceBid} disabled={biddingId !== null}>
                                {biddingId ? 'Submitting...' : 'Submit Bid'}
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>

                {/* View Details Dialog */}
                <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
                    <DialogContent className="sm:max-w-md bg-white">
                        <DialogHeader>
                            <DialogTitle className="flex items-center justify-between">
                                <span>Order Details</span>
                                <span className="text-sm font-mono text-slate-500">{selectedOrder?.orderCode}</span>
                            </DialogTitle>
                            <DialogDescription>
                                Full details for this delivery request.
                            </DialogDescription>
                        </DialogHeader>

                        {selectedOrder && (
                            <div className="space-y-6 py-4">
                                {/* Price Badge */}
                                <div className="flex justify-center">
                                    <div className="bg-green-50 px-6 py-3 rounded-xl border border-green-100 flex flex-col items-center">
                                        <span className="text-sm text-green-600 font-medium uppercase tracking-wider">Offer Price</span>
                                        <div className="text-3xl font-bold text-green-700">
                                            <span className="text-lg mr-1">RM</span>
                                            {selectedOrder.offerPrice?.toFixed(2)}
                                        </div>
                                    </div>
                                </div>

                                {/* Locations */}
                                <div className="space-y-4 bg-slate-50 p-4 rounded-lg">
                                    <div className="flex gap-3">
                                        <div className="flex flex-col items-center pt-1">
                                            <div className="w-3 h-3 rounded-full bg-slate-400" />
                                            <div className="w-0.5 h-full bg-slate-200 my-1" />
                                        </div>
                                        <div className="pb-4">
                                            <div className="text-xs font-bold text-slate-500 uppercase">Pick Up</div>
                                            <div className="font-medium text-slate-900">{selectedOrder.pickupLocation}</div>
                                            <div className="text-xs text-slate-500">{selectedOrder.pickupLocationCode}</div>
                                        </div>
                                    </div>
                                    <div className="flex gap-3">
                                        <div className="flex flex-col items-center pt-1">
                                            <MapPin className="w-3 h-3 text-red-500" />
                                        </div>
                                        <div>
                                            <div className="text-xs font-bold text-slate-500 uppercase">Deliver To</div>
                                            <div className="font-medium text-slate-900">{selectedOrder.deliveryLocation}</div>
                                            <div className="text-xs text-slate-500">{selectedOrder.deliveryLocationCode}</div>
                                        </div>
                                    </div>
                                </div>

                                {/* Additional Info */}
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="p-3 bg-slate-50 rounded-lg">
                                        <div className="text-xs text-slate-500 mb-1">Items</div>
                                        <div className="font-medium text-sm">{selectedOrder.description || "No description"}</div>
                                    </div>
                                    <div className="p-3 bg-slate-50 rounded-lg">
                                        <div className="text-xs text-slate-500 mb-1">Time Posted</div>
                                        <div className="font-medium text-sm flex items-center gap-1">
                                            <Clock className="w-3 h-3" />
                                            {selectedOrder.createdAt ? formatTime(selectedOrder.createdAt) : '-'}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        <DialogFooter className="flex gap-2 sm:justify-start">
                            <Button
                                className="flex-1 bg-indigo-600 hover:bg-indigo-700"
                                onClick={() => {
                                    if (selectedOrder) handleAccept(selectedOrder);
                                    setIsViewDialogOpen(false);
                                }}
                                disabled={activeOrders.length >= 3}
                            >
                                Accept Order
                            </Button>
                            <Button
                                variant="outline"
                                className="flex-1"
                                onClick={() => {
                                    setIsViewDialogOpen(false);
                                    if (selectedOrder) openBidDialog(selectedOrder);
                                }}
                            >
                                Place Bid
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            </div>
        </DriverGuard>
    );
}
