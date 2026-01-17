'use client';

import { Order, OrderStatus } from '@/lib/types';
import { cn, formatRelativeTime, formatAgeChip, getEscalationState, getOrderAgeMinutes } from '@/lib/utils';
import { StatusBadge, PriorityBadge, InfoChip, OverflowChip } from '@/components/ui/Badges';
import { MapPin, Clock, User } from 'lucide-react';

// ==========================================
// Density Mode Types
// ==========================================

export type DensityMode = 'comfortable' | 'compact' | 'ultra-compact';

// ==========================================
// Order Card Component
// ==========================================

interface OrderCardProps {
    order: Order;
    density?: DensityMode;
    selected?: boolean;
    onClick?: () => void;
    onCancel?: () => void;
    showActions?: boolean;
    className?: string;
}

export function OrderCard({
    order,
    density = 'comfortable',
    selected = false,
    onClick,
    onCancel,
    showActions = true,
    className,
}: OrderCardProps) {
    const safeOrderTime = order.orderTime || new Date().toISOString();

    const escalation = getEscalationState({
        orderTime: safeOrderTime,
        status: order.status,
        assignedTime: order.assignedTime,
        estimatedDelivery: order.estimatedDelivery,
    });

    const ageMinutes = getOrderAgeMinutes(safeOrderTime);
    const isUrgent = order.priority === 1;

    // Height classes per density
    const heightClasses: Record<DensityMode, string> = {
        'comfortable': 'min-h-[96px]',
        'compact': 'min-h-[72px]',
        'ultra-compact': 'min-h-[56px]',
    };

    // Padding classes per density
    const paddingClasses: Record<DensityMode, string> = {
        'comfortable': 'p-4',
        'compact': 'p-3',
        'ultra-compact': 'px-3 py-2',
    };

    // Escalation border classes
    const escalationBorderClasses: Record<string, string> = {
        normal: '',
        aging: 'border-l-4 border-l-amber-500',
        late: 'border-l-4 border-l-red-500',
        stuck: 'border-l-4 border-l-amber-500',
        slaBreach: 'border-l-4 border-l-red-500 bg-red-50/50',
    };

    // Build chips array
    const chips: { type: 'age' | 'eta' | 'distance' | 'sla' | 'late' | 'stuck'; value: string }[] = [];

    // Age chip for pending orders
    if (order.status === OrderStatus.PENDING && ageMinutes > 0) {
        chips.push({ type: 'age', value: formatAgeChip(safeOrderTime) });
    }

    // ETA chip for delivering orders
    if (order.status === OrderStatus.DELIVERING && order.estimatedDelivery) {
        const etaDate = new Date(order.estimatedDelivery);
        const now = new Date();
        const diffMins = Math.ceil((etaDate.getTime() - now.getTime()) / 60000);
        chips.push({ type: 'eta', value: `~${Math.max(0, diffMins)} min` });
    }

    // Escalation chips
    if (escalation === 'late') chips.push({ type: 'late', value: 'LATE' });
    if (escalation === 'stuck') chips.push({ type: 'stuck', value: 'STUCK?' });
    if (escalation === 'slaBreach') chips.push({ type: 'sla', value: 'SLA BREACH' });

    // Limit chips
    const visibleChips = chips.slice(0, 3);
    const overflowCount = chips.length - 3;

    return (
        <div
            onClick={onClick}
            className={cn(
                'bg-white rounded-card border border-slate-200 transition-all duration-150',
                heightClasses[density],
                paddingClasses[density],
                escalationBorderClasses[escalation],
                onClick && 'cursor-pointer hover:-translate-y-0.5 hover:shadow-md',
                selected && 'ring-2 ring-primary border-primary',
                className
            )}
        >
            {/* Header Row */}
            <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                    {/* Priority badge - show based on density */}
                    {isUrgent && (
                        <PriorityBadge
                            priority={1}
                            size={density === 'ultra-compact' ? 'icon' : density === 'compact' ? 'compact' : 'standard'}
                        />
                    )}

                    {/* Order code */}
                    <span className={cn(
                        'font-semibold text-slate-900',
                        density === 'ultra-compact' ? 'text-sm' : 'text-base'
                    )}>
                        {order.orderCode}
                    </span>
                </div>

                <div className="flex items-center gap-2">
                    {/* Chips - only show in comfortable/compact */}
                    {density !== 'ultra-compact' && (
                        <div className="hidden sm:flex items-center gap-1">
                            {visibleChips.map((chip, i) => (
                                <InfoChip key={i} type={chip.type} value={chip.value} />
                            ))}
                            {overflowCount > 0 && <OverflowChip count={overflowCount} />}
                        </div>
                    )}

                    {/* Status badge */}
                    <StatusBadge
                        status={order.status}
                        size={density === 'comfortable' ? 'standard' : 'compact'}
                        pulse={escalation === 'slaBreach' || escalation === 'stuck'}
                    />
                </div>
            </div>

            {/* Customer name - hide in ultra-compact */}
            {density !== 'ultra-compact' && (
                <div className={cn(
                    'text-slate-600 truncate',
                    density === 'compact' ? 'text-sm mt-1' : 'text-sm mt-1.5'
                )}>
                    {order.studentName}
                </div>
            )}

            {/* Route */}
            <div className={cn(
                'flex items-center gap-1 text-slate-700',
                density === 'ultra-compact' ? 'text-xs mt-1' : 'text-sm mt-2'
            )}>
                <MapPin className="h-3.5 w-3.5 text-emerald-500 flex-shrink-0" />
                <span className="truncate">
                    {density === 'ultra-compact'
                        ? `${order.pickupLocationCode} → ${order.deliveryLocationCode}`
                        : density === 'compact'
                            ? `${order.pickupLocation.substring(0, 15)}... → ${order.deliveryLocation.substring(0, 15)}...`
                            : `${order.pickupLocation} → ${order.deliveryLocation}`
                    }
                </span>
            </div>

            {/* Footer - timestamp and driver - hide in ultra-compact */}
            {density !== 'ultra-compact' && (
                <div className={cn(
                    'flex items-center justify-between text-slate-500',
                    density === 'compact' ? 'text-xs mt-2' : 'text-xs mt-3'
                )}>
                    {/* Timestamp - hide in compact */}
                    {density === 'comfortable' && (
                        <div className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            <span>{formatRelativeTime(safeOrderTime)}</span>
                        </div>
                    )}
                    {density === 'compact' && (
                        <span>{formatRelativeTime(safeOrderTime)}</span>
                    )}

                    {/* Driver info */}
                    {order.assignedDriver && (
                        <div className="flex items-center gap-1">
                            <User className="h-3 w-3" />
                            <span>Driver: {order.assignedDriver}</span>
                        </div>
                    )}

                    {/* Cancel action */}
                    {showActions && (order.status === OrderStatus.PENDING || order.status === OrderStatus.ASSIGNED) && onCancel && (
                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                onCancel();
                            }}
                            className="text-red-500 hover:text-red-700 font-medium"
                        >
                            Cancel
                        </button>
                    )}
                </div>
            )}
        </div>
    );
}

// ==========================================
// Order Card List with Density Control
// ==========================================

interface OrderCardListProps {
    orders: Order[];
    density?: DensityMode;
    selectedId?: string;
    onSelect?: (order: Order) => void;
    onCancel?: (order: Order) => void;
    showActions?: boolean;
    className?: string;
}

export function OrderCardList({
    orders,
    density = 'comfortable',
    selectedId,
    onSelect,
    onCancel,
    showActions = true,
    className,
}: OrderCardListProps) {
    const gapClasses: Record<DensityMode, string> = {
        'comfortable': 'gap-4',
        'compact': 'gap-3',
        'ultra-compact': 'gap-2',
    };

    return (
        <div className={cn('flex flex-col', gapClasses[density], className)}>
            {orders.map((order) => (
                <OrderCard
                    key={order.id}
                    order={order}
                    density={density}
                    selected={order.id === selectedId}
                    onClick={onSelect ? () => onSelect(order) : undefined}
                    onCancel={onCancel ? () => onCancel(order) : undefined}
                    showActions={showActions}
                />
            ))}
        </div>
    );
}
