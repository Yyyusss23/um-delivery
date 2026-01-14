'use client';

import { useState } from 'react';
import { StatusBadge, PriorityBadge, InfoChip, OverflowChip, ChipType } from '@/components/ui/Badges';
import { OrderCard } from '@/components/orders/OrderCard';
import { RiderCard } from '@/components/riders/RiderCard';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { DensityToggle, FreshnessIndicator, SyncIndicator } from '@/components/ui/Controls';
import { Skeleton, EmptyState, ErrorState, ConfirmDialog } from '@/components/states/UIStates';
import { toast } from '@/lib/hooks';
import { OrderStatus, Order, Rider } from '@/lib/types';
import { Package, Users } from 'lucide-react';

// Mock data for demonstration
const MOCK_ORDER: Order = {
    id: '1',
    orderCode: 'ORD-XK7Q',
    studentName: 'Alice Tan',
    studentEmail: 'alice@um.edu.my',
    pickupLocation: 'Cafeteria',
    pickupLocationCode: 'CAF',
    deliveryLocation: 'Hostel A',
    deliveryLocationCode: 'HA',
    status: OrderStatus.PENDING,
    priority: 1,
    orderTime: new Date(Date.now() - 15 * 60 * 1000).toISOString(), // 15 min ago
};

const MOCK_RIDER: Rider = {
    id: '1',
    riderCode: 'RD-001',
    name: 'Ali Rahman',
    phone: '+60123456789',
    status: 'available',
    currentLocation: 'Library',
    currentLocationCode: 'LIB',
    todayDeliveries: 5,
    rating: 4.8,
};

