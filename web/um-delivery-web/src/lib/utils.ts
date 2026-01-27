import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

// Time formatting utilities
export function formatRelativeTime(isoDate: string): string {
    const date = new Date(isoDate);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}

export function formatAgeChip(isoDate: string): string {
    const date = new Date(isoDate);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);

    if (diffMins < 60) return `${diffMins}m`;
    if (diffMins < 1440) return `${Math.floor(diffMins / 60)}h`;
    return '1d+';
}

export function formatTime(isoDate: string): string {
    return new Date(isoDate).toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
    });
}

export function formatDateTime(isoDate: string): string {
    return new Date(isoDate).toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
    });
}

// Order age in minutes
export function getOrderAgeMinutes(orderTime: string): number {
    const date = new Date(orderTime);
    const now = new Date();
    return Math.floor((now.getTime() - date.getTime()) / 60000);
}

// Check escalation states
export function getEscalationState(order: { orderTime: string; status: string; assignedTime?: string; estimatedDelivery?: string }):
    'normal' | 'aging' | 'late' | 'stuck' | 'slaBreach' {
    const ageMinutes = getOrderAgeMinutes(order.orderTime);

    // SLA breach check (example: 30 min for normal orders)
    if (ageMinutes > 30 && order.status !== 'delivered' && order.status !== 'cancelled') {
        return 'slaBreach';
    }

    // Stuck check: assigned but no status change for 15+ min
    if (order.status === 'assigned' && order.assignedTime) {
        const assignedAgeMinutes = getOrderAgeMinutes(order.assignedTime);
        if (assignedAgeMinutes > 15) {
            return 'stuck';
        }
    }

    // Late check: delivering past ETA
    if (order.status === 'delivering' && order.estimatedDelivery) {
        const etaDate = new Date(order.estimatedDelivery);
        const now = new Date();
        if (now.getTime() > etaDate.getTime() + 10 * 60000) { // 10 min past ETA
            return 'late';
        }
    }

    // Aging check: pending for 10+ min
    if (order.status === 'pending' && ageMinutes > 10) {
        return 'aging';
    }

    return 'normal';
}

export function formatCurrency(amount: number): string {
    return new Intl.NumberFormat('en-MY', {
        style: 'currency',
        currency: 'MYR',
    }).format(amount);
}

// Safe name initials
export function getInitials(name: unknown): string {
    if (!name) return '?';
    const str = String(name).trim();
    if (str.length === 0) return '?';
    return str.slice(0, 1).toUpperCase();
}

// Safe capitalization (e.g. "active" -> "Active")
export function capitalize(text: unknown): string {
    if (!text) return '';
    const str = String(text).trim();
    if (str.length === 0) return '';
    return str.slice(0, 1).toUpperCase() + str.slice(1).toLowerCase();
}

// Safe first name extractor
export function getFirstName(name: unknown): string {
    if (!name) return 'Driver';
    const str = String(name).trim();
    if (str.length === 0) return 'Driver';
    return str.split(' ')[0] || 'Driver';
}
