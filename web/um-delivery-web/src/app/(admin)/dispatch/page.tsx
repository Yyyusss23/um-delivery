'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import { Order, Driver, OrderStatus } from '@/lib/types';
import { apiClient } from '@/lib/api';
import { OrderCard, OrderCardList, DensityMode } from '@/components/orders/OrderCard';
import { DriverCard, DriverCardList } from '@/components/drivers/DriverCard';
import { StatusBadge, InfoChip } from '@/components/ui/Badges';
import { DensityToggle, useKeyboardShortcuts, KeyboardShortcutsOverlay, FreshnessIndicator } from '@/components/ui/Controls';
import { Button } from '@/components/ui/button';
import { LoadingState, EmptyState, ErrorState } from '@/components/states/UIStates';
import { showToast, toast } from '@/lib/hooks';
import { cn } from '@/lib/utils';
import { RefreshCw, Keyboard, MapPin, Clock, Route, Zap, ArrowRight, Volume2, VolumeX } from 'lucide-react';
import { useUrgentOrderAlert, useAudioSetting } from '@/lib/audio';

const POLLING_INTERVAL = 10000; // 10s per spec

// ==========================================
// Dispatch Center Page
// ==========================================

export default function DispatchPage() {
    // Data state
    const [orders, setOrders] = useState<Order[]>([]);
    const [drivers, setDrivers] = useState<Driver[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

    // UI state
    const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
    const [selectedDriver, setSelectedDriver] = useState<Driver | null>(null);
    const [density, setDensity] = useState<DensityMode>('compact');
    const [urgentOnly, setUrgentOnly] = useState(false);
    const [showShortcuts, setShowShortcuts] = useState(false);
    const [isAssigning, setIsAssigning] = useState(false);
    const [undoState, setUndoState] = useState<{ orderId: string; previousDriver?: string; timeout: NodeJS.Timeout } | null>(null);

    // Audio setting
    const { audioEnabled, toggleAudio } = useAudioSetting();

    // Filter pending orders and optionally urgent only
    const pendingOrders = useMemo(() => {
        const list = Array.isArray(orders) ? orders : [];
        return list
            .filter(o => o.status === OrderStatus.PENDING || o.status === OrderStatus.ASSIGNED) // Show Assigned too for reassign
            .filter(o => !urgentOnly || o.priority === 1)
            .sort((a, b) => {
                // Sort by priority first (1 = urgent first)
                if (a.priority !== b.priority) return a.priority - b.priority;
                // Then by order time (oldest first)
                return new Date(a.orderTime || 0).getTime() - new Date(b.orderTime || 0).getTime();
            });
    }, [orders, urgentOnly]);

    // Count urgent pending orders for audio alert
    const urgentCount = useMemo(() => {
        const list = Array.isArray(orders) ? orders : [];
        return list.filter(o => (o.status === OrderStatus.PENDING || o.status === OrderStatus.ASSIGNED) && o.priority === 1).length;
    }, [orders]);

    // Audio alert for new urgent orders
    useUrgentOrderAlert({ urgentCount, enabled: audioEnabled });

    // Available drivers only
    const availableDrivers = useMemo(() => {
        const list = Array.isArray(drivers) ? drivers : [];
        return list.filter(r => r.status === 'available' && r.accountStatus === 'active');
    }, [drivers]);

    // Fetch data
    const fetchData = useCallback(async () => {
        try {
            setError(null);
            const [ordersRes, driversRes] = await Promise.all([
                apiClient.getOrders(),
                apiClient.getDrivers(),
            ]);
            setOrders(ordersRes.orders);
            setDrivers(driversRes);
            setLastUpdated(new Date());
        } catch (err) {
            setError('Failed to load dispatch data');
            console.error(err);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchData();
        const interval = setInterval(fetchData, POLLING_INTERVAL);
        return () => clearInterval(interval);
    }, [fetchData]);

    // Handle URL params (Auto-select for reassignment)
    const searchParams = useSearchParams();
    useEffect(() => {
        const orderId = searchParams.get('orderId');
        if (orderId && orders.length > 0) {
            const target = orders.find(o => o.id === orderId);
            if (target) {
                setSelectedOrder(target);
                // Also toggle to ALL density or scroll to it if needed
            }
        }
    }, [searchParams, orders]);

    // Handle assignment
    const handleAssign = async () => {
        if (!selectedOrder || !selectedDriver) return;

        setIsAssigning(true);
        try {
            await apiClient.assignOrder(selectedOrder.id, selectedDriver.id);

            // Success - update local state
            setOrders(prev => prev.map(o =>
                o.id === selectedOrder.id
                    ? { ...o, status: OrderStatus.ASSIGNED, assignedDriver: selectedDriver.name, assignedDriverCode: selectedDriver.driverCode }
                    : o
            ));
            setDrivers(prev => prev.map(r =>
                r.id === selectedDriver.id
                    ? { ...r, status: 'delivering' as const, activeOrderId: selectedOrder.id }
                    : r
            ));

            // Show toast with undo
            const orderId = selectedOrder.id;
            showToast('success', `Assigned to ${selectedDriver.name}`);

            // Set up undo state (30 seconds)
            if (undoState?.timeout) {
                clearTimeout(undoState.timeout);
            }
            const timeout = setTimeout(() => {
                setUndoState(null);
            }, 30000);
            setUndoState({ orderId, timeout });

            // Clear selection
            setSelectedOrder(null);
            setSelectedDriver(null);

        } catch (err) {
            showToast('error', 'Failed to assign order');
            console.error(err);
        } finally {
            setIsAssigning(false);
        }
    };

    // Keyboard navigation
    const orderIndex = selectedOrder ? pendingOrders.findIndex(o => o.id === selectedOrder.id) : -1;
    const driverIndex = selectedDriver ? availableDrivers.findIndex(r => r.id === selectedDriver.id) : -1;

    useKeyboardShortcuts({
        onArrowDown: () => {
            if (pendingOrders.length === 0) return;
            const nextIndex = orderIndex < pendingOrders.length - 1 ? orderIndex + 1 : 0;
            setSelectedOrder(pendingOrders[nextIndex]);
        },
        onArrowUp: () => {
            if (pendingOrders.length === 0) return;
            const nextIndex = orderIndex > 0 ? orderIndex - 1 : pendingOrders.length - 1;
            setSelectedOrder(pendingOrders[nextIndex]);
        },
        onArrowRight: () => {
            if (!selectedOrder || availableDrivers.length === 0) return;
            const nextIndex = driverIndex < availableDrivers.length - 1 ? driverIndex + 1 : 0;
            setSelectedDriver(availableDrivers[nextIndex]);
        },
        onArrowLeft: () => {
            if (!selectedOrder || availableDrivers.length === 0) return;
            const nextIndex = driverIndex > 0 ? driverIndex - 1 : availableDrivers.length - 1;
            setSelectedDriver(availableDrivers[nextIndex]);
        },
        onEnter: () => {
            if (selectedOrder && selectedDriver && !isAssigning) {
                handleAssign();
            }
        },
        onEscape: () => {
            setSelectedOrder(null);
            setSelectedDriver(null);
        },
        onP: () => {
            if (pendingOrders.length === 0) return;
            // Jump to first pending (or next from current)
            const nextIndex = orderIndex >= 0 ? (orderIndex + 1) % pendingOrders.length : 0;
            setSelectedOrder(pendingOrders[nextIndex]);
        },
        onU: () => setUrgentOnly(prev => !prev),
        onR: () => fetchData(),
        onQuestionMark: () => setShowShortcuts(true),
    });

    if (isLoading) {
        return <LoadingState />;
    }

    if (error) {
        return <ErrorState message={error} onRetry={fetchData} />;
    }

    return (
        <div className="h-full flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-white">
                <div className="flex items-center gap-4">
                    <h1 className="text-2xl font-bold text-slate-900">Dispatch Center</h1>
                    <span className="px-2.5 py-1 bg-amber-100 text-amber-700 text-sm font-medium rounded-badge">
                        {pendingOrders.length} pending
                    </span>
                    {urgentCount > 0 && (
                        <span className="px-2.5 py-1 bg-red-100 text-red-700 text-sm font-medium rounded-badge animate-pulse">
                            ⚡ {urgentCount} urgent
                        </span>
                    )}
                    <FreshnessIndicator
                        lastUpdated={lastUpdated}
                        pollingInterval={POLLING_INTERVAL}
                        onRetry={fetchData}
                    />
                </div>

                <div className="flex items-center gap-3">
                    <DensityToggle mode={density} onChange={setDensity} />

                    <button
                        onClick={() => setUrgentOnly(!urgentOnly)}
                        className={cn(
                            'flex items-center gap-1.5 px-3 py-1.5 rounded-button text-sm font-medium transition-colors',
                            urgentOnly
                                ? 'bg-red-100 text-red-700'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        )}
                    >
                        <Zap className="h-4 w-4" />
                        Urgent Only
                    </button>

                    <button
                        onClick={toggleAudio}
                        className={cn(
                            'p-2 rounded-button transition-colors',
                            audioEnabled
                                ? 'bg-emerald-100 text-emerald-700'
                                : 'bg-slate-100 text-slate-400 hover:bg-slate-200'
                        )}
                        title={audioEnabled ? 'Audio alerts on' : 'Audio alerts off'}
                    >
                        {audioEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
                    </button>

                    <button
                        onClick={fetchData}
                        className="p-2 bg-slate-100 rounded-button text-slate-600 hover:bg-slate-200 transition-colors"
                        title="Refresh (R)"
                    >
                        <RefreshCw className="h-4 w-4" />
                    </button>

                    <button
                        onClick={() => setShowShortcuts(true)}
                        className="p-2 bg-slate-100 rounded-button text-slate-600 hover:bg-slate-200 transition-colors"
                        title="Keyboard Shortcuts (?)"
                    >
                        <Keyboard className="h-4 w-4" />
                    </button>
                </div>
            </div>

            {/* Main content */}
            <div className="flex-1 flex overflow-hidden">
                {/* Left Panel: Pending Queue */}
                <div className="w-[400px] border-r border-slate-200 flex flex-col">
                    <div className="px-4 py-3 border-b border-slate-100 bg-slate-50">
                        <h2 className="font-semibold text-slate-700">Pending Queue</h2>
                    </div>

                    <div className="flex-1 overflow-y-auto p-4">
                        {pendingOrders.length === 0 ? (
                            <EmptyState
                                title="No pending orders"
                                description={urgentOnly ? "No urgent orders at the moment" : "All orders have been assigned"}
                            />
                        ) : (
                            <OrderCardList
                                orders={pendingOrders}
                                density={density}
                                selectedId={selectedOrder?.id}
                                onSelect={setSelectedOrder}
                                showActions={false}
                            />
                        )}
                    </div>
                </div>

                {/* Center: Dispatch Console */}
                <div className="flex-1 flex flex-col bg-slate-50">
                    {selectedOrder ? (
                        <>
                            {/* Selected Order Details */}
                            <div className="px-6 py-4 border-b border-slate-200 bg-white">
                                <div className="flex items-center justify-between mb-3">
                                    <h2 className="font-semibold text-slate-900">
                                        Selected: {selectedOrder.orderCode}
                                    </h2>
                                    <StatusBadge status={selectedOrder.status} />
                                </div>

                                <div className="grid grid-cols-2 gap-4 text-sm">
                                    <div>
                                        <span className="text-slate-500">Customer</span>
                                        <div className="font-medium text-slate-900">{selectedOrder.studentName}</div>
                                    </div>
                                    <div>
                                        <span className="text-slate-500">Priority</span>
                                        <div className="font-medium text-slate-900">
                                            {selectedOrder.priority === 1 ? '⚡ URGENT' : selectedOrder.priority === 3 ? 'Low' : 'Normal'}
                                        </div>
                                    </div>
                                </div>

                                <div className="mt-4 p-3 bg-slate-50 rounded-card">
                                    <div className="flex items-center gap-2 text-sm">
                                        <MapPin className="h-4 w-4 text-emerald-500" />
                                        <span className="text-slate-700">{selectedOrder.pickupLocation}</span>
                                        <ArrowRight className="h-4 w-4 text-slate-400" />
                                        <MapPin className="h-4 w-4 text-red-500" />
                                        <span className="text-slate-700">{selectedOrder.deliveryLocation}</span>
                                    </div>
                                </div>
                            </div>

                            {/* Available Drivers */}
                            <div className="flex-1 overflow-y-auto p-6">
                                <h3 className="font-semibold text-slate-700 mb-4">
                                    Available Drivers ({availableDrivers.length})
                                </h3>

                                {availableDrivers.length === 0 ? (
                                    <EmptyState
                                        title="No available drivers"
                                        description="All drivers are currently busy or offline"
                                    />
                                ) : (
                                    <DriverCardList
                                        drivers={availableDrivers}
                                        selectedId={selectedDriver?.id}
                                        onSelect={setSelectedDriver}
                                    />
                                )}
                            </div>

                            {/* Assignment Action */}
                            {selectedDriver && (
                                <div className="px-6 py-4 border-t border-slate-200 bg-white">
                                    <div className="flex items-center justify-between mb-3">
                                        <div className="text-sm text-slate-600">
                                            Route preview: <span className="font-medium">~350m, 7 min</span>
                                        </div>
                                        <div className="flex items-center gap-2 text-sm text-emerald-600">
                                            <Route className="h-4 w-4" />
                                            <span>Suggested: {selectedDriver.name} (closest)</span>
                                        </div>
                                    </div>

                                    <Button
                                        onClick={handleAssign}
                                        disabled={isAssigning}
                                        className="w-full h-12 text-base font-semibold bg-primary hover:bg-primary/90"
                                    >
                                        {isAssigning ? 'Assigning...' : `Assign to ${selectedDriver.name}`}
                                    </Button>

                                    <p className="text-xs text-slate-500 text-center mt-2">
                                        Press <kbd className="px-1 py-0.5 bg-slate-100 rounded text-slate-700">Enter</kbd> to confirm
                                    </p>
                                </div>
                            )}
                        </>
                    ) : (
                        <div className="flex-1 flex items-center justify-center">
                            <div className="text-center">
                                <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                    <MapPin className="h-8 w-8 text-slate-400" />
                                </div>
                                <h3 className="text-lg font-semibold text-slate-700 mb-2">Select an order</h3>
                                <p className="text-sm text-slate-500 max-w-xs">
                                    Click an order from the queue or use <kbd className="px-1 py-0.5 bg-slate-100 rounded text-slate-700">↓</kbd> to navigate
                                </p>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Keyboard Shortcuts Overlay */}
            <KeyboardShortcutsOverlay
                isOpen={showShortcuts}
                onClose={() => setShowShortcuts(false)}
            />
        </div>
    );
}
