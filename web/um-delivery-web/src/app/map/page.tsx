'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { Location } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function MapPage() {
    const [locations, setLocations] = useState<Location[]>([]);
    const [graph, setGraph] = useState<any>(null);

    useEffect(() => {
        api.getLocations().then(setLocations);
        api.getGraph().then(setGraph);
    }, []);

    if (!graph) return <div className="p-8">Loading graph...</div>;

    return (
        <div className="space-y-6">
            <h1 className="text-3xl font-bold">Campus Map Visualization</h1>
            <Card>
                <CardHeader>
                    <CardTitle>Connectivity Graph</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="prose max-w-none">
                        <pre className="bg-gray-100 p-4 rounded-md overflow-auto text-xs">
                            {JSON.stringify(graph, null, 2)}
                        </pre>
                    </div>
                    <p className="mt-4 text-sm text-gray-500">
                        * Integration with a visual library (e.g., React Flow or Leaflet) can be added here.
                        Currently displaying raw adjacency list from Core.
                    </p>
                </CardContent>
            </Card>
        </div>
    );
}
