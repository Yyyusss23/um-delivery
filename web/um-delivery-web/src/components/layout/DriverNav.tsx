'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Package, User, LogOut } from 'lucide-react';
import { useAuth } from '@/components/auth/AuthProvider';
import { cn, getInitials } from '@/lib/utils';

const navItems = [
    { href: '/driver/dashboard', icon: Home, label: 'Home' },
    // { href: '/driver/marketplace', icon: Package, label: 'Marketplace' }, // Removed
    { href: '/driver/orders', icon: Package, label: 'Orders' },
    { href: '/driver/profile', icon: User, label: 'Profile' },
];

export function DriverNav() {
    const pathname = usePathname();
    const { user, logout } = useAuth();

    return (
        <>
            {/* Top Header */}
            <header className="fixed top-0 left-0 right-0 bg-white border-b border-slate-200 z-40 px-4 py-3 shadow-sm">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center">
                            <span className="text-white text-sm font-bold">
                                {getInitials(user?.name || 'Driver')}
                            </span>
                        </div>
                        <div>
                            <div className="text-sm font-medium text-slate-800">{user?.name || 'Driver'}</div>
                            <div className="text-xs text-slate-500">{user?.driverId || 'DR-000'}</div>
                        </div>
                    </div>
                    <button
                        onClick={logout}
                        className="p-2 text-slate-500 hover:text-red-600 transition"
                    >
                        <LogOut className="h-5 w-5" />
                    </button>
                </div>
            </header>

            {/* Bottom Navigation */}
            <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 z-40 px-4 py-2 safe-area-pb shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
                <div className="flex justify-around">
                    {navItems.map((item) => {
                        const isActive = pathname === item.href;
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                className={cn(
                                    'flex flex-col items-center gap-1 px-4 py-2 rounded-xl transition',
                                    isActive
                                        ? 'text-indigo-600'
                                        : 'text-slate-400 hover:text-slate-600'
                                )}
                            >
                                <item.icon className="h-6 w-6" />
                                <span className="text-xs font-medium">{item.label}</span>
                            </Link>
                        );
                    })}
                </div>
            </nav>
        </>
    );
}
