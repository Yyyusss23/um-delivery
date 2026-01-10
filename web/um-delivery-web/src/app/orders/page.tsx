'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { Order } from '@/lib/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Search } from 'lucide-react';

import { ConnectionError } from '@/components/ConnectionError';

export default function OrdersPage() {
    const [orders, setOrders] = useState<Order[]>([]);
    const [search, setSearch] = useState('');
    const [error, setError] = useState('');

    useEffect(() => {
        fetchOrders();
    }, [search]);

    const fetchOrders = async () => {
        setError('');
        const data = await api.getOrders(search);
        if (data) {
            setOrders(data);
        } else {
            setError('API unreachable');
        }
    };

    const handleCancel = async (id: string) => {
        if (confirm('Are you sure you want to cancel this order?')) {
            const res = await api.cancelOrder(id);
            if (res) {
                fetchOrders();
            } else {
                alert('Failed to cancel order: API unreachable');
            }
        }
    };

    const statusColor = (status: string) => {
        switch (status) {
            case 'pending': return 'secondary';
            case 'assigned': return 'default';
            case 'delivering': return 'default';
            case 'delivered': return 'secondary'; // green-ish handled via class
            case 'cancelled': return 'destructive';
            default: return 'outline';
        }
    };

    if (error) {
        return <ConnectionError message={error} onRetry={fetchOrders} />;
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h1 className="text-3xl font-bold tracking-tight">Orders</h1>
                <div className="flex items-center space-x-2">
                    <div className="relative">
                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-500" />
                        <input
                            className="h-9 w-[200px] rounded-md border border-input bg-background pl-9 pr-3 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
                            placeholder="Search orders..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>
                    <Button onClick={fetchOrders}>Refresh</Button>
                </div>
            </div>

            <div className="space-y-4">
                {orders.map((order) => (
                    <Card key={order.id}>
                        <CardContent className="flex items-center justify-between p-6">
                            <div className="grid gap-1">
                                <div className="font-semibold">
                                    {order.orderCode} - {order.studentName}
                                </div>
                                <div className="text-sm text-gray-500">
                                    {order.pickupLocation} → {order.deliveryLocation}
                                </div>
                                <div className="text-xs text-gray-400">
                                    {new Date(order.orderTime).toLocaleString()}
                                </div>
                            </div>

                            <div className="flex items-center space-x-4">
                                <Badge variant={statusColor(order.status)}>
                                    {order.status.toUpperCase()}
                                </Badge>

                                {order.assignedRider && (
                                    <div className="text-sm font-medium">
                                        Rider: {order.assignedRider}
                                    </div>
                                )}

                                {['pending', 'assigned'].includes(order.status) && (
                                    <Button
                                        variant="destructive"
                                        size="sm"
                                        onClick={() => handleCancel(order.id)}
                                    >
                                        Cancel
                                    </Button>
                                )}
                            </div>
                        </CardContent>
                    </Card>
                ))}
                {orders.length === 0 && (
                    <div className="text-center text-gray-500 py-10">
                        No orders found.
                    </div>
                )}
            </div>
        </div>
    );
}
