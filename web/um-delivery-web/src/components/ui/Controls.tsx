'use client';

import { DensityMode } from '@/components/orders/OrderCard';
import { cn } from '@/lib/utils';
import { LayoutGrid, List, Rows3 } from 'lucide-react';

// ==========================================
// Density Mode Toggle
// ==========================================

interface DensityToggleProps {
    mode: DensityMode;
    onChange: (mode: DensityMode) => void;
    className?: string;
}

const MODES: { value: DensityMode; icon: React.ComponentType<{ className?: string }>; label: string }[] = [
    { value: 'comfortable', icon: LayoutGrid, label: 'Comfortable' },
    { value: 'compact', icon: List, label: 'Compact' },
    { value: 'ultra-compact', icon: Rows3, label: 'Ultra-Compact' },
];

export function DensityToggle({ mode, onChange, className }: DensityToggleProps) {
    return (
        <div className={cn('inline-flex items-center bg-slate-100 rounded-lg p-1', className)}>
            {MODES.map((m) => (
                <button
                    key={m.value}
                    onClick={() => onChange(m.value)}
                    className={cn(
                        'flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors',
                        mode === m.value
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                    )}
                    title={m.label}
                >
                    <m.icon className="h-4 w-4" />
                    <span className="hidden lg:inline">{m.label}</span>
                </button>
            ))}
        </div>
    );
}

// ==========================================
// Keyboard Shortcuts Hook
// ==========================================

import { useEffect, useCallback } from 'react';

interface UseKeyboardShortcutsOptions {
    onArrowDown?: () => void;
    onArrowUp?: () => void;
    onArrowLeft?: () => void;
    onArrowRight?: () => void;
    onEnter?: () => void;
    onEscape?: () => void;
    onP?: () => void;
    onU?: () => void;
    onR?: () => void;
    onQuestionMark?: () => void;
    enabled?: boolean;
}

export function useKeyboardShortcuts({
    onArrowDown,
    onArrowUp,
    onArrowLeft,
    onArrowRight,
    onEnter,
    onEscape,
    onP,
    onU,
    onR,
    onQuestionMark,
    enabled = true,
}: UseKeyboardShortcutsOptions) {
    const handleKeyDown = useCallback((e: KeyboardEvent) => {
        if (!enabled) return;

        // Ignore if typing in an input
        if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
            return;
        }

        switch (e.key) {
            case 'ArrowDown':
                e.preventDefault();
                onArrowDown?.();
                break;
            case 'ArrowUp':
                e.preventDefault();
                onArrowUp?.();
                break;
            case 'ArrowLeft':
                e.preventDefault();
                onArrowLeft?.();
                break;
            case 'ArrowRight':
                e.preventDefault();
                onArrowRight?.();
                break;
            case 'Enter':
                e.preventDefault();
                onEnter?.();
                break;
            case 'Escape':
                e.preventDefault();
                onEscape?.();
                break;
            case 'p':
            case 'P':
                if (!e.metaKey && !e.ctrlKey) {
                    e.preventDefault();
                    onP?.();
                }
                break;
            case 'u':
            case 'U':
                if (!e.metaKey && !e.ctrlKey) {
                    e.preventDefault();
                    onU?.();
                }
                break;
            case 'r':
            case 'R':
                if (!e.metaKey && !e.ctrlKey) {
                    e.preventDefault();
                    onR?.();
                }
                break;
            case '?':
                e.preventDefault();
                onQuestionMark?.();
                break;
        }
    }, [enabled, onArrowDown, onArrowUp, onArrowLeft, onArrowRight, onEnter, onEscape, onP, onU, onR, onQuestionMark]);

    useEffect(() => {
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [handleKeyDown]);
}

// ==========================================
// Keyboard Shortcuts Overlay
// ==========================================

interface KeyboardShortcutsOverlayProps {
    isOpen: boolean;
    onClose: () => void;
}

const SHORTCUTS = [
    { key: '↓ / ↑', action: 'Navigate order queue' },
    { key: '→ / ←', action: 'Navigate rider list' },
    { key: 'Enter', action: 'Confirm assignment' },
    { key: 'Escape', action: 'Deselect / close' },
    { key: 'P', action: 'Jump to next pending' },
    { key: 'U', action: 'Toggle urgent filter' },
    { key: 'R', action: 'Refresh data' },
    { key: '?', action: 'Show shortcuts' },
];

