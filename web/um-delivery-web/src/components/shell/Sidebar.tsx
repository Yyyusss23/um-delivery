'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { LayoutDashboard, ShoppingCart, Truck, Map as MapIcon, Navigation } from 'lucide-react';

const links = [
    { href: '/', label: 'Dashboard', icon: LayoutDashboard },
    { href: '/orders', label: 'Orders', icon: ShoppingCart },
    { href: '/dispatch', label: 'Dispatch', icon: Navigation },
    { href: '/riders', label: 'Riders', icon: Truck },
    { href: '/map', label: 'Map', icon: MapIcon },
];

export function Sidebar() {
    const pathname = usePathname();

    return (
        <div className="relative z-50 flex h-screen w-20 flex-col items-center justify-between py-6 transition-all duration-300 hover:w-64 lg:w-64">
            {/* Background Panel */}
            <div className="glass-panel absolute inset-y-2 left-2 right-2 -z-10 rounded-2xl bg-white/70 shadow-xl border-white/50" />

            {/* Logo Area */}
            <div className="flex h-12 w-full items-center justify-center px-6 lg:justify-start">
                <div className="flex items-center space-x-3 overflow-hidden">
                    <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 shadow-lg text-white">
                        <Truck className="h-6 w-6" />
                    </div>
                    <span className="whitespace-nowrap text-xl font-bold tracking-tight text-slate-800 opacity-0 transition-opacity duration-300 group-hover:opacity-100 lg:opacity-100">
                        UM <span className="text-indigo-600">Delivery</span>
                    </span>
                </div>
            </div>

            {/* Navigation */}
            <nav className="flex w-full flex-1 flex-col space-y-2 px-4 py-8">
                {links.map((link) => {
                    const Icon = link.icon;
                    const isActive = pathname === link.href;
                    return (
                        <Link
                            key={link.href}
                            href={link.href}
                            className={cn(
                                "group relative flex items-center rounded-xl px-3 py-3 text-sm font-medium transition-all duration-200 overflow-hidden",
                                isActive
                                    ? "bg-indigo-50 text-indigo-700 shadow-sm ring-1 ring-indigo-100"
                                    : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
                            )}
                        >
                            {isActive && (
                                <div className="absolute left-0 h-full w-1 bg-indigo-500 rounded-r-full" />
                            )}
                            <Icon className={cn("mr-3 h-5 w-5 shrink-0 transition-transform group-hover:scale-110", isActive && "text-indigo-600")} />
                            <span className="whitespace-nowrap opacity-0 transition-opacity duration-300 group-hover:opacity-100 lg:opacity-100">
                                {link.label}
                            </span>
                        </Link>
                    );
                })}
            </nav>

            {/* Footer / Status */}
            <div className="w-full px-6">
                <div className="flex items-center space-x-3 overflow-hidden rounded-xl bg-slate-50 p-3 border border-slate-100 lg:bg-transparent lg:p-0 lg:border-0">
                    <div className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-emerald-500" />
                    <span className="whitespace-nowrap text-xs text-slate-500 opacity-0 transition-opacity duration-300 group-hover:opacity-100 lg:opacity-100">
                        System Online
                    </span>
                </div>
            </div>
        </div>
    );
}
