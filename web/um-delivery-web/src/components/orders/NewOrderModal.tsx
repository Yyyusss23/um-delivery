'use client';

import { useState, useEffect } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';
import { Location } from '@/lib/types';
import { Loader2 } from 'lucide-react';

interface NewOrderModalProps {
    open: boolean;
    onClose: () => void;
    onCreated: () => void;
}

export function NewOrderModal({ open, onClose, onCreated }: NewOrderModalProps) {
    const [locations, setLocations] = useState<Location[]>([]);
    const [loading, setLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    // Form state - store location codes, not names
    const [studentName, setStudentName] = useState('');
    const [pickupLocationCode, setPickupLocationCode] = useState('');
    const [deliveryLocationCode, setDeliveryLocationCode] = useState('');
    const [priority, setPriority] = useState(2);

    useEffect(() => {
        if (open) {
            loadLocations();
        }
    }, [open]);

    const loadLocations = async () => {
        setLoading(true);
        const locs = await api.getLocations();
        if (locs) {
            setLocations(locs);
            if (locs.length > 0) {
                setPickupLocationCode(locs[0].code);
                setDeliveryLocationCode(locs.length > 1 ? locs[1].code : locs[0].code);
            }
        }
        setLoading(false);
    };

    // Generate a unique order code
    const generateOrderCode = () => {
        const timestamp = Date.now().toString(36).toUpperCase();
        const random = Math.random().toString(36).substring(2, 5).toUpperCase();
        return `ORD-${timestamp}-${random}`;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!studentName.trim() || !pickupLocationCode || !deliveryLocationCode) return;

        setSubmitting(true);
        const result = await api.createOrder({
            orderCode: generateOrderCode(),
            studentName: studentName.trim(),
            pickupLocation: pickupLocationCode,
            deliveryLocation: deliveryLocationCode,
            priority,
        });
        setSubmitting(false);

        if (result) {
            // Reset form
            setStudentName('');
            setPriority(2);
            onCreated();
            onClose();
        } else {
            alert('Failed to create order. Please try again.');
        }
    };

    const resetAndClose = () => {
        setStudentName('');
        setPriority(2);
        onClose();
    };

    return (
        <Modal open={open} onClose={resetAndClose} title="Create New Order">
            {loading ? (
                <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin text-indigo-500" />
                </div>
            ) : (
                <form onSubmit={handleSubmit} className="space-y-5">
                    {/* Student Name */}
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1.5">
                            Student Name
                        </label>
                        <input
                            type="text"
                            value={studentName}
                            onChange={(e) => setStudentName(e.target.value)}
                            placeholder="Enter student name"
                            className="w-full rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all"
                            required
                        />
                    </div>

                    {/* Pickup Location */}
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1.5">
                            Pickup Location
                        </label>
                        <select
                            value={pickupLocationCode}
                            onChange={(e) => setPickupLocationCode(e.target.value)}
                            className="w-full rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all"
                        >
                            {locations.map((loc) => (
                                <option key={loc.code} value={loc.code}>
                                    {loc.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Delivery Location */}
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1.5">
                            Delivery Location
                        </label>
                        <select
                            value={deliveryLocationCode}
                            onChange={(e) => setDeliveryLocationCode(e.target.value)}
                            className="w-full rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all"
                        >
                            {locations.map((loc) => (
                                <option key={loc.code} value={loc.code}>
                                    {loc.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Priority */}
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1.5">
                            Priority
                        </label>
                        <div className="flex gap-2">
                            {[1, 2, 3].map((p) => (
                                <button
                                    key={p}
                                    type="button"
                                    onClick={() => setPriority(p)}
                                    className={`flex-1 py-2.5 rounded-lg text-sm font-medium transition-all ${priority === p
                                        ? p === 1
                                            ? 'bg-red-500 text-white shadow-md'
                                            : p === 2
                                                ? 'bg-amber-500 text-white shadow-md'
                                                : 'bg-slate-500 text-white shadow-md'
                                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                        }`}
                                >
                                    {p === 1 ? 'Urgent' : p === 2 ? 'Normal' : 'Low'}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Actions */}
                    <div className="flex gap-3 pt-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={resetAndClose}
                            className="flex-1"
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            disabled={submitting || !studentName.trim()}
                            className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white"
                        >
                            {submitting ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Creating...
                                </>
                            ) : (
                                'Create Order'
                            )}
                        </Button>
                    </div>
                </form>
            )}
        </Modal>
    );
}
