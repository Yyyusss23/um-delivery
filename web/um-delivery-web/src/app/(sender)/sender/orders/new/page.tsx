'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiClient } from '@/lib/api';
import { Location, Priority } from '@/lib/types';
import { usePolling, toast } from '@/lib/hooks';
import { useAuth } from '@/components/auth/AuthProvider';
import { MapPin, ArrowRight, Send, AlertCircle, DollarSign } from 'lucide-react';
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
    const [offerPrice, setOfferPrice] = useState('5.00'); // Default price
    const [notes, setNotes] = useState('');
    const [submitting, setSubmitting] = useState(false);

    // Validation error state
    const [errors, setErrors] = useState<{
        pickup?: string;
        delivery?: string;
        description?: string;
        price?: string;
    }>({});

    const { data: locations, error, isLoading } = usePolling({
        fetcher: () => apiClient.getLocations(),
        interval: 0, // No polling for locations
    });

    const generateOrderCode = () => {
        const timestamp = Date.now().toString(36).toUpperCase();
        const random = Math.random().toString(36).substring(2, 5).toUpperCase();
        return `ORD-${timestamp}-${random}`;
    };

    const validateForm = (): boolean => {
        const newErrors: typeof errors = {};

        if (!pickupCode) {
            newErrors.pickup = 'Please select a pickup location';
        }
        if (!deliveryCode) {
            newErrors.delivery = 'Please select a delivery location';
        }
        if (pickupCode && deliveryCode && pickupCode === deliveryCode) {
            newErrors.delivery = 'Pickup and delivery locations must be different';
        }
        if (!description.trim()) {
            newErrors.description = 'Please describe the item to be delivered';
        }

        const price = parseFloat(offerPrice);
        if (isNaN(price) || price <= 0) {
            newErrors.price = 'Please enter a valid price (minimum RM 0.10)';
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        // Clear previous errors and validate
        if (!validateForm()) {
            toast.error('Please fill in all required fields');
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
                offerPrice: parseFloat(offerPrice), // Send manual price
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
                            Pickup Location <span className="text-red-500">*</span>
                        </label>
                        <select
                            value={pickupCode}
                            onChange={(e) => {
                                setPickupCode(e.target.value);
                                if (errors.pickup) setErrors(prev => ({ ...prev, pickup: undefined }));
                            }}
                            className={`w-full px-4 py-2.5 rounded-xl border bg-white text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 ${errors.pickup ? 'border-red-500 ring-2 ring-red-500/20' : 'border-slate-200'}`}
                        >
                            <option value="">Select pickup location</option>
                            {locations?.map((loc) => (
                                <option key={loc.code} value={loc.code}>
                                    {loc.name}
                                </option>
                            ))}
                        </select>
                        {errors.pickup && (
                            <p className="mt-1.5 text-sm text-red-600 flex items-center gap-1">
                                <AlertCircle className="h-3.5 w-3.5" />
                                {errors.pickup}
                            </p>
                        )}
                    </div>

                    <div className="flex justify-center">
                        <ArrowRight className="h-5 w-5 text-slate-300" />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">
                            <MapPin className="h-4 w-4 inline mr-1 text-red-500" />
                            Delivery Location <span className="text-red-500">*</span>
                        </label>
                        <select
                            value={deliveryCode}
                            onChange={(e) => {
                                setDeliveryCode(e.target.value);
                                if (errors.delivery) setErrors(prev => ({ ...prev, delivery: undefined }));
                            }}
                            className={`w-full px-4 py-2.5 rounded-xl border bg-white text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 ${errors.delivery ? 'border-red-500 ring-2 ring-red-500/20' : 'border-slate-200'}`}
                        >
                            <option value="">Select delivery location</option>
                            {locations?.map((loc) => (
                                <option key={loc.code} value={loc.code}>
                                    {loc.name}
                                </option>
                            ))}
                        </select>
                        {errors.delivery && (
                            <p className="mt-1.5 text-sm text-red-600 flex items-center gap-1">
                                <AlertCircle className="h-3.5 w-3.5" />
                                {errors.delivery}
                            </p>
                        )}
                    </div>
                </div>

                {/* Priority */}
                <div className="glass-card rounded-2xl p-6">
                    <h3 className="font-semibold text-slate-800 mb-4">Priority</h3>
                    <div className="flex gap-3">
                        {[
                            { value: 1, label: 'Urgent', activeStyle: 'bg-red-500 border-red-500 text-white ring-2 ring-red-500/30' },
                            { value: 2, label: 'Normal', activeStyle: 'bg-indigo-500 border-indigo-500 text-white ring-2 ring-indigo-500/30' },
                            { value: 3, label: 'Low', activeStyle: 'bg-slate-500 border-slate-500 text-white ring-2 ring-slate-500/30' },
                        ].map((opt) => (
                            <button
                                key={opt.value}
                                type="button"
                                onClick={() => setPriority(opt.value as Priority)}
                                className={`flex-1 py-2.5 rounded-xl text-sm font-medium border-2 transition-all duration-150 ${priority === opt.value
                                    ? opt.activeStyle
                                    : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-50'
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
                            Item Description <span className="text-red-500">*</span>
                        </label>
                        <textarea
                            value={description}
                            onChange={(e) => {
                                setDescription(e.target.value);
                                if (errors.description) setErrors(prev => ({ ...prev, description: undefined }));
                            }}
                            placeholder="E.g., Laptop charger, Books, Food container..."
                            className={`w-full p-4 bg-white rounded-xl border ${errors.description ? 'border-red-500 focus:ring-red-500' : 'border-slate-200 focus:ring-indigo-500'} focus:ring-2 outline-none transition-all placeholder:text-slate-400`}
                        />
                        {errors.description && (
                            <div className="flex items-center gap-2 text-red-600 text-sm mt-2 animate-in slide-in-from-top-1">
                                <AlertCircle className="w-4 h-4" />
                                <span>{errors.description}</span>
                            </div>
                        )}
                    </div>

                    {/* Offer Price Input */}
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">Offer Price</label>
                        <div className="relative">
                            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                <span className="text-slate-500 font-bold">RM</span>
                            </div>
                            <input
                                type="number"
                                min="0"
                                step="0.50"
                                value={offerPrice}
                                onChange={(e) => {
                                    setOfferPrice(e.target.value);
                                    if (errors.price) setErrors(prev => ({ ...prev, price: undefined }));
                                }}
                                className={`w-full pl-12 pr-4 py-4 bg-white rounded-xl border ${errors.price ? 'border-red-500 focus:ring-red-500' : 'border-slate-200 focus:ring-indigo-500'} focus:ring-2 outline-none transition-all font-mono text-lg font-bold`}
                            />
                        </div>
                        {errors.price && (
                            <div className="flex items-center gap-2 text-red-600 text-sm mt-2">
                                <AlertCircle className="w-4 h-4" />
                                <span>{errors.price}</span>
                            </div>
                        )}
                        <p className="text-xs text-slate-500 mt-2">Enter the amount you are willing to pay for this delivery.</p>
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
