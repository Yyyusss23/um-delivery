'use client';

import { OrderStatus, OrderTimeline as TimelineEntry } from '@/lib/types';
import { cn, formatTime } from '@/lib/utils';
import { Check, Circle, Clock, MapPin, Package, Truck, X, AlertTriangle } from 'lucide-react';

// ==========================================
// Timeline Item Component
// ==========================================

const STATUS_ICON_MAP: Record<OrderStatus, React.ComponentType<{ className?: string }>> = {
    [OrderStatus.PENDING]: Clock,
    [OrderStatus.ASSIGNED]: Package,
    [OrderStatus.PICKED_UP]: Package,
    [OrderStatus.DELIVERING]: Truck,
    [OrderStatus.DELIVERED]: Check,
    [OrderStatus.CANCELLED]: X,
    [OrderStatus.FAILED]: AlertTriangle,
};

const STATUS_COLOR_MAP: Record<OrderStatus, { bg: string; icon: string; line: string }> = {
    [OrderStatus.PENDING]: { bg: 'bg-amber-100', icon: 'text-amber-600', line: 'bg-amber-300' },
    [OrderStatus.ASSIGNED]: { bg: 'bg-blue-100', icon: 'text-blue-600', line: 'bg-blue-300' },
    [OrderStatus.PICKED_UP]: { bg: 'bg-indigo-100', icon: 'text-indigo-600', line: 'bg-indigo-300' },
    [OrderStatus.DELIVERING]: { bg: 'bg-purple-100', icon: 'text-purple-600', line: 'bg-purple-300' },
    [OrderStatus.DELIVERED]: { bg: 'bg-emerald-100', icon: 'text-emerald-600', line: 'bg-emerald-300' },
    [OrderStatus.CANCELLED]: { bg: 'bg-red-100', icon: 'text-red-500', line: 'bg-red-300' },
    [OrderStatus.FAILED]: { bg: 'bg-red-100', icon: 'text-red-600', line: 'bg-red-300' },
};

const STATUS_LABELS: Record<OrderStatus, string> = {
    [OrderStatus.PENDING]: 'Order Created',
    [OrderStatus.ASSIGNED]: 'Assigned to Driver',
    [OrderStatus.PICKED_UP]: 'Picked Up',
    [OrderStatus.DELIVERING]: 'Delivering',
    [OrderStatus.DELIVERED]: 'Delivered',
    [OrderStatus.CANCELLED]: 'Cancelled',
    [OrderStatus.FAILED]: 'Delivery Failed',
};

interface TimelineItemProps {
    entry: TimelineEntry;
    state: 'complete' | 'current' | 'future';
    isLast?: boolean;
    className?: string;
}

export function TimelineItem({ entry, state, isLast = false, className }: TimelineItemProps) {
    const IconComponent = STATUS_ICON_MAP[entry.status];
    const colors = STATUS_COLOR_MAP[entry.status];

    return (
        <div className={cn('relative flex gap-4', className)}>
            {/* Icon and line */}
            <div className="flex flex-col items-center">
                {/* Icon circle */}
                <div className={cn(
                    'w-10 h-10 rounded-full flex items-center justify-center z-10',
                    state === 'complete' && colors.bg,
                    state === 'current' && `${colors.bg} ring-4 ring-offset-2 ring-${colors.bg.replace('bg-', '')}`,
                    state === 'future' && 'bg-slate-100 border-2 border-dashed border-slate-300'
                )}>
                    {state === 'future' ? (
                        <Circle className="h-4 w-4 text-slate-400" />
                    ) : (
                        <IconComponent className={cn('h-5 w-5', colors.icon)} />
                    )}
                </div>

                {/* Connecting line */}
                {!isLast && (
                    <div className={cn(
                        'w-0.5 flex-1 min-h-[40px]',
                        state === 'future' ? 'bg-slate-200' : colors.line
                    )} />
                )}
            </div>

            {/* Content */}
            <div className={cn('flex-1 pb-6', isLast && 'pb-0')}>
                <div className="flex items-center justify-between">
                    <span className={cn(
                        'font-semibold',
                        state === 'future' ? 'text-slate-400' : 'text-slate-900'
                    )}>
                        {STATUS_LABELS[entry.status]}
                    </span>
                    {entry.timestamp && state !== 'future' && (
                        <span className="text-sm text-slate-500">
                            {formatTime(entry.timestamp)}
                        </span>
                    )}
                </div>

                {/* Actor */}
                {entry.actor && state !== 'future' && (
                    <div className="text-sm text-slate-600 mt-0.5">
                        → {entry.actor}
                    </div>
                )}

                {/* Note */}
                {entry.note && state !== 'future' && (
                    <div className="text-sm text-slate-500 mt-1 italic">
                        {entry.note}
                    </div>
                )}
            </div>
        </div>
    );
}

// ==========================================
// Order Timeline Component
// ==========================================

interface OrderTimelineProps {
    timeline: TimelineEntry[];
    currentStatus: OrderStatus;
    className?: string;
}

// Expected order of statuses for a normal delivery
const NORMAL_FLOW: OrderStatus[] = [
    OrderStatus.PENDING,
    OrderStatus.ASSIGNED,
    OrderStatus.PICKED_UP,
    OrderStatus.DELIVERING,
    OrderStatus.DELIVERED,
];

export function OrderTimeline({ timeline, currentStatus, className }: OrderTimelineProps) {
    // Build complete timeline with future states for normal flow
    const currentIndex = NORMAL_FLOW.indexOf(currentStatus);

    // Create a map of existing timeline entries
    const timelineData = timeline || [];
    const timelineMap = new Map(timelineData.map(t => [t.status, t]));

    // Build display timeline
    const displayTimeline: { entry: TimelineEntry; state: 'complete' | 'current' | 'future' }[] = [];

    // Add actual timeline entries
    for (const entry of timelineData) {
        const idx = NORMAL_FLOW.indexOf(entry.status);
        if (entry.status === currentStatus) {
            displayTimeline.push({ entry, state: 'current' });
        } else if (idx < currentIndex || entry.status === OrderStatus.CANCELLED || entry.status === OrderStatus.FAILED) {
            displayTimeline.push({ entry, state: 'complete' });
        }
    }

    // Add future states (only for normal flow, not cancelled/failed)
    if (currentStatus !== OrderStatus.CANCELLED && currentStatus !== OrderStatus.FAILED && currentStatus !== OrderStatus.DELIVERED) {
        for (let i = currentIndex + 1; i < NORMAL_FLOW.length; i++) {
            displayTimeline.push({
                entry: { status: NORMAL_FLOW[i], timestamp: '' },
                state: 'future',
            });
        }
    }

    // Sort by expected flow order
    displayTimeline.sort((a, b) => {
        const aIdx = NORMAL_FLOW.indexOf(a.entry.status);
        const bIdx = NORMAL_FLOW.indexOf(b.entry.status);
        // Put cancelled/failed at the end
        if (aIdx === -1) return 1;
        if (bIdx === -1) return -1;
        return aIdx - bIdx;
    });

    return (
        <div className={cn('', className)}>
            {displayTimeline.map((item, index) => (
                <TimelineItem
                    key={item.entry.status}
                    entry={item.entry}
                    state={item.state}
                    isLast={index === displayTimeline.length - 1}
                />
            ))}
        </div>
    );
}
