'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiClient } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { toast } from '@/lib/hooks';
import { Truck, Car, Bike, ArrowLeft, CheckCircle } from 'lucide-react';
import Link from 'next/link';

export default function DriverApplicationPage() {
    const router = useRouter();
    const [submitting, setSubmitting] = useState(false);
    const [success, setSuccess] = useState(false);

    // Form State
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        password: '', // New
        phone: '',
        vehicleType: 'motorcycle',
        plateNumber: '',
        maxCapacity: 1,
        vehiclePhoto: '',
        hasCarrierBag: false
    });

    const vehicleOptions = [
        { id: 'motorcycle', label: 'Motorcycle', icon: Bike, capacity: 1, desc: 'Small items, Documents' },
        { id: 'car', label: 'Car', icon: Car, capacity: 4, desc: 'Multiple stops, Food' },
        { id: 'van', label: 'Van', icon: Truck, capacity: 8, desc: 'Large Cargo, Bulk' },
    ];

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitting(true);

        try {
            await apiClient.addDriver(formData);
            setSuccess(true);
            toast.success('Application submitted successfully!');
        } catch (err) {
            toast.error(err instanceof Error ? err.message : 'Application failed');
        } finally {
            setSubmitting(false);
        }
    };

    if (success) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
                <div className="bg-white rounded-2xl p-8 max-w-md w-full text-center shadow-lg">
                    <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <CheckCircle className="h-8 w-8 text-emerald-600" />
                    </div>
                    <h2 className="text-2xl font-bold text-slate-900 mb-2">Application Received!</h2>
                    <p className="text-slate-600 mb-6">
                        Your application to become a UM Delivery Driver has been submitted.
                        <br />
                        <strong>Please wait for admin approval before logging in.</strong>
                    </p>
                    <Button
                        onClick={() => router.push('/login')}
                        className="w-full bg-emerald-600 hover:bg-emerald-700 text-white"
                    >
                        Return to Login
                    </Button>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-50 pb-20">
            {/* Header */}
            <div className="bg-white px-4 py-4 border-b border-slate-200 flex items-center gap-3">
                <Link href="/login" className="p-2 hover:bg-slate-100 rounded-button">
                    <ArrowLeft className="h-5 w-5 text-slate-600" />
                </Link>
                <div className="flex-1">
                    <h1 className="text-lg font-bold text-slate-900">Driver Registration</h1>
                    <p className="text-sm text-slate-500">Join the fleet</p>
                </div>
            </div>

            <div className="max-w-xl mx-auto p-4">
                <form onSubmit={handleSubmit} className="space-y-6">

                    {/* Personal Info */}
                    <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 space-y-4">
                        <h3 className="font-semibold text-slate-800">Personal Details</h3>

                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
                            <input
                                required
                                type="text"
                                value={formData.name}
                                onChange={e => setFormData({ ...formData, name: e.target.value })}
                                placeholder="e.g. Ahmad Ali"
                                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Email Address</label>
                            <input
                                required
                                type="email"
                                value={formData.email}
                                onChange={e => setFormData({ ...formData, email: e.target.value })}
                                placeholder="driver@example.com"
                                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
                            <input
                                required
                                type="password"
                                value={formData.password}
                                onChange={e => setFormData({ ...formData, password: e.target.value })}
                                placeholder="Create a password"
                                minLength={6}
                                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                            />
                            <p className="text-xs text-slate-500 mt-1">Min 6 characters. You will use this to log in.</p>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Phone Number</label>
                            <input
                                required
                                type="tel"
                                value={formData.phone}
                                onChange={e => setFormData({ ...formData, phone: e.target.value })}
                                placeholder="+60 12-345 6789"
                                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                            />
                        </div>
                    </div>

                    {/* Vehicle Info */}
                    <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 space-y-4">
                        <h3 className="font-semibold text-slate-800">Vehicle Information</h3>

                        <div className="grid grid-cols-1 gap-3">
                            <label className="block text-sm font-medium text-slate-700">Vehicle Type</label>
                            {vehicleOptions.map(opt => (
                                <button
                                    key={opt.id}
                                    type="button"
                                    onClick={() => setFormData({ ...formData, vehicleType: opt.id, maxCapacity: opt.capacity })}
                                    className={`flex items-center p-3 rounded-xl border-2 transition text-left ${formData.vehicleType === opt.id
                                        ? 'border-indigo-600 bg-indigo-50'
                                        : 'border-slate-200 bg-white hover:border-slate-300'
                                        }`}
                                >
                                    <div className={`w-10 h-10 rounded-full flex items-center justify-center mr-3 ${formData.vehicleType === opt.id ? 'bg-indigo-200 text-indigo-700' : 'bg-slate-100 text-slate-500'
                                        }`}>
                                        <opt.icon className="h-5 w-5" />
                                    </div>
                                    <div>
                                        <div className={`font-semibold ${formData.vehicleType === opt.id ? 'text-indigo-900' : 'text-slate-900'}`}>
                                            {opt.label}
                                        </div>
                                        <div className="text-xs text-slate-500">
                                            Max Capacity: {opt.capacity} orders • {opt.desc}
                                        </div>
                                    </div>
                                    {formData.vehicleType === opt.id && (
                                        <CheckCircle className="h-5 w-5 text-indigo-600 ml-auto" />
                                    )}
                                </button>
                            ))}
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Plate Number</label>
                            <input
                                required
                                type="text"
                                value={formData.plateNumber}
                                onChange={e => setFormData({ ...formData, plateNumber: e.target.value.toUpperCase() })}
                                placeholder="e.g. WAA 1234"
                                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 uppercase tracking-widest font-mono"
                            />
                        </div>

                        {/* Vehicle Photo (Simulated Upload) */}
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Vehicle Photo</label>
                            <div className="flex items-center gap-4">
                                <div className="relative flex-1">
                                    <input
                                        required
                                        type="file"
                                        accept="image/*"
                                        onChange={(e) => {
                                            // Simulate upload by setting a fake URL if a file is selected
                                            if (e.target.files?.[0]) {
                                                setFormData({ ...formData, vehiclePhoto: 'simulated_vehicle_photo.jpg' });
                                            }
                                        }}
                                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
                                    />
                                </div>
                            </div>
                            <p className="text-xs text-slate-500 mt-1">Required: Upload a clear photo of your vehicle.</p>
                        </div>

                        {/* Carrier Bag Option */}
                        <div className="bg-indigo-50 rounded-xl p-4 border border-indigo-100">
                            <label className="flex items-start gap-3 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={formData.hasCarrierBag}
                                    onChange={e => setFormData({ ...formData, hasCarrierBag: e.target.checked })}
                                    className="mt-1 w-5 h-5 rounded border-indigo-300 text-indigo-600 focus:ring-indigo-500"
                                />
                                <div>
                                    <span className="font-semibold text-indigo-900 block">I have a delivery bag/box</span>
                                    <span className="text-sm text-indigo-700">
                                        Check this if you have equipment to carry items safely. You will be eligible for "Premium" orders.
                                    </span>
                                </div>
                            </label>
                        </div>
                    </div>

                    <Button
                        type="submit"
                        disabled={submitting}
                        className="w-full py-4 text-lg font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg shadow-indigo-500/30"
                    >
                        {submitting ? 'Submitting Application...' : 'Submit Application'}
                    </Button>
                </form>
            </div>
        </div>
    );
}
