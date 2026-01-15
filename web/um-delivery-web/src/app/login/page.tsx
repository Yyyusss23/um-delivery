'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Navigation, Mail, Key, User, Truck, GraduationCap } from 'lucide-react';
import { useAuth } from '@/components/auth/AuthProvider';
import { Button } from '@/components/ui/button';
import { UserRole } from '@/lib/types';
import { toast } from '@/lib/hooks';

type RoleTab = 'admin' | 'driver' | 'student';

const roleConfig: Record<RoleTab, {
    icon: typeof User;
    label: string;
    emailPlaceholder: string;
    passwordLabel: string;
    redirect: string;
}> = {
    admin: {
        icon: User,
        label: 'Admin',
        emailPlaceholder: 'admin@um.edu.my',
        passwordLabel: 'Password',
        redirect: '/',
    },
    driver: {
        icon: Truck,
        label: 'Driver',
        emailPlaceholder: 'DR-001 or driver@example.com',
        passwordLabel: 'PIN / Password',
        redirect: '/driver/dashboard',
    },
    student: {
        icon: GraduationCap,
        label: 'Sender',
        emailPlaceholder: 'sender@siswa.um.edu.my',
        passwordLabel: 'Password',
        redirect: '/sender/orders',
    },
};

export default function LoginPage() {
    const router = useRouter();
    const { login, isLoading } = useAuth();
    const [activeRole, setActiveRole] = useState<RoleTab>('admin');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        try {
            const success = await login(activeRole as UserRole, {
                email: activeRole !== 'driver' ? email.trim() : undefined,
                code: activeRole === 'driver' ? email.trim() : undefined,
                password: password,
            });

            if (success) {
                toast.success(`Welcome back!`);
                router.push(roleConfig[activeRole].redirect);
            } else {
                setError('Invalid credentials. Please try again.');
            }
        } catch (err: any) {
            console.error(err);
            setError(err.message || 'Login failed. Please try again.');
        }
    };

    const config = roleConfig[activeRole];

    return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-50 via-white to-emerald-50 p-4">
            <div className="w-full max-w-md">
                {/* Logo */}
                <div className="text-center mb-8">
                    <div className="w-16 h-16 rounded-2xl bg-indigo-600 flex items-center justify-center mx-auto mb-4 shadow-lg shadow-indigo-500/30">
                        <Navigation className="h-8 w-8 text-white" />
                    </div>
                    <h1 className="text-2xl font-bold text-slate-800">UM Delivery</h1>
                    <p className="text-slate-500 mt-1">Campus Delivery System</p>
                </div>

                {/* Login Card */}
                <div className="glass-card rounded-2xl p-6">
                    {/* Role Tabs */}
                    <div className="flex gap-2 p-1 bg-slate-100 rounded-xl mb-6">
                        {(Object.keys(roleConfig) as RoleTab[]).map((role) => {
                            const Icon = roleConfig[role].icon;
                            return (
                                <button
                                    key={role}
                                    onClick={() => {
                                        setActiveRole(role);
                                        setEmail('');
                                        setPassword('');
                                        setError('');
                                    }}
                                    className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium transition ${activeRole === role
                                        ? 'bg-white text-indigo-700 shadow-sm'
                                        : 'text-slate-500 hover:text-slate-700'
                                        }`}
                                >
                                    <Icon className="h-4 w-4" />
                                    {roleConfig[role].label}
                                </button>
                            );
                        })}
                    </div>

                    {/* Form */}
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1.5">
                                {activeRole === 'driver' ? 'Email or Driver ID' : 'Email'}
                            </label>
                            <div className="relative">
                                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                                <input
                                    type={activeRole === 'driver' ? 'text' : 'email'}
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder={config.emailPlaceholder}
                                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                                    required
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1.5">
                                {config.passwordLabel}
                            </label>
                            <div className="relative">
                                <Key className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                                <input
                                    type="password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="••••••••"
                                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                                    required
                                />
                            </div>
                        </div>

                        {error && (
                            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600">
                                {error}
                            </div>
                        )}

                        <Button
                            type="submit"
                            disabled={isLoading}
                            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-2.5"
                        >
                            {isLoading ? 'Signing in...' : 'Sign In'}
                        </Button>
                    </form>

                    {/* Demo Hint */}
                    <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-lg">
                        <p className="text-xs text-amber-700">
                            <strong>Demo Mode:</strong> Any credentials will work. Select a role and click Sign In.
                        </p>
                    </div>

                    {/* Driver Registration Link */}
                    {activeRole === 'driver' && (
                        <div className="mt-4 text-center">
                            <p className="text-sm text-slate-600">
                                New driver?{' '}
                                <span
                                    onClick={() => router.push('/driver/apply')}
                                    className="text-indigo-600 font-semibold cursor-pointer hover:underline"
                                >
                                    Become a Driver
                                </span>
                            </p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
