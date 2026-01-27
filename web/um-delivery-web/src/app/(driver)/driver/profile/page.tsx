'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/components/auth/AuthProvider';
import { Button } from '@/components/ui/button';
import { User as UserIcon, Mail, Phone, Truck, Shield, LogOut } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { apiClient } from '@/lib/api';
import { showToast } from '@/lib/hooks';
import { Driver } from '@/lib/types';
import { DocumentUpload } from '@/components/driver/DocumentUpload';

export default function DriverProfilePage() {
    const { user, logout } = useAuth();
    const router = useRouter();
    const [driver, setDriver] = useState<Driver | null>(null); // Full driver object
    const [driverError, setDriverError] = useState(false); // Track API errors
    const [isEditing, setIsEditing] = useState(false);
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        phone: '',
        plateNumber: '',
        vehicleType: 'motorcycle'
    });
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Fetch full driver details on mount
    useEffect(() => {
        const fetchDriver = async () => {
            if (user?.driverId) {
                try {
                    setDriverError(false);
                    const data = await apiClient.getDriver(user.driverId);
                    setDriver(data);
                    setFormData({
                        name: data.name || '',
                        email: data.email || '',
                        phone: data.phone || '',
                        plateNumber: data.plateNumber || '',
                        vehicleType: data.vehicleType || 'motorcycle'
                    });
                } catch (e) {
                    setDriverError(true);
                    // Use user data as fallback for form
                    setFormData(prev => ({
                        ...prev,
                        name: user.name || '',
                        email: user.email || ''
                    }));
                }
            }
        };
        fetchDriver();
    }, [user]);

    const refreshDriver = () => {
        if (user?.driverId) {
            apiClient.getDriver(user.driverId).then(data => setDriver(data)).catch(console.error);
        }
    };

    if (!user) {
        return <div className="p-8 text-center text-slate-500">Loading profile...</div>;
    }

    const handleLogout = async () => {
        await logout();
        router.push('/login');
    };

    const handleSubmitUpdate = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user?.driverId || !driver) return;
        setIsSubmitting(true);
        try {
            // Only send changed fields
            const updates: Record<string, any> = {};
            if (formData.name !== driver.name) updates.name = formData.name;
            if (formData.email !== driver.email) updates.email = formData.email;
            if (formData.phone !== driver.phone) updates.phone = formData.phone;
            if (formData.plateNumber !== driver.plateNumber) updates.plateNumber = formData.plateNumber;
            if (formData.vehicleType !== driver.vehicleType) updates.vehicleType = formData.vehicleType;

            if (Object.keys(updates).length === 0) {
                showToast('info', 'No changes detected');
                setIsEditing(false);
                setIsSubmitting(false);
                return;
            }

            await apiClient.requestDriverUpdate(user.driverId, updates);
            showToast('success', 'Update request submitted for approval');
            setIsEditing(false);  // Close modal first
            // Refresh driver data in background
            apiClient.getDriver(user.driverId).then(updated => setDriver(updated)).catch(console.error);
        } catch (err) {
            showToast('error', 'Failed to submit request');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="w-full max-w-[100vw] overflow-x-hidden pb-10">
            <div className="container mx-auto px-4 max-w-lg md:max-w-2xl lg:max-w-4xl py-6 space-y-6">
                <h1 className="text-2xl font-bold text-slate-800">My Profile</h1>

                {/* Pending Update Banner */}
                {driver?.pendingUpdate && (
                    <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
                        <Shield className="w-5 h-5 text-amber-600 mt-0.5" />
                        <div>
                            <h3 className="font-semibold text-amber-800">Update Pending Approval</h3>
                            <p className="text-sm text-amber-700 mt-1">
                                You have requested changes to your profile. These are currently being reviewed by an admin.
                            </p>
                        </div>
                    </div>
                )}

                {/* Profile Card */}
                <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
                    <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 mb-6">
                        <div className="w-16 h-16 bg-indigo-100 rounded-full flex items-center justify-center text-indigo-600 shrink-0">
                            <UserIcon className="w-8 h-8" />
                        </div>
                        <div className="text-center sm:text-left">
                            <h2 className="text-xl font-bold text-slate-900">{user.name}</h2>
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-100 text-indigo-800 mt-1">
                                DRIVER
                            </span>
                            {user.driverId && (
                                <div className="text-sm text-slate-500 mt-1 font-mono">{(user.driverId || '').split('-')[0]}...</div>
                            )}
                        </div>
                    </div>

                    <div className="space-y-4 border-t border-slate-100 pt-4">
                        <div className="flex items-center gap-3 text-slate-600">
                            <Mail className="w-5 h-5 text-slate-400 shrink-0" />
                            <span className="truncate">{user.email || 'Not set'}</span>
                        </div>
                        <div className="flex items-center gap-3 text-slate-600">
                            <Phone className="w-5 h-5 text-slate-400 shrink-0" />
                            <span>{driver?.phone || (driverError ? 'Not available' : 'Loading...')}</span>
                        </div>
                        <div className="flex items-center gap-3 text-slate-600">
                            <Truck className="w-5 h-5 text-slate-400 shrink-0" />
                            <span className="uppercase font-mono">{driver?.plateNumber || (driverError ? 'Not registered' : 'Loading...')}</span>
                        </div>
                    </div>
                </div>

                {/* Documents Section (NEW) */}
                <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
                    <h3 className="font-semibold text-slate-800 mb-4 flex items-center gap-2">
                        <Shield className="w-4 h-4 text-emerald-600" />
                        Documents & Verification
                    </h3>
                    <div className="space-y-6">
                        <DocumentUpload
                            type="photo"
                            label="Vehicle Photo"
                            currentValue={driver?.vehiclePhotoUrl}
                            onUploadSuccess={refreshDriver}
                        />
                        <div className="h-px bg-slate-100" />
                        <DocumentUpload
                            type="papers"
                            label="Vehicle Papers / License"
                            currentValue={driver?.vehiclePapers}
                            onUploadSuccess={refreshDriver}
                        />
                    </div>
                </div>

                {/* Account Actions */}
                <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
                    <h3 className="font-semibold text-slate-800 mb-4">Account</h3>
                    <div className="space-y-3">
                        <Button
                            variant="outline"
                            className="w-full justify-start"
                            onClick={() => setIsEditing(true)}
                            disabled={!!driver?.pendingUpdate}
                        >
                            {driver?.pendingUpdate ? 'Update Pending...' : 'Request Profile Update'}
                        </Button>

                        <Button
                            variant="destructive"
                            onClick={handleLogout}
                            className="w-full justify-start gap-2"
                        >
                            <LogOut className="w-4 h-4" />
                            Sign Out
                        </Button>
                    </div>
                </div>

                {/* Edit Modal */}
                {isEditing && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in">
                        <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg p-6 animate-in zoom-in-95 max-h-[90vh] overflow-y-auto">
                            <h2 className="text-xl font-bold mb-4">Request Profile Update</h2>
                            <p className="text-sm text-slate-500 mb-4">Modify only the fields you want to change.</p>
                            <form onSubmit={handleSubmitUpdate} className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
                                    <input
                                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                                        value={formData.name}
                                        onChange={e => setFormData({ ...formData, name: e.target.value })}
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Phone</label>
                                    <input
                                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                                        value={formData.phone}
                                        onChange={e => setFormData({ ...formData, phone: e.target.value })}
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
                                    <input
                                        type="email"
                                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                                        value={formData.email}
                                        onChange={e => setFormData({ ...formData, email: e.target.value })}
                                    />
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-1">Vehicle Plate</label>
                                        <input
                                            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none uppercase font-mono"
                                            value={formData.plateNumber}
                                            onChange={e => setFormData({ ...formData, plateNumber: e.target.value })}
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-1">Vehicle Type</label>
                                        <select
                                            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                                            value={formData.vehicleType}
                                            onChange={e => setFormData({ ...formData, vehicleType: e.target.value })}
                                        >
                                            <option value="motorcycle">Motorcycle</option>
                                            <option value="car">Car</option>
                                            <option value="van">Van</option>
                                        </select>
                                    </div>
                                </div>
                                <div className="flex gap-2 justify-end pt-4">
                                    <Button type="button" variant="ghost" onClick={() => setIsEditing(false)}>Cancel</Button>
                                    <Button type="submit" disabled={isSubmitting}>
                                        {isSubmitting ? 'Submitting...' : 'Submit Request'}
                                    </Button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
