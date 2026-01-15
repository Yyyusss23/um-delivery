'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiClient } from '@/lib/api';
import { Location, Priority } from '@/lib/types';
import { usePolling, toast } from '@/lib/hooks';
import { useAuth } from '@/components/auth/AuthProvider';
import { MapPin, ArrowRight, Send, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LoadingState, ErrorState } from '@/components/states/UIStates';

export default function StudentNewOrderPage() {
    const router = useRouter();
    const { user } = useAuth();

    const [pickupCode, setPickupCode] = useState('');
    const [deliveryCode, setDeliveryCode] = useState('');
    const [priority, setPriority] = useState<Priority>(2);
    const [description, setDescription] = useState('');
    const [requiresCare, setRequiresCare] = useState(false);
    const [notes, setNotes] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const { data: locations, error, isLoading } = usePolling({
        fetcher: () => apiClient.getLocations(),
        interval: 0, // No polling for locations
    });

    const generateOrderCode = () => {
        const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        let code = '';
        for (let i = 0; i < 6; i++) {
            code += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return code;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!pickupCode || !deliveryCode) {
            toast.error('Please select pickup and delivery locations');
            return;
        }
        if (pickupCode === deliveryCode) {
            toast.error('Pickup and delivery locations must be different');
            return;
        }

        setSubmitting(true);
        try {
            await apiClient.createOrder({
                orderCode: generateOrderCode(),
                studentName: user?.name || 'Sender',
                studentEmail: user?.email,
                pickupLocation: pickupCode,
                deliveryLocation: deliveryCode,
                priority,
                description,
                requiresCare,
                notes: notes || undefined,
            });
            toast.success('Order created successfully!');
            router.push('/sender/orders');
        } catch (err) {
            toast.error(err instanceof Error ? err.message : 'Failed to create order');
            setSubmitting(false);
        }
    };

    if (isLoading && !locations) return <LoadingState />;
    if (error && !locations) return <ErrorState message={error.message} />;

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-slate-900">Create New Order</h1>
                <p className="text-slate-500">Request a delivery on campus</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
                {/* Locations */}
                <div className="glass-card rounded-2xl p-6 space-y-4">
                    <h3 className="font-semibold text-slate-800">Delivery Route</h3>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">
                            <MapPin className="h-4 w-4 inline mr-1 text-emerald-500" />
                            Pickup Location
                        </label>
                        <select
                            value={pickupCode}
                            onChange={(e) => setPickupCode(e.target.value)}
                            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                            required
                        >
                            <option value="">Select pickup location</option>
                            {locations?.map((loc) => (
                                <option key={loc.code} value={loc.code}>
                                    {loc.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="flex justify-center">
                        <ArrowRight className="h-5 w-5 text-slate-300" />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">
                            <MapPin className="h-4 w-4 inline mr-1 text-red-500" />
                            Delivery Location
                        </label>
                        <select
                            value={deliveryCode}
                            onChange={(e) => setDeliveryCode(e.target.value)}
                            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                            required
                        >
                            <option value="">Select delivery location</option>
                            {locations?.map((loc) => (
                                <option key={loc.code} value={loc.code}>
                                    {loc.name}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                {/* Priority */}
                <div className="glass-card rounded-2xl p-6">
                    <h3 className="font-semibold text-slate-800 mb-4">Priority</h3>
                    <div className="flex gap-3">
                        {[
                            { value: 1, label: 'Urgent', color: 'bg-red-500 border-red-500 text-white' },
                            { value: 2, label: 'Normal', color: 'bg-slate-100 border-slate-300 text-slate-700' },
                            { value: 3, label: 'Low', color: 'bg-slate-50 border-slate-200 text-slate-500' },
                        ].map((opt) => (
                            <button
                                key={opt.value}
                                type="button"
                                onClick={() => setPriority(opt.value as Priority)}
                                className={`flex-1 py-2.5 rounded-xl text-sm font-medium border-2 transition ${priority === opt.value
                                    ? opt.color
                                    : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                                    }`}
                            >
                                {opt.label}
                            </button>
                        ))}
                    </div>
                    {priority === 1 && (
                        <div className="mt-3 flex items-center gap-2 text-sm text-amber-600">
                            <AlertCircle className="h-4 w-4" />
                            Urgent orders are prioritized but should only be used when necessary.
                        </div>
                    )}
                </div>

                {/* Item Details */}
                <div className="glass-card rounded-2xl p-6 space-y-4">
                    <h3 className="font-semibold text-slate-800">Item Details</h3>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">
                            Item Description
                        </label>
                        <textarea
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="e.g. Box of books, Laptop, Documents..."
                            className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-white text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 resize-none"
                            rows={2}
                            required
                        />
                    </div>

                    <div className="bg-amber-50 rounded-xl p-4 border border-amber-100">
                        <label className="flex items-center gap-3 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={requiresCare}
                                onChange={e => setRequiresCare(e.target.checked)}
                                className="w-5 h-5 rounded border-amber-300 text-amber-600 focus:ring-amber-500"
                            />
                            <div className="flex-1">
                                <span className="font-semibold text-amber-900 block flex items-center gap-2">
                                    Fragile / Handle with Care
                                    <AlertCircle className="h-4 w-4" />
                                </span>
                                <span className="text-xs text-amber-700">
                                    Driver will be notified to take extra care. May require specific vehicle types.
                                </span>
                            </div>
                        </label>
                    </div>
                </div>

                {/* Notes */}
                <div className="glass-card rounded-2xl p-6">
                    <h3 className="font-semibold text-slate-800 mb-4">Delivery Notes (Optional)</h3>
                    <textarea
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="e.g. Call upon arrival, leave at security..."
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-white text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 resize-none"
                        rows={2}
                    />
                </div>

                {/* Submit */}
                <Button
                    type="submit"
                    disabled={submitting || !pickupCode || !deliveryCode}
                    className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white"
                >
                    <Send className="h-4 w-4 mr-2" />
                    {submitting ? 'Creating Order...' : 'Create Order'}
                </Button>
            </form>
        </div>
    );
}
