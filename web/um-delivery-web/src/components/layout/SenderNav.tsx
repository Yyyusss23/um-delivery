'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Plus, Package, User, LogOut, Navigation } from 'lucide-react';
import { useAuth } from '@/components/auth/AuthProvider';
import { cn } from '@/lib/utils';

const navItems = [
    { href: '/sender/orders', icon: Package, label: 'My Orders' },
    { href: '/sender/orders/new', icon: Plus, label: 'New Order' },
];

export function SenderNav() {
    const pathname = usePathname();
    const { user, logout } = useAuth();

    return (
        <header className="fixed top-0 left-0 right-0 bg-white border-b border-slate-200 shadow-sm z-40">
            <div className="max-w-4xl mx-auto px-4 py-3">
                <div className="flex items-center justify-between">
                    {/* Logo */}
                    <Link href="/sender/orders" className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center">
                            <Navigation className="h-4 w-4 text-white" />
                        </div>
                        <span className="font-bold text-slate-800">UM Delivery</span>
                    </Link>

                    {/* Navigation */}
                    <nav className="flex items-center gap-1">
                        {navItems.map((item) => {
                            const isActive = pathname === item.href;
                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    className={cn(
                                        'flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition',
                                        isActive
                                            ? 'bg-indigo-50 text-indigo-700'
                                            : 'text-slate-600 hover:bg-slate-100'
                                    )}
                                >
                                    <item.icon className="h-4 w-4" />
                                    <span className="hidden sm:inline">{item.label}</span>
                                </Link>
                            );
                        })}
                    </nav>

                    {/* User */}
                    <div className="flex items-center gap-3">
                        <div className="hidden sm:block text-right">
                            <div className="text-sm font-medium text-slate-800">{user?.name}</div>
                            <div className="text-xs text-slate-500">{user?.studentId}</div>
                        </div>
                        <button
                            onClick={logout}
                            className="p-2 text-slate-500 hover:text-red-600 transition"
                        >
                            <LogOut className="h-5 w-5" />
                        </button>
                    </div>
                </div>
            </div>
        </header>
    );
}
