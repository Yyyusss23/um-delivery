'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { Order, Rider, PathResult } from '@/lib/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowRight, MapPin } from 'lucide-react';

import { ConnectionError } from '@/components/ConnectionError';

export default function DispatchPage() {
    const [pendingOrders, setPendingOrders] = useState<Order[]>([]);
    const [riders, setRiders] = useState<Rider[]>([]);
    const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
    const [dispatchResult, setDispatchResult] = useState<PathResult | null>(null);
    const [error, setError] = useState('');

    useEffect(() => {
        refreshData();
    }, []);

    const refreshData = async () => {
        setError('');
        const [orders, availRiders] = await Promise.all([
            api.getOrders(undefined, 'pending'),
            api.getRiders('available')
        ]);

        if (orders && availRiders) {
            setPendingOrders(orders);
            setRiders(availRiders);
        } else {
            setError('API unreachable');
        }
        setDispatchResult(null);
        setSelectedOrder(null);
    };

    const handleAssign = async (riderId: string) => {
        if (!selectedOrder) return;

        const res = await api.assignOrder(selectedOrder.id, riderId);
        if (res) {
            setDispatchResult(res.route);
            // Wait a bit to show success before refreshing
            setTimeout(refreshData, 2000);
        } else {
            alert('Dispatch failed: API unreachable');
        }
    };

    if (error) {
        return <ConnectionError message={error} onRetry={refreshData} />;
    }

    return (
        <div className="grid gap-6 lg:grid-cols-2">
            <div className="space-y-6">
                <h2 className="text-2xl font-bold">Pending Orders</h2>
                <div className="space-y-4">
                    {pendingOrders.map(order => (
                        <Card
                            key={order.id}
                            className={`cursor-pointer transition-colors ${selectedOrder?.id === order.id ? 'border-primary bg-blue-50' : 'hover:bg-gray-50'}`}
                            onClick={() => {
                                setSelectedOrder(order);
                                setDispatchResult(null);
                            }}
                        >
                            <CardContent className="p-4">
                                <div className="flex justify-between items-start">
                                    <div>
                                        <div className="font-bold">{order.orderCode}</div>
                                        <div className="text-sm text-gray-500">{order.studentName}</div>
                                    </div>
                                    <Badge variant={order.priority === 1 ? "destructive" : "secondary"}>
                                        P{order.priority}
                                    </Badge>
                                </div>
                                <div className="mt-2 flex items-center text-sm">
                                    <span className="font-medium text-gray-700">{order.pickupLocation}</span>
                                    <ArrowRight className="mx-2 h-4 w-4 text-gray-400" />
                                    <span className="font-medium text-gray-700">{order.deliveryLocation}</span>
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                    {pendingOrders.length === 0 && (
                        <div className="text-center text-gray-500 py-10">No pending orders.</div>
                    )}
                </div>
            </div>

            <div className="space-y-6">
                <h2 className="text-2xl font-bold">Dispatch Console</h2>

                {selectedOrder ? (
                    <Card>
                        <CardHeader>
                            <CardTitle>Assigning Order: {selectedOrder.orderCode}</CardTitle>
                        </CardHeader>
                        <CardContent>
                            {dispatchResult ? (
                                <div className="bg-green-50 p-4 rounded-md border border-green-200">
                                    <h3 className="font-bold text-green-800 mb-2">Dispatch Successful!</h3>
                                    <p className="text-sm text-green-700">Total Distance: {dispatchResult.totalDistance}m</p>
                                    <div className="mt-2 flex flex-wrap gap-2">
                                        {dispatchResult.path.map((loc, i) => (
                                            <div key={i} className="flex items-center text-sm">
                                                <span>{loc}</span>
                                                {i < dispatchResult.path.length - 1 && <ArrowRight className="h-3 w-3 mx-1" />}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    <p className="text-sm text-gray-500">Select an available rider to dispatch:</p>
                                    <div className="grid gap-3">
                                        {riders.map(rider => (
                                            <Button
                                                key={rider.id}
                                                variant="outline"
                                                className="justify-between h-auto py-3"
                                                onClick={() => handleAssign(rider.id)}
                                            >
                                                <div className="text-left">
                                                    <div className="font-semibold">{rider.name}</div>
                                                    <div className="text-xs text-gray-500 flex items-center mt-1">
                                                        <MapPin className="h-3 w-3 mr-1" />
                                                        {rider.currentLocation || "Unknown"}
                                                    </div>
                                                </div>
                                                <Badge variant="outline" className="ml-2">Select</Badge>
                                            </Button>
                                        ))}
                                        {riders.length === 0 && (
                                            <div className="text-center text-red-500 py-4">
                                                No riders available.
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                ) : (
                    <div className="flex h-[300px] items-center justify-center rounded-lg border border-dashed bg-gray-50 text-gray-400">
                        Select an order to dispatch
                    </div>
                )}
            </div>
        </div>
    );
}
