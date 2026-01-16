'use client';

import { ReactNode } from 'react';
import { AlertTriangle, Package, Lock, WifiOff, RefreshCw, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

// ==========================================
// Loading State / Skeleton
// ==========================================

interface SkeletonProps {
    className?: string;
}

export function Skeleton({ className = '' }: SkeletonProps) {
    return (
        <div className={`animate-pulse bg-slate-200 rounded ${className}`} />
    );
}

export function LoadingState({ children }: { children?: ReactNode }) {
    return (
        <div className="space-y-4 p-6">
            {children || (
                <>
                    <Skeleton className="h-32 w-full" />
                    <div className="grid grid-cols-3 gap-4">
                        <Skeleton className="h-24" />
                        <Skeleton className="h-24" />
                        <Skeleton className="h-24" />
                    </div>
                    <Skeleton className="h-48 w-full" />
                </>
            )}
        </div>
    );
}

export function CardSkeleton() {
    return (
        <div className="glass-card rounded-xl p-5 space-y-3">
            <div className="flex justify-between">
                <Skeleton className="h-5 w-24" />
                <Skeleton className="h-5 w-16" />
            </div>
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-4 w-48" />
        </div>
    );
}

export function TableSkeleton({ rows = 5 }: { rows?: number }) {
    return (
        <div className="space-y-3">
            <Skeleton className="h-10 w-full" />
            {Array.from({ length: rows }).map((_, i) => (
                <Skeleton key={i} className="h-16 w-full" />
            ))}
        </div>
    );
}

// ==========================================
// Empty State
// ==========================================

interface EmptyStateProps {
    icon?: ReactNode;
    title: string;
    description?: string;
    action?: ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
    return (
        <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
            <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center mb-4">
                {icon || <Package className="h-8 w-8 text-slate-400" />}
            </div>
            <h3 className="text-lg font-semibold text-slate-800 mb-2">{title}</h3>
            {description && (
                <p className="text-sm text-slate-500 max-w-sm mb-4">{description}</p>
            )}
            {action}
        </div>
    );
}

// ==========================================
// Error State
// ==========================================

interface ErrorStateProps {
    title?: string;
    message?: string;
    onRetry?: () => void;
}

export function ErrorState({
    title = 'Something went wrong',
    message = 'Unable to load data. Please try again.',
    onRetry,
}: ErrorStateProps) {
    return (
        <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
            <div className="w-16 h-16 rounded-full bg-red-50 flex items-center justify-center mb-4">
                <AlertTriangle className="h-8 w-8 text-red-500" />
            </div>
            <h3 className="text-lg font-semibold text-slate-800 mb-2">{title}</h3>
            <p className="text-sm text-slate-500 max-w-sm mb-4">{message}</p>
            {onRetry && (
                <Button onClick={onRetry} variant="outline" className="gap-2">
                    <RefreshCw className="h-4 w-4" />
                    Retry
                </Button>
            )}
        </div>
    );
}

// ==========================================
// Forbidden State
// ==========================================

interface ForbiddenStateProps {
    redirectTo?: string;
}

export function ForbiddenState({ redirectTo = '/login' }: ForbiddenStateProps) {
    return (
        <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
            <div className="w-16 h-16 rounded-full bg-amber-50 flex items-center justify-center mb-4">
                <Lock className="h-8 w-8 text-amber-500" />
            </div>
            <h3 className="text-lg font-semibold text-slate-800 mb-2">Access Denied</h3>
            <p className="text-sm text-slate-500 max-w-sm mb-4">
                You don't have permission to view this page.
            </p>
            <a
                href={redirectTo}
                className="inline-flex items-center px-4 py-2 border border-slate-300 text-sm font-medium rounded-button text-slate-700 hover:bg-slate-50 transition-colors"
            >
                Switch Account
            </a>
        </div>
    );
}

// ==========================================
// Offline Banner
// ==========================================

interface OfflineBannerProps {
    onRetry?: () => void;
}

export function OfflineBanner({ onRetry }: OfflineBannerProps) {
    return (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50">
            <div className="bg-slate-900 text-white px-4 py-3 rounded-xl shadow-lg flex items-center gap-3">
                <WifiOff className="h-5 w-5 text-amber-400" />
                <span className="text-sm">Connection lost. Retrying...</span>
                {onRetry && (
                    <button
                        onClick={onRetry}
                        className="px-3 py-1 bg-white/20 rounded-lg text-sm font-medium hover:bg-white/30 transition"
                    >
                        Retry Now
                    </button>
                )}
            </div>
        </div>
    );
}

// ==========================================
// Toast Container
// ==========================================

import { useToasts, dismissToast, ToastType } from '@/lib/hooks';

const toastStyles: Record<ToastType, string> = {
    success: 'bg-emerald-500',
    error: 'bg-red-500',
    warning: 'bg-amber-500',
    info: 'bg-blue-500',
};

export function ToastContainer() {
    const toasts = useToasts();

    if (toasts.length === 0) return null;

    return (
        <div className="fixed bottom-4 right-4 z-50 space-y-2 max-w-sm">
            {toasts.map((t) => (
                <div
                    key={t.id}
                    className={`${toastStyles[t.type]} text-white px-4 py-3 rounded-xl shadow-lg flex items-center gap-3 animate-slide-in min-w-[280px]`}
                >
                    <span className="flex-1 text-sm">{t.message}</span>
                    {t.onUndo && (
                        <button
                            onClick={() => {
                                t.onUndo?.();
                                dismissToast(t.id);
                            }}
                            className="px-2 py-1 text-xs font-semibold bg-white/20 hover:bg-white/30 rounded transition"
                        >
                            {t.undoLabel || 'Undo'}
                        </button>
                    )}
                    <button
                        onClick={() => dismissToast(t.id)}
                        className="p-1 hover:bg-white/20 rounded transition"
                        aria-label="Dismiss"
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>
            ))}
        </div>
    );
}

// ==========================================
// Confirm Dialog
// ==========================================

interface ConfirmDialogProps {
    isOpen: boolean;
    title: string;
    message: string;
    confirmText?: string;
    cancelText?: string;  // Customizable dismiss button text
    variant?: 'danger' | 'warning' | 'default';
    onConfirm: () => void;
    onCancel: () => void;
}

export function ConfirmDialog({
    isOpen,
    title,
    message,
    confirmText = 'Confirm',
    cancelText = 'Go Back',  // Changed from 'Cancel' to avoid confusion
    variant = 'default',
    onConfirm,
    onCancel,
}: ConfirmDialogProps) {
    if (!isOpen) return null;

    const confirmButtonClass = {
        danger: 'bg-red-600 hover:bg-red-700 text-white',
        warning: 'bg-amber-600 hover:bg-amber-700 text-white',
        default: 'bg-indigo-600 hover:bg-indigo-700 text-white',
    }[variant];

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div className="absolute inset-0 bg-black/50" onClick={onCancel} />
            <div className="relative bg-white rounded-2xl p-6 max-w-md w-full mx-4 shadow-xl">
                <h3 className="text-lg font-semibold text-slate-800 mb-2">{title}</h3>
                <p className="text-slate-600 mb-6">{message}</p>
                <div className="flex gap-3 justify-end">
                    <Button variant="outline" onClick={onCancel}>
                        {cancelText}
                    </Button>
                    <Button className={confirmButtonClass} onClick={onConfirm}>
                        {confirmText}
                    </Button>
                </div>
            </div>
        </div>
    );
}
