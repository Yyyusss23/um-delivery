'use client';

import { OrderStatus } from '@/lib/types';
import { cn } from '@/lib/utils';

// ==========================================
// Status Badge
// ==========================================

const STATUS_CONFIG: Record<OrderStatus, { label: string; color: string; bgColor: string }> = {
    [OrderStatus.PENDING]: {
        label: 'PENDING',
        color: 'text-white',
        bgColor: 'bg-status-pending',
    },
    [OrderStatus.ASSIGNED]: {
        label: 'ASSIGNED',
        color: 'text-white',
        bgColor: 'bg-status-assigned',
    },
    [OrderStatus.PICKED_UP]: {
        label: 'PICKED UP',
        color: 'text-white',
        bgColor: 'bg-status-picked-up',
    },
    [OrderStatus.DELIVERING]: {
        label: 'DELIVERING',
        color: 'text-white',
        bgColor: 'bg-status-delivering',
    },
    [OrderStatus.DELIVERED]: {
        label: 'DELIVERED',
        color: 'text-white',
        bgColor: 'bg-status-delivered',
    },
    [OrderStatus.CANCELLED]: {
        label: 'CANCELLED',
        color: 'text-red-700',
        bgColor: 'bg-status-cancelled',
    },
    [OrderStatus.FAILED]: {
        label: 'FAILED',
        color: 'text-white',
        bgColor: 'bg-status-failed',
    },
};

interface StatusBadgeProps {
    status: OrderStatus;
    size?: 'standard' | 'compact';
    pulse?: boolean;
    className?: string;
}

export function StatusBadge({ status, size = 'standard', pulse = false, className }: StatusBadgeProps) {
    const config = STATUS_CONFIG[status];

    const sizeClasses = {
        standard: 'text-xs px-3 py-1',
        compact: 'text-[11px] px-2 py-0.5',
    };

    return (
        <span
            className={cn(
                'inline-flex items-center font-semibold uppercase rounded-badge whitespace-nowrap',
                config.bgColor,
                config.color,
                sizeClasses[size],
                pulse && 'animate-breathe',
                className
            )}
        >
            {config.label}
        </span>
    );
}

// ==========================================
// Priority Badge
// ==========================================

type Priority = 1 | 2 | 3;

const PRIORITY_CONFIG: Record<Priority, { label: string; color: string; bgColor: string }> = {
    1: { label: 'URGENT', color: 'text-white', bgColor: 'bg-priority-urgent' },
    2: { label: 'NORMAL', color: 'text-white', bgColor: 'bg-priority-normal' },
    3: { label: 'LOW', color: 'text-slate-700', bgColor: 'bg-slate-200' },
};

interface PriorityBadgeProps {
    priority: Priority;
    size?: 'standard' | 'compact' | 'icon';
    className?: string;
}

export function PriorityBadge({ priority, size = 'standard', className }: PriorityBadgeProps) {
    const config = PRIORITY_CONFIG[priority];

    if (size === 'icon') {
        // Icon-only for ultra-compact mode
        const icon = priority === 1 ? '⚡' : priority === 3 ? '↓' : null;
        if (!icon) return null;
        return (
            <span className={cn('text-sm', priority === 1 ? 'text-red-500' : 'text-slate-400', className)}>
                {icon}
            </span>
        );
    }

    const sizeClasses = {
        standard: 'text-xs px-2.5 py-0.5',
        compact: 'text-[10px] px-2 py-0.5',
    };

    return (
        <span
            className={cn(
                'inline-flex items-center font-semibold uppercase rounded-badge whitespace-nowrap',
                config.bgColor,
                config.color,
                sizeClasses[size],
                className
            )}
        >
            {config.label}
        </span>
    );
}

// ==========================================
// Info Chip
// ==========================================

export type ChipType = 'age' | 'eta' | 'distance' | 'priority' | 'sla' | 'late' | 'stuck' | 'noSignal';

interface InfoChipProps {
    type: ChipType;
    value: string;
    className?: string;
}

function getChipStyle(type: ChipType, value: string) {
    switch (type) {
        case 'age': {
            // Parse minutes from value like "5m", "23m", "1h+"
            const minutes = parseInt(value);
            if (minutes >= 20) return 'bg-red-100 text-red-700 border border-red-200';
            if (minutes >= 10) return 'bg-amber-100 text-amber-700 border border-amber-200';
            return 'bg-slate-100 text-slate-600';
        }
        case 'sla':
            return 'bg-red-100 text-red-700 border border-red-200 animate-breathe';
        case 'late':
            return 'bg-red-100 text-red-700 border border-red-200';
        case 'stuck':
            return 'bg-amber-100 text-amber-700 border border-amber-200 animate-breathe';
        case 'noSignal':
            return 'bg-amber-100 text-amber-700 border border-amber-200';
        case 'priority':
            return value === 'URGENT'
                ? 'bg-red-100 text-red-700 border border-red-200'
                : 'bg-slate-100 text-slate-600';
        case 'eta':
        case 'distance':
        default:
            return 'bg-slate-100 text-slate-600';
    }
}

function getChipIcon(type: ChipType): string | null {
    switch (type) {
        case 'age': return '⏱';
        case 'eta': return '🕐';
        case 'distance': return '📍';
        case 'sla': return '⚠';
        case 'late': return '🔴';
        case 'stuck': return '❓';
        case 'noSignal': return '📵';
        default: return null;
    }
}

export function InfoChip({ type, value, className }: InfoChipProps) {
    const style = getChipStyle(type, value);
    const icon = getChipIcon(type);

    return (
        <span
            className={cn(
                'inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-badge whitespace-nowrap',
                style,
                className
            )}
        >
            {icon && <span className="text-[10px]">{icon}</span>}
            {value}
        </span>
    );
}

// Overflow chip for when there are too many chips
export function OverflowChip({ count }: { count: number }) {
    return (
        <span className="inline-flex items-center text-[11px] font-medium px-2 py-0.5 rounded-badge bg-slate-200 text-slate-600">
            +{count}
        </span>
    );
}
