'use client';

import { Rider, RiderStatus } from '@/lib/types';
import { cn } from '@/lib/utils';
import { InfoChip } from '@/components/ui/Badges';
import { MapPin, Phone, User } from 'lucide-react';

// ==========================================
// Rider Status Badge
// ==========================================

const RIDER_STATUS_CONFIG: Record<RiderStatus, { label: string; bgColor: string; textColor: string }> = {
    available: { label: 'Available', bgColor: 'bg-emerald-100', textColor: 'text-emerald-700' },
    delivering: { label: 'Delivering', bgColor: 'bg-blue-100', textColor: 'text-blue-700' },
    offline: { label: 'Offline', bgColor: 'bg-slate-200', textColor: 'text-slate-500' },
};

interface RiderStatusBadgeProps {
    status: RiderStatus;
    className?: string;
}

export function RiderStatusBadge({ status, className }: RiderStatusBadgeProps) {
    const config = RIDER_STATUS_CONFIG[status];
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
// Rider Card Component
// ==========================================

interface RiderCardProps {
    rider: Rider;
    selected?: boolean;
    onClick?: () => void;
    showDistance?: string;
    showNoSignal?: boolean;
    className?: string;
}

export function RiderCard({
    rider,
    selected = false,
    onClick,
    showDistance,
    showNoSignal = false,
    className,
}: RiderCardProps) {
    const isOffline = rider.status === 'offline';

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
                        rider.status === 'available' && 'bg-emerald-500',
                        rider.status === 'delivering' && 'bg-blue-500',
                        rider.status === 'offline' && 'bg-slate-400'
                    )}>
                        {rider.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                        <div className="font-semibold text-slate-900 truncate">{rider.name}</div>
                        <div className="text-xs text-slate-500">{rider.riderCode}</div>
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
                    <RiderStatusBadge status={rider.status} />
                </div>
            </div>

            {/* Location */}
            {rider.currentLocation && !isOffline && (
                <div className="flex items-center gap-1.5 text-sm text-slate-600 mt-3">
                    <MapPin className="h-3.5 w-3.5 text-slate-400" />
                    <span>{rider.currentLocation}</span>
                </div>
            )}

            {/* Footer: deliveries count + active order */}
            <div className="flex items-center justify-between text-xs text-slate-500 mt-3">
                <span>Today: {rider.todayDeliveries} deliveries</span>
                {rider.status === 'delivering' && rider.activeOrderId && (
                    <span className="font-medium text-blue-600">
                        On delivery: {rider.activeOrderId}
                    </span>
                )}
            </div>

            {/* Phone - only show if available and rider is available */}
            {rider.phone && rider.status !== 'offline' && (
                <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-2">
                    <Phone className="h-3 w-3" />
                    <span>{rider.phone}</span>
                </div>
            )}
        </div>
    );
}

// ==========================================
// Rider Card List
// ==========================================

interface RiderCardListProps {
    riders: Rider[];
    selectedId?: string;
    onSelect?: (rider: Rider) => void;
    getDistance?: (rider: Rider) => string | undefined;
    className?: string;
}

export function RiderCardList({
    riders,
    selectedId,
    onSelect,
    getDistance,
    className,
}: RiderCardListProps) {
    // Sort: available first, then delivering, then offline
    const sorted = [...riders].sort((a, b) => {
        const order: Record<RiderStatus, number> = { available: 0, delivering: 1, offline: 2 };
        return order[a.status] - order[b.status];
    });

    return (
        <div className={cn('flex flex-col gap-3', className)}>
            {sorted.map((rider) => (
                <RiderCard
                    key={rider.id}
                    rider={rider}
                    selected={rider.id === selectedId}
                    onClick={onSelect ? () => onSelect(rider) : undefined}
                    showDistance={getDistance?.(rider)}
                />
            ))}
        </div>
    );
}
