'use client';

import { Driver, DriverStatus } from '@/lib/types';
import { cn } from '@/lib/utils';
import { InfoChip } from '@/components/ui/Badges';
import { MapPin, Phone } from 'lucide-react';

// ==========================================
// Driver Status Badge
// ==========================================

const DRIVER_STATUS_CONFIG: Record<DriverStatus, { label: string; bgColor: string; textColor: string }> = {
    available: { label: 'Available', bgColor: 'bg-emerald-100', textColor: 'text-emerald-700' },
    delivering: { label: 'Delivering', bgColor: 'bg-blue-100', textColor: 'text-blue-700' },
    offline: { label: 'Offline', bgColor: 'bg-slate-200', textColor: 'text-slate-500' },
};

interface DriverStatusBadgeProps {
    status: DriverStatus;
    className?: string;
}

export function DriverStatusBadge({ status, className }: DriverStatusBadgeProps) {
    const config = DRIVER_STATUS_CONFIG[status] || DRIVER_STATUS_CONFIG.offline;
    return (
        <span
            className={cn(
                'inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-badge',
                config.bgColor,
                config.textColor,
                className
            )}
        >
            <span className={cn(
                'w-2 h-2 rounded-full',
                status === 'available' && 'bg-emerald-500',
                status === 'delivering' && 'bg-blue-500',
                status === 'offline' && 'bg-slate-400'
            )} />
            {config.label}
        </span>
    );
}

// ==========================================
// Driver Card Component
// ==========================================

interface DriverCardProps {
    driver: Driver;
    selected?: boolean;
    onClick?: () => void;
    showDistance?: string;
    showNoSignal?: boolean;
    className?: string;
}

export function DriverCard({
    driver,
    selected = false,
    onClick,
    showDistance,
    showNoSignal = false,
    className,
}: DriverCardProps) {
    const isOffline = driver.status === 'offline';

    return (
        <div
            onClick={onClick}
            className={cn(
                'bg-white rounded-card border border-slate-200 p-4 transition-all duration-150',
                onClick && 'cursor-pointer hover:-translate-y-0.5 hover:shadow-md',
                selected && 'ring-2 ring-primary border-primary',
                isOffline && 'opacity-60',
                className
            )}
        >
            {/* Header */}
            <div className="flex items-start justify-between gap-3">
                {/* Avatar and name */}
                <div className="flex items-center gap-3 min-w-0">
                    <div className={cn(
                        'w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold text-sm',
                        driver.status === 'available' && 'bg-emerald-500',
                        driver.status === 'delivering' && 'bg-blue-500',
                        driver.status === 'offline' && 'bg-slate-400'
                    )}>
                        {(driver.name?.charAt(0) || '?').toUpperCase()}
                    </div>
                    <div className="min-w-0">
                        <div className="font-semibold text-slate-900 truncate">{driver.name}</div>
                        <div className="text-xs text-slate-500">{driver.driverCode}</div>
                    </div>
                </div>

                {/* Status and chips */}
                <div className="flex items-center gap-2 flex-shrink-0">
                    {showNoSignal && (
                        <InfoChip type="noSignal" value="NO SIGNAL" />
                    )}
                    {showDistance && (
                        <InfoChip type="distance" value={showDistance} />
                    )}
                    <DriverStatusBadge status={driver.status} />
                </div>
            </div>

            {/* Location */}
            {driver.currentLocation && !isOffline && (
                <div className="flex items-center gap-1.5 text-sm text-slate-600 mt-3">
                    <MapPin className="h-3.5 w-3.5 text-slate-400" />
                    <span>{driver.currentLocation}</span>
                </div>
            )}

            {/* Footer: deliveries count + active order */}
            <div className="flex items-center justify-between text-xs text-slate-500 mt-3">
                <span>Today: {driver.todayDeliveries} deliveries</span>
                {driver.status === 'delivering' && driver.activeOrderId && (
                    <span className="font-medium text-blue-600">
                        On delivery: {driver.activeOrderId}
                    </span>
                )}
            </div>

            {/* Vehicle Info */}
            {(driver.vehicleType || driver.maxCapacity) && (
                <div className="flex items-center gap-2 text-xs text-slate-400 mt-1">
                    {driver.vehicleType && <span>{driver.vehicleType}</span>}
                    {driver.maxCapacity && <span>Max: {driver.maxCapacity}</span>}
                </div>
            )}

            {/* Phone - only show if available and driver is available */}
            {driver.phone && driver.status !== 'offline' && (
                <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-2">
                    <Phone className="h-3 w-3" />
                    <span>{driver.phone}</span>
                </div>
            )}
        </div>
    );
}

// ==========================================
// Driver Card List
// ==========================================

interface DriverCardListProps {
    drivers: Driver[];
    selectedId?: string;
    onSelect?: (driver: Driver) => void;
    getDistance?: (driver: Driver) => string | undefined;
    className?: string;
}

export function DriverCardList({
    drivers,
    selectedId,
    onSelect,
    getDistance,
    className,
}: DriverCardListProps) {
    // Sort: available first, then delivering, then offline
    const sorted = [...drivers].sort((a, b) => {
        const order: Record<DriverStatus, number> = { available: 0, delivering: 1, offline: 2 };
        return order[a.status] - order[b.status];
    });

    return (
        <div className={cn('flex flex-col gap-3', className)}>
            {sorted.map((driver) => (
                <DriverCard
                    key={driver.id}
                    driver={driver}
                    selected={driver.id === selectedId}
                    onClick={onSelect ? () => onSelect(driver) : undefined}
                    showDistance={getDistance?.(driver)}
                />
            ))}
        </div>
    );
}