export function KeyboardShortcutsOverlay({ isOpen, onClose }: KeyboardShortcutsOverlayProps) {
    useEffect(() => {
        const handleEsc = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && isOpen) {
                onClose();
            }
        };
        window.addEventListener('keydown', handleEsc);
        return () => window.removeEventListener('keydown', handleEsc);
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div className="absolute inset-0 bg-black/50" onClick={onClose} />
            <div className="relative bg-white rounded-modal p-6 max-w-md w-full mx-4 shadow-xl">
                <h3 className="text-lg font-semibold text-slate-900 mb-4">Keyboard Shortcuts</h3>
                <div className="space-y-2">
                    {SHORTCUTS.map((s) => (
                        <div key={s.key} className="flex items-center justify-between">
                            <span className="text-slate-600">{s.action}</span>
                            <kbd className="px-2 py-1 bg-slate-100 rounded text-sm font-mono text-slate-800">
                                {s.key}
                            </kbd>
                        </div>
                    ))}
                </div>
                <button
                    onClick={onClose}
                    className="mt-6 w-full px-4 py-2 bg-slate-100 rounded-button text-slate-700 font-medium hover:bg-slate-200 transition-colors"
                >
                    Close
                </button>
            </div>
        </div>
    );
}

// ==========================================
// Freshness Indicator (per spec staleness thresholds)
// ==========================================

interface FreshnessIndicatorProps {
    lastUpdated: Date | null;
    pollingInterval: number; // in ms
    onRetry?: () => void;
    className?: string;
}

export function FreshnessIndicator({
    lastUpdated,
    pollingInterval,
    onRetry,
    className
}: FreshnessIndicatorProps) {
    if (!lastUpdated) return null;

    const now = new Date();
    const ageMs = now.getTime() - lastUpdated.getTime();
    const ageSeconds = Math.floor(ageMs / 1000);

    // Thresholds per spec
    const staleThreshold = pollingInterval * 2;
    const slowThreshold = 60000; // 60s - yellow warning
    const offlineThreshold = 120000; // 120s - red error

    if (ageMs < staleThreshold) return null;

    const formatAge = (seconds: number): string => {
        if (seconds < 60) return `${seconds}s ago`;
        if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
        return `${Math.floor(seconds / 3600)}h ago`;
    };

    // Offline state (>120s)
    if (ageMs >= offlineThreshold) {
        return (
            <div className={cn(
                "flex items-center gap-2 px-3 py-1.5 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700",
                className
            )}>
                <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                <span>Could not refresh</span>
                {onRetry && (
                    <button
                        onClick={onRetry}
                        className="ml-2 px-2 py-0.5 bg-red-100 hover:bg-red-200 rounded text-xs font-medium transition"
                    >
                        Retry
                    </button>
                )}
            </div>
        );
    }

    // Slow connection (60-120s)
    if (ageMs >= slowThreshold) {
        return (
            <div className={cn(
                "flex items-center gap-2 px-3 py-1.5 bg-amber-50 border border-amber-200 rounded-lg text-sm text-amber-700",
                className
            )}>
                <span className="w-2 h-2 bg-amber-500 rounded-full animate-pulse" />
                <span>Connection slow</span>
                <span className="text-amber-500">· Updated {formatAge(ageSeconds)}</span>
            </div>
        );
    }

    // Stale but not slow yet
    return (
        <span className={cn("text-xs text-slate-400", className)}>
            Updated {formatAge(ageSeconds)}
        </span>
    );
}

// ==========================================
// Sync Indicator (for Rider offline queue)
// ==========================================

type SyncStatus = 'synced' | 'pending' | 'failed';

interface SyncIndicatorProps {
    status: SyncStatus;
    pendingCount?: number;
    onRetry?: () => void;
    className?: string;
}

export function SyncIndicator({
    status,
    pendingCount = 0,
    onRetry,
    className
}: SyncIndicatorProps) {
    const config = {
        synced: {
            color: 'bg-emerald-500',
            label: 'Synced',
            textColor: 'text-emerald-600',
        },
        pending: {
            color: 'bg-amber-500',
            label: `Syncing${pendingCount > 0 ? ` (${pendingCount})` : '...'}`,
            textColor: 'text-amber-600',
        },
        failed: {
            color: 'bg-red-500',
            label: 'Sync failed',
            textColor: 'text-red-600',
        },
    };

    const current = config[status];

    return (
        <div className={cn("flex items-center gap-2 text-xs", className)}>
            <span className={cn(
                "w-2 h-2 rounded-full",
                current.color,
                status === 'pending' && 'animate-pulse'
            )} />
            <span className={current.textColor}>{current.label}</span>
            {status === 'failed' && onRetry && (
                <button
                    onClick={onRetry}
                    className="text-red-600 hover:text-red-700 underline"
                >
                    Retry
                </button>
            )}
        </div>
    );
}

