'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { Stats } from '@/lib/types';
import { StatCard } from '@/components/cards/StatCard';
import { ShoppingCart, Truck, MapPin, AlertCircle, CheckCircle } from 'lucide-react';

export default function DashboardPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.getStats()
      .then(setStats)
      .catch(e => setError('Failed to load stats. Make sure API is running.'));
  }, []);

  if (error) {
    return (
      <div className="p-8 text-center text-red-500">
        <AlertCircle className="mx-auto mb-2 h-12 w-12" />
        <h2 className="text-xl font-bold">Connection Error</h2>
        <p>{error}</p>
        <p className="text-sm text-gray-500 mt-2">Is the Spring Boot API running on port 8080?</p>
      </div>
    );
  }

  if (!stats) return <div className="p-8 text-center">Loading dashboard...</div>;

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold tracking-tight">Dashboard Overview</h1>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Orders"
          value={stats.orders.total}
          icon={ShoppingCart}
          description={`${stats.orders.pending} pending, ${stats.orders.delivering} active`}
        />
        <StatCard
          title="Urgent Pending"
          value={stats.urgentPending}
          icon={AlertCircle}
          description="High priority orders waiting"
          className="border-red-200 bg-red-50"
        />
        <StatCard
          title="Available Riders"
          value={stats.riders.available}
          icon={Truck}
          description={`${stats.riders.total} total riders`}
        />
        <StatCard
          title="Locations"
          value={stats.locations}
          icon={MapPin}
          description="Active campus locations"
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-lg border bg-white p-6 shadow-sm">
          <h3 className="mb-4 text-lg font-semibold">Order Status Distribution</h3>
          <div className="space-y-4">
            {Object.entries(stats.orders).map(([key, value]) => (
              key !== 'total' && (
                <div key={key} className="flex items-center justify-between">
                  <span className="capitalize text-gray-600">{key}</span>
                  <span className="font-mono font-bold">{value}</span>
                </div>
              )
            ))}
          </div>
        </div>

        <div className="rounded-lg border bg-white p-6 shadow-sm">
          <h3 className="mb-4 text-lg font-semibold">Rider Status</h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-green-600">Available</span>
              <span className="font-mono font-bold">{stats.riders.available}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-blue-600">Delivering</span>
              <span className="font-mono font-bold">{stats.riders.delivering}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-400">Offline</span>
              <span className="font-mono font-bold">{stats.riders.offline}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
