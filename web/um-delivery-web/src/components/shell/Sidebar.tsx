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
        <div className="flex h-screen w-64 flex-col border-r bg-gray-900 text-white">
            <div className="flex h-16 items-center border-b border-gray-800 px-6">
                <span className="text-xl font-bold text-yellow-500">UM Delivery</span>
            </div>
            <nav className="flex-1 space-y-1 px-3 py-4">
                {links.map((link) => {
                    const Icon = link.icon;
                    const isActive = pathname === link.href;
                    return (
                        <Link
                            key={link.href}
                            href={link.href}
                            className={cn(
                                "group flex items-center rounded-md px-3 py-2 text-sm font-medium transition-colors",
                                isActive
                                    ? "bg-gray-800 text-white"
                                    : "text-gray-400 hover:bg-gray-800 hover:text-white"
                            )}
                        >
                            <Icon className={cn("mr-3 h-5 w-5 flex-shrink-0", isActive ? "text-yellow-500" : "text-gray-500 group-hover:text-gray-300")} />
                            {link.label}
                        </Link>
                    );
                })}
            </nav>
            <div className="border-t border-gray-800 p-4">
                <p className="text-xs text-gray-500">v1.0.0 • Connected to Core</p>
            </div>
        </div>
    );
}
