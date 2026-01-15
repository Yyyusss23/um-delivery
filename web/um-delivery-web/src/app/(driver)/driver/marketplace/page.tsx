'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/auth/AuthProvider';
import { api } from '@/lib/api';
import { Order } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Loader2, Package, MapPin, DollarSign, Clock } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { formatDistanceToNow } from 'date-fns';

export default function MarketplacePage() {
    const { user } = useAuth();
    const router = useRouter();
    const { toast } = useToast();
    const [orders, setOrders] = useState<Order[]>([]);
    const [loading, setLoading] = useState(true);
    const [acceptingId, setAcceptingId] = useState<string | null>(null);

    useEffect(() => {
        fetchOrders();
    }, []);

    const fetchOrders = async () => {
        try {
            const data = await api.getAvailableOrders();
            setOrders(data);
        } catch (error) {
            console.error('Failed to fetch marketplace orders:', error);
            toast({
                variant: 'destructive',
                title: 'Error',
                description: 'Failed to load available orders',
            });
        } finally {
            setLoading(false);
        }
    };

    const handleAccept = async (order: Order) => {
        if (!user?.driverId) {
            toast({
                variant: 'destructive',
                title: 'Profile Incomplete',
                description: 'You need an active driver profile to accept orders.',
            });
            return;
        }

        setAcceptingId(order.id);
        try {
            await api.acceptOrder(order.id, user.driverId);
            toast({
                title: 'Order Accepted!',
                description: `You have assigned ${order.orderCode} to yourself.`,
            });
            // Remove from list
            setOrders(prev => prev.filter(o => o.id !== order.id));

            // Optional: redirect to active dashboard or detail
            // router.push('/driver/dashboard');
        } catch (error: any) {
            toast({
                variant: 'destructive',
                title: 'Failed to Accept',
                description: error.message || 'Could not accept order',
            });
        } finally {
            setAcceptingId(null);
        }
    };

    if (loading) {
        return (
            <div className="flex h-[50vh] items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        );
    }

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Marketplace</h1>
                    <p className="text-muted-foreground">
                        Available orders near you. Accept jobs to start earning.
                    </p>
                </div>
                <Button variant="outline" onClick={fetchOrders}>
                    Refresh
                </Button>
            </div>

            {orders.length === 0 ? (
                <Card className="bg-muted/50">
                    <CardContent className="flex flex-col items-center justify-center py-12 text-center text-muted-foreground">
                        <Package className="mb-4 h-12 w-12 opacity-20" />
                        <p>No available orders right now.</p>
                        <p className="text-sm">Check back later or try refreshing.</p>
                    </CardContent>
                </Card>
            ) : (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {orders.map((order) => (
                        <Card key={order.id} className="group relative overflow-hidden transition-all hover:border-primary/50 hover:shadow-md">
                            <CardHeader className="pb-3">
                                <div className="flex items-start justify-between">
                                    <div className="space-y-1">
                                        <CardTitle className="flex items-center gap-2">
                                            {order.orderCode}
                                            {order.requiresCare && (
                                                <Badge variant="destructive" className="text-[10px] uppercase">
                                                    Fragile
                                                </Badge>
                                            )}
                                        </CardTitle>
                                        <CardDescription className="flex items-center gap-1 text-xs">
                                            <Clock className="h-3 w-3" />
                                            {order.createdAt ? formatDistanceToNow(new Date(order.createdAt), { addSuffix: true }) : 'Recently'}
                                        </CardDescription>
                                    </div>
                                    <div className="text-right">
                                        <div className="flex items-center justify-end text-lg font-bold text-green-600">
                                            <DollarSign className="h-4 w-4 stroke-[3]" />
                                            {order.offerPrice ? order.offerPrice.toFixed(2) : '0.00'}
                                        </div>
                                        <span className="text-xs text-muted-foreground">Offer Price</span>
                                    </div>
                                </div>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="space-y-2 text-sm">
                                    <div className="flex items-start gap-2">
                                        <div className="mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-primary/20">
                                            <div className="h-2 w-2 rounded-full bg-primary" />
                                        </div>
                                        <div className="grid gap-0.5">
                                            <span className="font-medium">Pickup</span>
                                            <span className="text-muted-foreground">{order.pickupLocationCode}</span>
                                        </div>
                                    </div>
                                    <div className="flex items-start gap-2">
                                        <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                                        <div className="grid gap-0.5">
                                            <span className="font-medium">Delivery</span>
                                            <span className="text-muted-foreground">{order.deliveryLocationCode}</span>
                                        </div>
                                    </div>
                                </div>

                                <Button
                                    className="w-full font-semibold"
                                    size="lg"
                                    onClick={() => handleAccept(order)}
                                    disabled={acceptingId === order.id}
                                >
                                    {acceptingId === order.id ? (
                                        <>
                                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                            Accepting...
                                        </>
                                    ) : (
                                        'Accept Order'
                                    )}
                                </Button>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            )}
        </div>
    );
}
