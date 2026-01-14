'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
    LayoutDashboard, ShoppingBag, Truck, Navigation, Map,
    LogOut, Menu, X, Palette
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { useAuth } from '@/components/auth/AuthProvider';
import { cn } from '@/lib/utils';

const navItems = [
    { href: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { href: '/orders', icon: ShoppingBag, label: 'Orders' },
    { href: '/riders', icon: Truck, label: 'Riders' },
    { href: '/dispatch', icon: Navigation, label: 'Dispatch' },
    { href: '/map', icon: Map, label: 'Map' },
    { href: '/components', icon: Palette, label: 'Components' },
];

export function AdminSidebar() {
    const pathname = usePathname();
    const { user, logout } = useAuth();
    const [collapsed, setCollapsed] = useState(false);
    const [mobileOpen, setMobileOpen] = useState(false);
    const [isMobile, setIsMobile] = useState(false);

    // Detect mobile
    useEffect(() => {
        const checkMobile = () => {
            setIsMobile(window.innerWidth < 768);
            if (window.innerWidth >= 768) {
                setMobileOpen(false);
            }
        };
        checkMobile();
        window.addEventListener('resize', checkMobile);
        return () => window.removeEventListener('resize', checkMobile);
    }, []);

    // Close mobile menu on route change
    useEffect(() => {
        setMobileOpen(false);
    }, [pathname]);

    const sidebarContent = (
        <>
            {/* Header */}
            <div className="p-4 flex items-center justify-between border-b border-slate-200/50">
                {(!collapsed || mobileOpen) && (
                    <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center">
                            <Navigation className="h-4 w-4 text-white" />
                        </div>
                        <span className="font-bold text-slate-800">UM Delivery</span>
                    </div>
                )}
                {!isMobile && (
                    <button
                        onClick={() => setCollapsed(!collapsed)}
                        className="p-2 hover:bg-slate-100 rounded-lg transition"
                        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                    >
                        {collapsed ? <Menu className="h-5 w-5" /> : <X className="h-5 w-5" />}
                    </button>
                )}
                {isMobile && mobileOpen && (
                    <button
                        onClick={() => setMobileOpen(false)}
                        className="p-2 hover:bg-slate-100 rounded-lg transition"
                        aria-label="Close menu"
                    >
                        <X className="h-5 w-5" />
                    </button>
                )}
            </div>

            {/* Navigation */}
            <nav className="flex-1 py-4">
                <ul className="space-y-1 px-2">
                    {navItems.map((item) => {
                        const isActive = pathname === item.href ||
                            (item.href !== '/dashboard' && pathname.startsWith(item.href));
                        return (
                            <li key={item.href}>
                                <Link
                                    href={item.href}
                                    className={cn(
                                        'flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all',
                                        isActive
                                            ? 'bg-indigo-50 text-indigo-700 font-medium'
                                            : 'text-slate-600 hover:bg-slate-100'
                                    )}
                                >
                                    <item.icon className={cn('h-5 w-5', isActive ? 'text-indigo-600' : 'text-slate-400')} />
                                    {(!collapsed || mobileOpen) && <span>{item.label}</span>}
                                </Link>
                            </li>
                        );
                    })}
                </ul>
            </nav>

            {/* User */}
            <div className="p-4 border-t border-slate-200/50">
                {(!collapsed || mobileOpen) && user && (
                    <div className="mb-3">
                        <div className="text-sm font-medium text-slate-800">{user.name}</div>
                        <div className="text-xs text-slate-500 capitalize">{user.role}</div>
                    </div>
                )}
                <button
                    onClick={logout}
                    className="flex items-center gap-2 text-slate-500 hover:text-red-600 transition w-full"
                >
                    <LogOut className="h-5 w-5" />
                    {(!collapsed || mobileOpen) && <span>Logout</span>}
                </button>
            </div>
        </>
    );

    return (
        <>
            {/* Mobile hamburger button */}
            {isMobile && !mobileOpen && (
                <button
                    onClick={() => setMobileOpen(true)}
                    className="fixed top-4 left-4 z-50 p-2 bg-white rounded-lg shadow-lg hover:bg-slate-50 transition md:hidden"
                    aria-label="Open menu"
                >
                    <Menu className="h-6 w-6 text-slate-700" />
                </button>
            )}

            {/* Mobile overlay backdrop */}
            {isMobile && mobileOpen && (
                <div
                    className="fixed inset-0 bg-black/50 z-40 md:hidden"
                    onClick={() => setMobileOpen(false)}
                />
            )}

            {/* Sidebar */}
            <aside
                className={cn(
                    'fixed left-0 top-0 h-screen glass-panel flex flex-col transition-all duration-300',
                    // Desktop
                    'md:z-40',
                    collapsed ? 'md:w-16' : 'md:w-64',
                    // Mobile
                    'z-50',
                    isMobile && !mobileOpen && '-translate-x-full',
                    isMobile && mobileOpen && 'translate-x-0 w-72',
                    !isMobile && 'translate-x-0'
                )}
            >
                {sidebarContent}
            </aside>
        </>
    );
}

// Export mobile menu button for use in pages
export function MobileMenuButton({ onClick }: { onClick: () => void }) {
    return (
        <button
            onClick={onClick}
            className="p-2 hover:bg-slate-100 rounded-lg transition md:hidden"
            aria-label="Open menu"
        >
            <Menu className="h-6 w-6 text-slate-700" />
        </button>
    );
}

