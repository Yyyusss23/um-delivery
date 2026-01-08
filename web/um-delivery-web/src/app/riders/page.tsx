'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { Rider } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Truck } from 'lucide-react';

export default function RidersPage() {
    const [riders, setRiders] = useState<Rider[]>([]);

    useEffect(() => {
        api.getRiders().then(setRiders);
    }, []);

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h1 className="text-3xl font-bold tracking-tight">Riders</h1>
                <span className="text-sm text-gray-500">{riders.length} registered riders</span>
            </div>

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {riders.map((rider) => (
                    <Card key={rider.id}>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">
                                {rider.riderCode}
                            </CardTitle>
                            <Truck className={
                                rider.status === 'available' ? "text-green-500" :
                                    rider.status === 'delivering' ? "text-blue-500" : "text-gray-400"
                            } />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{rider.name}</div>
                            <div className="mt-2 flex items-center justify-between text-sm">
                                <span className={
                                    rider.status === 'available' ? "text-green-600" :
                                        rider.status === 'delivering' ? "text-blue-600" : "text-gray-500"
                                }>
                                    {rider.status.toUpperCase()}
                                </span>
                                <span className="text-gray-500">
                                    {rider.currentLocation || "Unknown Location"}
                                </span>
                            </div>
                        </CardContent>
                    </Card>
                ))}
            </div>
        </div>
    );
}