export default function ComponentShowcasePage() {
    const [density, setDensity] = useState<'comfortable' | 'compact' | 'ultra-compact'>('comfortable');
    const [confirmOpen, setConfirmOpen] = useState(false);

    return (
        <div className="p-6 space-y-12 max-w-6xl mx-auto">
            <div>
                <h1 className="text-3xl font-bold text-slate-900">Component Showcase</h1>
                <p className="text-slate-500 mt-1">All UI components with their variants and states</p>
            </div>

            {/* Status Badges */}
            <section className="space-y-4">
                <h2 className="text-xl font-semibold text-slate-800 border-b pb-2">Status Badges</h2>
                <div className="grid md:grid-cols-2 gap-6">
                    <Card>
                        <CardHeader><CardTitle>Standard Size</CardTitle></CardHeader>
                        <CardContent className="flex flex-wrap gap-2">
                            {Object.values(OrderStatus).map((status) => (
                                <StatusBadge key={status} status={status} size="standard" />
                            ))}
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader><CardTitle>Compact Size</CardTitle></CardHeader>
                        <CardContent className="flex flex-wrap gap-2">
                            {Object.values(OrderStatus).map((status) => (
                                <StatusBadge key={status} status={status} size="compact" />
                            ))}
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader><CardTitle>With Pulse Animation</CardTitle></CardHeader>
                        <CardContent className="flex flex-wrap gap-2">
                            <StatusBadge status={OrderStatus.PENDING} pulse />
                            <StatusBadge status={OrderStatus.DELIVERING} pulse />
                        </CardContent>
                    </Card>
                </div>
            </section>

            {/* Priority Badges */}
            <section className="space-y-4">
                <h2 className="text-xl font-semibold text-slate-800 border-b pb-2">Priority Badges</h2>
                <Card>
                    <CardContent className="pt-6 flex flex-wrap gap-4">
                        <div className="space-y-2">
                            <p className="text-sm text-slate-500">Standard</p>
                            <div className="flex gap-2">
                                <PriorityBadge priority={1} />
                                <PriorityBadge priority={2} />
                                <PriorityBadge priority={3} />
                            </div>
                        </div>
                        <div className="space-y-2">
                            <p className="text-sm text-slate-500">Compact</p>
                            <div className="flex gap-2">
                                <PriorityBadge priority={1} size="compact" />
                                <PriorityBadge priority={2} size="compact" />
                                <PriorityBadge priority={3} size="compact" />
                            </div>
                        </div>
                        <div className="space-y-2">
                            <p className="text-sm text-slate-500">Icon Only</p>
                            <div className="flex gap-2">
                                <PriorityBadge priority={1} size="icon" />
                                <PriorityBadge priority={3} size="icon" />
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </section>

            {/* Info Chips */}
            <section className="space-y-4">
                <h2 className="text-xl font-semibold text-slate-800 border-b pb-2">Info Chips</h2>
                <Card>
                    <CardContent className="pt-6 flex flex-wrap gap-2">
                        <InfoChip type="age" value="5m" />
                        <InfoChip type="age" value="12m" />
                        <InfoChip type="age" value="25m" />
                        <InfoChip type="eta" value="~8 min" />
                        <InfoChip type="distance" value="350m" />
                        <InfoChip type="priority" value="URGENT" />
                        <InfoChip type="sla" value="DUE 5m" />
                        <InfoChip type="late" value="LATE" />
                        <InfoChip type="stuck" value="STUCK?" />
                        <InfoChip type="noSignal" value="NO SIGNAL" />
                        <OverflowChip count={3} />
                    </CardContent>
                </Card>
            </section>

            {/* Order Cards */}
            <section className="space-y-4">
                <h2 className="text-xl font-semibold text-slate-800 border-b pb-2">Order Cards</h2>
                <div className="flex items-center gap-4 mb-4">
                    <span className="text-sm text-slate-600">Density:</span>
                    <DensityToggle mode={density} onChange={setDensity} />
                </div>
                <div className="grid md:grid-cols-2 gap-4">
                    <OrderCard order={MOCK_ORDER} density={density} />
                    <OrderCard
                        order={{ ...MOCK_ORDER, status: OrderStatus.ASSIGNED, assignedRider: 'Ali' }}
                        density={density}
                        selected
                    />
                    <OrderCard
                        order={{ ...MOCK_ORDER, status: OrderStatus.DELIVERING }}
                        density={density}
                    />
                    <OrderCard
                        order={{ ...MOCK_ORDER, status: OrderStatus.DELIVERED }}
                        density={density}
                    />
                </div>
            </section>

            {/* Rider Cards */}
            <section className="space-y-4">
                <h2 className="text-xl font-semibold text-slate-800 border-b pb-2">Rider Cards</h2>
                <div className="grid md:grid-cols-3 gap-4">
                    <RiderCard rider={MOCK_RIDER} />
                    <RiderCard
                        rider={{ ...MOCK_RIDER, status: 'delivering', activeOrderId: 'ord-1' }}
                        selected
                    />
                    <RiderCard
                        rider={{ ...MOCK_RIDER, status: 'offline' }}
                    />
                </div>
            </section>

            {/* Buttons */}
            <section className="space-y-4">
                <h2 className="text-xl font-semibold text-slate-800 border-b pb-2">Buttons</h2>
                <Card>
                    <CardContent className="pt-6 space-y-4">
                        <div className="flex flex-wrap gap-3">
                            <Button variant="default">Primary</Button>
                            <Button variant="secondary">Secondary</Button>
                            <Button variant="destructive">Destructive</Button>
                            <Button variant="ghost">Ghost</Button>
                            <Button variant="outline">Outline</Button>
                        </div>
                        <div className="flex flex-wrap gap-3">
                            <Button variant="default" size="sm">Small</Button>
                            <Button variant="default" size="lg">Large</Button>
                            <Button variant="default" disabled>Disabled</Button>
                        </div>
                    </CardContent>
                </Card>
            </section>

            {/* Controls */}
            <section className="space-y-4">
                <h2 className="text-xl font-semibold text-slate-800 border-b pb-2">Controls</h2>
                <div className="grid md:grid-cols-2 gap-6">
                    <Card>
                        <CardHeader><CardTitle>Density Toggle</CardTitle></CardHeader>
                        <CardContent>
                            <DensityToggle mode={density} onChange={setDensity} />
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader><CardTitle>Freshness Indicator</CardTitle></CardHeader>
                        <CardContent className="space-y-3">
                            <div className="text-sm text-slate-500">Fresh (hidden)</div>
                            <FreshnessIndicator
                                lastUpdated={new Date(Date.now() - 45000)}
                                pollingInterval={30000}
                            />
                            <FreshnessIndicator
                                lastUpdated={new Date(Date.now() - 90000)}
                                pollingInterval={30000}
                            />
                            <FreshnessIndicator
                                lastUpdated={new Date(Date.now() - 150000)}
                                pollingInterval={30000}
                                onRetry={() => alert('Retry clicked')}
                            />
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader><CardTitle>Sync Indicator</CardTitle></CardHeader>
                        <CardContent className="space-y-3">
                            <SyncIndicator status="synced" />
                            <SyncIndicator status="pending" pendingCount={3} />
                            <SyncIndicator status="failed" onRetry={() => alert('Retry')} />
                        </CardContent>
                    </Card>
                </div>
            </section>

            {/* UI States */}
            <section className="space-y-4">
                <h2 className="text-xl font-semibold text-slate-800 border-b pb-2">UI States</h2>
                <div className="grid md:grid-cols-3 gap-6">
                    <Card>
                        <CardHeader><CardTitle>Skeleton</CardTitle></CardHeader>
                        <CardContent>
                            <div className="space-y-3">
                                <Skeleton className="h-4 w-3/4" />
                                <Skeleton className="h-4 w-1/2" />
                                <Skeleton className="h-8 w-full" />
                            </div>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader><CardTitle>Empty State</CardTitle></CardHeader>
                        <CardContent>
                            <EmptyState
                                icon={<Package className="h-12 w-12 text-slate-300" />}
                                title="No orders"
                                description="All caught up!"
                            />
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader><CardTitle>Error State</CardTitle></CardHeader>
                        <CardContent>
                            <ErrorState onRetry={() => alert('Retry')} />
                        </CardContent>
                    </Card>
                </div>
            </section>

            {/* Toast Demo */}
            <section className="space-y-4">
                <h2 className="text-xl font-semibold text-slate-800 border-b pb-2">Toasts</h2>
                <Card>
                    <CardContent className="pt-6 flex flex-wrap gap-3">
                        <Button variant="default" onClick={() => toast.success('Order assigned successfully')}>
                            Success Toast
                        </Button>
                        <Button variant="destructive" onClick={() => toast.error('Failed to connect')}>
                            Error Toast
                        </Button>
                        <Button variant="secondary" onClick={() => toast.warning('Connection slow')}>
                            Warning Toast
                        </Button>
                        <Button variant="outline" onClick={() => toast.info('New order received')}>
                            Info Toast
                        </Button>
                        <Button
                            variant="default"
                            onClick={() => toast.withUndo('Order assigned to Ali', () => alert('Undone!'))}
                        >
                            Toast with Undo (30s)
                        </Button>
                    </CardContent>
                </Card>
            </section>

            {/* Confirm Dialog */}
            <section className="space-y-4">
                <h2 className="text-xl font-semibold text-slate-800 border-b pb-2">Confirm Dialog</h2>
                <Card>
                    <CardContent className="pt-6">
                        <Button variant="destructive" onClick={() => setConfirmOpen(true)}>
                            Open Confirm Dialog
                        </Button>
                    </CardContent>
                </Card>
                <ConfirmDialog
                    isOpen={confirmOpen}
                    title="Cancel Order?"
                    message="This will cancel order ORD-XK7Q. Rider Ali will be notified."
                    confirmText="Cancel Order"
                    variant="danger"
                    onConfirm={() => {
                        setConfirmOpen(false);
                        toast.success('Order cancelled');
                    }}
                    onCancel={() => setConfirmOpen(false)}
                />
            </section>
        </div>
    );
}
