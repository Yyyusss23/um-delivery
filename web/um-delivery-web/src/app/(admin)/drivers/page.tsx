'use client';

import { useState, useEffect, useMemo } from 'react';
import { apiClient } from '@/lib/api';
import { Driver, DriverStatus } from '@/lib/types';
import { usePolling, showToast } from '@/lib/hooks';
import { Truck, MapPin, Circle, Trash2, CheckCircle, XCircle, Ban, UserPlus, RefreshCw, Search, ShieldAlert, MoreHorizontal, Mail, Phone, Calendar, CreditCard, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LoadingState, ErrorState, ConfirmDialog, EmptyState } from '@/components/states/UIStates';
import { cn, getInitials } from '@/lib/utils';
import { useSearchParams } from 'next/navigation';

import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const statusConfig = {
    available: { color: 'text-emerald-600', bg: 'bg-emerald-100', label: 'Available' },
    delivering: { color: 'text-blue-600', bg: 'bg-blue-100', label: 'Delivering' },
    offline: { color: 'text-slate-400', bg: 'bg-slate-100', label: 'Offline' },
};

type Tab = 'active' | 'pending' | 'banned' | 'rejected';

export default function AdminDriversPage() {
    const searchParams = useSearchParams();
    const { data: drivers, error, isLoading, refetch, mutate } = usePolling({
        fetcher: () => apiClient.getDrivers(),
        interval: 10000,
    });

    const [activeTab, setActiveTab] = useState<Tab>('active');
    const [searchQuery, setSearchQuery] = useState('');
    const [operationalFilter, setOperationalFilter] = useState<string | null>(null);

    // Initialize from URL
    useEffect(() => {
        const statusParam = searchParams.get('status');
        if (statusParam) {
            setOperationalFilter(statusParam);
        }
    }, [searchParams]);

    // Actions state
    const [actionId, setActionId] = useState<string | null>(null);
    const [actionType, setActionType] = useState<'approve' | 'reject' | 'ban' | 'delete' | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Add Driver Modal state
    const [isAddOpen, setIsAddOpen] = useState(false);
    const [selectedDriver, setSelectedDriver] = useState<Driver | null>(null);
    const [formData, setFormData] = useState({ plateNumber: '', name: '', email: '', phone: '' });

    // Initialize from URL
    useEffect(() => {
        const statusParam = searchParams.get('status');
        if (statusParam) {
            // If status is passed (e.g. from dashboard), staying on 'active' tab is correct, 
            // but we might want to filter the visual list.
            // For now, let's just default to active tab.
            setActiveTab('active');
        }
    }, [searchParams]);

    const filteredDrivers = useMemo(() => {
        if (!drivers) return [];
        return drivers.filter(d => {
            // Tab filtering
            if (activeTab === 'active' && (d.accountStatus !== 'active' && d.accountStatus !== 'pending')) return false; // Show pending in active? No separate tab.
            if (activeTab === 'active' && d.accountStatus !== 'active') return false;

            if (activeTab === 'pending' && d.accountStatus !== 'pending') return false;
            if (activeTab === 'banned' && d.accountStatus !== 'banned') return false;
            if (activeTab === 'rejected' && d.accountStatus !== 'rejected') return false;

            // Operational Status Filtering (e.g. from Dashboard)
            if (operationalFilter && activeTab === 'active') {
                if (d.status !== operationalFilter) return false;
            }

            // Search filtering
            if (searchQuery) {
                const q = searchQuery.toLowerCase();
                return d.name.toLowerCase().includes(q) ||
                    d.driverCode.toLowerCase().includes(q) ||
                    (d.plateNumber && d.plateNumber.toLowerCase().includes(q));
            }
            return true;
        });
    }, [drivers, activeTab, searchQuery]);

    const handleAddDriver = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);
        try {
            await apiClient.addDriver({
                plateNumber: formData.plateNumber,
                name: formData.name,
                email: formData.email,
                phone: formData.phone,
                vehicleType: 'motorcycle',
                maxCapacity: 1,
                vehiclePhoto: '',
                hasCarrierBag: false
            });
            showToast('success', 'Application submitted. Go to "Pending" tab to approve.');
            setIsAddOpen(false);
            setFormData({ plateNumber: '', name: '', email: '', phone: '' });
            refetch();
        } catch (err) {
            showToast('error', err instanceof Error ? err.message : 'Failed to add driver');
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleAction = async () => {
        if (!actionId || !actionType) return;
        setIsSubmitting(true);
        try {
            if (actionType === 'delete') {
                await apiClient.deleteDriver(actionId);
                showToast('success', 'Driver deleted');
            } else if (actionType === 'ban') {
                await apiClient.banDriver(actionId);
                showToast('success', 'Driver banned');
            } else if (actionType === 'approve') {
                await apiClient.approveDriver(actionId);
                showToast('success', 'Driver approved');
            } else if (actionType === 'reject') {
                await apiClient.rejectDriver(actionId);
                showToast('success', 'Application rejected');
            }
            setActionId(null);
            setActionType(null);
            refetch();
        } catch (err) {
            showToast('error', err instanceof Error ? err.message : 'Action failed');
        } finally {
            setIsSubmitting(false);
        }
    };

    if (isLoading && !drivers) return <LoadingState />;
    if (error && !drivers) return <ErrorState message={error.message} onRetry={refetch} />;

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-slate-900">Driver Fleet</h1>
                    <p className="text-slate-500">Manage {drivers?.length || 0} delivery partners.</p>
                </div>
                <div className="flex gap-2">
                    <Button onClick={() => refetch()} variant="outline" size="icon">
                        <RefreshCw className="h-4 w-4" />
                    </Button>
                    <Button onClick={() => setIsAddOpen(true)} className="gap-2 bg-indigo-600 hover:bg-indigo-700 text-white">
                        <UserPlus className="h-4 w-4" />
                        Add Driver
                    </Button>
                </div>
            </div>

            {/* Tabs & Search */}
            <div className="flex flex-wrap items-center gap-2 px-1">
                {/* Existing search / active badges code would go above this actually, let's just insert the dropdown in the toolbar */}
            </div>

            {/* Let's actually modify the toolbar area to include the dropdown */}
            {/* Re-writing the toolbar section below */}
            <div className="flex flex-col md:flex-row items-center justify-between gap-4 bg-white p-1 rounded-xl border border-slate-200 shadow-sm">
                <div className="flex p-1 gap-1 bg-slate-100 rounded-lg w-full md:w-auto overflow-x-auto max-w-full scrollbar-hide">
                    {(['active', 'pending', 'banned', 'rejected'] as Tab[]).map((tab) => (
                        <button
                            key={tab}
                            onClick={() => { setActiveTab(tab); setOperationalFilter(null); }}
                            className={cn(
                                "px-4 py-2 text-sm font-medium rounded-md transition-all capitalize whitespace-nowrap",
                                activeTab === tab
                                    ? "bg-white text-indigo-600 shadow-sm"
                                    : "text-slate-500 hover:text-slate-700 hover:bg-slate-200/50"
                            )}
                        >
                            {tab}
                            {tab === 'pending' && drivers && (
                                <span className="ml-2 bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded-full text-xs">
                                    {drivers.filter(d => d.accountStatus === 'pending').length}
                                </span>
                            )}
                        </button>
                    ))}
                </div>

                <div className="flex items-center gap-2 w-full md:w-auto px-2">
                    {/* Operational Status Dropdown (Only for Active Tab) */}
                    {activeTab === 'active' && (
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="outline" size="sm" className={cn(
                                    "gap-2 border-slate-200",
                                    operationalFilter ? "bg-indigo-50 border-indigo-200 text-indigo-700" : "text-slate-600"
                                )}>
                                    {operationalFilter ? (
                                        <>
                                            <span className={cn("w-2 h-2 rounded-full",
                                                operationalFilter === 'available' ? "bg-emerald-500" :
                                                    operationalFilter === 'delivering' ? "bg-blue-500" : "bg-slate-400"
                                            )} />
                                            <span className="capitalize hidden sm:inline">{operationalFilter}</span>
                                        </>
                                    ) : (
                                        <>Filter</>
                                    )}
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                                <DropdownMenuLabel>Operational Status</DropdownMenuLabel>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem onClick={() => setOperationalFilter(null)}>
                                    All Active
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => setOperationalFilter('available')} className="text-emerald-600">
                                    <Circle className="w-2 h-2 mr-2 fill-current" /> Available
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => setOperationalFilter('delivering')} className="text-blue-600">
                                    <Circle className="w-2 h-2 mr-2 fill-current" /> Delivering
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => setOperationalFilter('offline')} className="text-slate-500">
                                    <Circle className="w-2 h-2 mr-2 fill-current" /> Offline
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    )}

                    <div className="relative w-full md:w-64">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                        <input
                            type="text"
                            placeholder="Search..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full pl-9 pr-4 py-1.5 bg-slate-50 border-none rounded-md text-sm focus:ring-2 focus:ring-indigo-100 outline-none"
                        />
                    </div>
                </div>
            </div>

            {/* Drivers List */}
            {filteredDrivers.length === 0 ? (
                <EmptyState
                    title="No drivers found"
                    description={searchQuery ? "Try a different search term" : "No drivers in this category"}
                />
            ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {filteredDrivers.map((driver) => (
                        <div key={driver.id} className="group relative bg-white border border-slate-200 rounded-xl p-5 hover:border-indigo-200 hover:shadow-lg hover:shadow-indigo-50/50 transition-all duration-300">
                            <div className="flex justify-between items-start mb-4">
                                <div className="flex items-center gap-3">
                                    <div className={cn("w-10 h-10 rounded-full flex items-center justify-center font-bold text-lg",
                                        driver.accountStatus === 'active' ? "bg-indigo-50 text-indigo-600" : "bg-slate-100 text-slate-500")}>
                                        {getInitials(driver.name)}
                                    </div>
                                    <div>
                                        <h3 className="font-semibold text-slate-900 group-hover:text-indigo-700 transition-colors">{driver.name}</h3>
                                        <div className="flex items-center gap-2 text-xs text-slate-500 font-mono">
                                            <span>{driver.driverCode}</span>
                                            {driver.plateNumber && (
                                                <>
                                                    <span className="w-1 h-1 rounded-full bg-slate-300" />
                                                    <span>{driver.plateNumber}</span>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <Button variant="ghost" size="icon" onClick={(e) => { e.stopPropagation(); setSelectedDriver(driver); }} className="h-8 w-8 text-slate-400 hover:text-slate-600">
                                    <MoreHorizontal className="h-4 w-4" />
                                </Button>
                            </div>

                            {/* Clickable Area Overlay */}
                            <div className="absolute inset-0 cursor-pointer" onClick={() => setSelectedDriver(driver)} />

                            <div className="flex items-center justify-between text-sm">
                                <span className={cn(
                                    "px-2.5 py-1 rounded-full text-xs font-medium border",
                                    driver.status === 'available' ? "bg-emerald-50 text-emerald-700 border-emerald-100" :
                                        driver.status === 'delivering' ? "bg-blue-50 text-blue-700 border-blue-100" :
                                            "bg-slate-50 text-slate-600 border-slate-200"
                                )}>
                                    {driver.accountStatus === 'active' ? ((driver.status?.charAt(0)?.toUpperCase() ?? '') + (driver.status?.slice(1) ?? '')) : driver.accountStatus}
                                </span>

                                {driver.currentLocation && (
                                    <div className="flex items-center text-slate-500 text-xs">
                                        <MapPin className="h-3 w-3 mr-1" />
                                        {driver.currentLocation}
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Add Driver Modal */}
            {isAddOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 animate-in zoom-in-95 duration-200">
                        <h2 className="text-xl font-bold text-slate-900 mb-1">New Application</h2>
                        <p className="text-sm text-slate-500 mb-6">Manually submit a driver application.</p>

                        <form onSubmit={handleAddDriver} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
                                <input
                                    required
                                    type="text"
                                    placeholder="John Doe"
                                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition"
                                    value={formData.name}
                                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
                                    <input
                                        required
                                        type="email"
                                        placeholder="john@example.com"
                                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition"
                                        value={formData.email}
                                        onChange={e => setFormData({ ...formData, email: e.target.value })}
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Phone</label>
                                    <input
                                        required
                                        type="tel"
                                        placeholder="+60 12-345 6789"
                                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition"
                                        value={formData.phone}
                                        onChange={e => setFormData({ ...formData, phone: e.target.value })}
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Vehicle Plate</label>
                                <input
                                    required
                                    type="text"
                                    placeholder="VAE 1234"
                                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition font-mono uppercase"
                                    value={formData.plateNumber}
                                    onChange={e => setFormData({ ...formData, plateNumber: e.target.value })}
                                />
                            </div>

                            <div className="pt-2 flex gap-3 justify-end">
                                <Button type="button" variant="outline" onClick={() => setIsAddOpen(false)}>Cancel</Button>
                                <Button type="submit" disabled={isSubmitting}>
                                    {isSubmitting ? 'Submitting...' : 'Submit Application'}
                                </Button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Driver Details Modal */}
            {selectedDriver && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg p-6 animate-in zoom-in-95 duration-200 relative max-h-[90vh] overflow-y-auto scrollbar-hide">
                        <Button
                            variant="ghost"
                            size="icon"
                            className="absolute right-4 top-4 text-slate-400 hover:text-slate-600"
                            onClick={() => setSelectedDriver(null)}
                        >
                            <X className="h-4 w-4" />
                        </Button>

                        <div className="flex items-center gap-4 mb-6">
                            <div className={cn("w-16 h-16 rounded-full flex items-center justify-center font-bold text-2xl",
                                selectedDriver.accountStatus === 'active' ? "bg-indigo-50 text-indigo-600" : "bg-slate-100 text-slate-500")}>
                                {getInitials(selectedDriver.name)}
                            </div>
                            <div>
                                <h2 className="text-xl font-bold text-slate-900">{selectedDriver.name}</h2>
                                <div className="flex items-center gap-2 mt-1">
                                    <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-xs font-mono">
                                        {selectedDriver.driverCode}
                                    </span>
                                    <span className={cn(
                                        "px-2 py-0.5 rounded-full text-xs font-medium border capitalize",
                                        selectedDriver.accountStatus === 'active'
                                            ? "bg-emerald-50 text-emerald-700 border-emerald-100"
                                            : "bg-amber-50 text-amber-700 border-amber-100"
                                    )}>
                                        {selectedDriver.accountStatus}
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Pending Update Review Section */}
                        {selectedDriver.pendingUpdate && (
                            <div className="bg-amber-50 rounded-xl p-4 mb-6 border border-amber-200">
                                <div className="flex items-center gap-2 mb-3">
                                    <ShieldAlert className="w-5 h-5 text-amber-600" />
                                    <h3 className="font-semibold text-amber-900">Profile Update Requested</h3>
                                </div>
                                <div className="space-y-3 mb-4 bg-white/50 rounded-lg p-3">
                                    {Object.entries(selectedDriver.pendingUpdate).map(([key, val]) => {
                                        const currentVal = selectedDriver[key as keyof Driver];
                                        if (String(currentVal) === String(val)) return null;
                                        return (
                                            <div key={key} className="text-sm grid grid-cols-[100px_1fr] gap-2 items-center">
                                                <span className="text-slate-500 capitalize font-medium">{key.replace(/([A-Z])/g, ' $1')}</span>
                                                <div className="flex items-center flex-wrap gap-x-2 gap-y-1">
                                                    <span className="line-through text-slate-400 decoration-slate-400/50">{String(currentVal || '—')}</span>
                                                    <span className="text-slate-400">→</span>
                                                    <span className="font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">{String(val)}</span>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                                <div className="flex gap-2">
                                    <Button
                                        size="sm"
                                        className="bg-emerald-600 hover:bg-emerald-700 text-white flex-1"
                                        onClick={async () => {
                                            if (!selectedDriver) return;
                                            setIsSubmitting(true);
                                            try {
                                                await apiClient.resolveDriverUpdate(selectedDriver.id, 'approve');
                                                showToast('success', 'Update approved');
                                                setSelectedDriver(null);
                                                refetch();
                                            } catch (err) {
                                                showToast('error', 'Failed to approve update');
                                            } finally {
                                                setIsSubmitting(false);
                                            }
                                        }}
                                        disabled={isSubmitting}
                                    >
                                        Approve Changes
                                    </Button>
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        className="border-red-200 text-red-700 hover:bg-red-50 flex-1"
                                        onClick={async () => {
                                            if (!selectedDriver) return;
                                            setIsSubmitting(true);
                                            try {
                                                await apiClient.resolveDriverUpdate(selectedDriver.id, 'reject');
                                                showToast('success', 'Update rejected');
                                                setSelectedDriver(null);
                                                refetch();
                                            } catch (err) {
                                                showToast('error', 'Failed to reject update');
                                            } finally {
                                                setIsSubmitting(false);
                                            }
                                        }}
                                        disabled={isSubmitting}
                                    >
                                        Reject Request
                                    </Button>
                                </div>
                            </div>
                        )}

                        <div className="space-y-4 mb-8">
                            <div className="grid grid-cols-2 gap-4">
                                <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                                    <div className="text-xs text-slate-500 mb-1 flex items-center gap-1.5">
                                        <Mail className="w-3 h-3" /> Email
                                    </div>
                                    <div className="font-medium text-sm break-all" title={selectedDriver.email}>
                                        {selectedDriver.email || '—'}
                                    </div>
                                </div>
                                <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                                    <div className="text-xs text-slate-500 mb-1 flex items-center gap-1.5">
                                        <Phone className="w-3 h-3" /> Phone
                                    </div>
                                    <div className="font-medium text-sm">
                                        {selectedDriver.phone || '—'}
                                    </div>
                                </div>
                                <div className="p-3 bg-slate-50 rounded-lg border border-slate-100 col-span-2">
                                    <div className="text-xs text-slate-500 mb-1 flex items-center gap-1.5">
                                        <Truck className="w-3 h-3" /> Vehicle Plate
                                    </div>
                                    <div className="font-medium text-sm font-mono uppercase">
                                        {selectedDriver.plateNumber || '—'}
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="flex gap-2 pt-2 border-t border-slate-100">
                            {selectedDriver.accountStatus === 'pending' ? (
                                <>
                                    <Button
                                        className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white"
                                        onClick={() => { setActionId(selectedDriver.id); setActionType('approve'); setSelectedDriver(null); }}
                                    >
                                        <CheckCircle className="w-4 h-4 mr-2" /> Approve Application
                                    </Button>
                                    <Button
                                        variant="outline"
                                        className="flex-1 border-red-200 text-red-700 hover:bg-red-50"
                                        onClick={() => { setActionId(selectedDriver.id); setActionType('reject'); setSelectedDriver(null); }}
                                    >
                                        <XCircle className="w-4 h-4 mr-2" /> Reject
                                    </Button>
                                </>
                            ) : (
                                <>
                                    <Button
                                        variant="outline"
                                        className="flex-1 border-slate-200"
                                        onClick={() => setSelectedDriver(null)}
                                    >
                                        Close
                                    </Button>
                                    {selectedDriver.accountStatus === 'active' && (
                                        <Button
                                            variant="outline"
                                            className="border-amber-200 text-amber-700 hover:bg-amber-50"
                                            onClick={() => { setActionId(selectedDriver.id); setActionType('ban'); setSelectedDriver(null); }}
                                        >
                                            <Ban className="w-4 h-4 mr-2" /> Ban
                                        </Button>
                                    )}
                                    <Button
                                        variant="ghost"
                                        className="text-red-600 hover:bg-red-50 hover:text-red-700"
                                        onClick={() => { setActionId(selectedDriver.id); setActionType('delete'); setSelectedDriver(null); }}
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </Button>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Confirm Dialog */}
            <ConfirmDialog
                isOpen={!!actionId && (actionType === 'delete' || actionType === 'ban' || actionType === 'approve' || actionType === 'reject')}
                title={actionType === 'ban' ? "Ban Driver" : actionType === 'approve' ? "Approve Driver" : actionType === 'reject' ? "Reject Application" : "Delete Record"}
                message={
                    actionType === 'ban' ? "Are you sure? Banned drivers cannot receive orders." :
                        actionType === 'approve' ? "This will activate the driver account immediately." :
                            actionType === 'reject' ? "Rejecting will move this application to the rejected list." :
                                "This action cannot be undone."
                }
                variant={actionType === 'approve' ? 'default' : 'danger'}
                onConfirm={handleAction}
                onCancel={() => { setActionId(null); setActionType(null); }}
                confirmText={isSubmitting ? "Processing..." : "Confirm"}
            />
        </div>
    );
}
