'use client';

import { useState, useEffect, useCallback, useRef } from 'react';

// ==========================================
// usePolling Hook
// ==========================================

interface UsePollingOptions<T> {
    fetcher: () => Promise<T>;
    interval: number;
    enabled?: boolean;
    onError?: (error: Error) => void;
    retryCount?: number;
    retryDelay?: number[];
}

interface UsePollingResult<T> {
    data: T | null;
    error: Error | null;
    isLoading: boolean;
    isOffline: boolean;
    refetch: () => Promise<void>;
    lastUpdated: Date | null;
    mutate: (data: T | null) => void;
}

export function usePolling<T>({
    fetcher,
    interval,
    enabled = true,
    onError,
    retryCount = 3,
    retryDelay = [1000, 2000, 5000],
}: UsePollingOptions<T>): UsePollingResult<T> {
    const [data, setData] = useState<T | null>(null);
    const [error, setError] = useState<Error | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isOffline, setIsOffline] = useState(false);
    const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
    const retryCountRef = useRef(0);
    const intervalRef = useRef<NodeJS.Timeout | null>(null);
    const fetcherRef = useRef(fetcher);

    // Update fetcher ref when it changes
    useEffect(() => {
        fetcherRef.current = fetcher;
    }, [fetcher]);

    const fetchData = useCallback(async () => {
        try {
            const result = await fetcherRef.current();
            retryCountRef.current = 0;
            setIsOffline(false);
            setData(result);
            setError(null);
            setLastUpdated(new Date());
        } catch (err) {
            const error = err instanceof Error ? err : new Error('Unknown error');

            // Check if network error
            if (error.message.includes('Unable to connect') || error.message.includes('network')) {
                retryCountRef.current++;
                if (retryCountRef.current >= retryCount) {
                    setIsOffline(true);
                    setError(error);
                    onError?.(error);
                } else {
                    // Retry with delay
                    const delay = retryDelay[Math.min(retryCountRef.current - 1, retryDelay.length - 1)];
                    setTimeout(fetchData, delay);
                    return;
                }
            } else {
                setError(error);
                onError?.(error);
            }
        } finally {
            setIsLoading(false);
        }
    }, [onError, retryCount, retryDelay]); // Removed fetcher from deps

    const refetch = useCallback(async () => {
        setIsLoading(true);
        retryCountRef.current = 0;
        await fetchData();
    }, [fetchData]);

    // Initial fetch
    useEffect(() => {
        if (enabled) {
            fetchData();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [enabled]); // Removed fetchData to prevent loop on mount if fetchData changes (though it shouldn't now)

    // Polling interval
    useEffect(() => {
        if (enabled && interval > 0) {
            intervalRef.current = setInterval(fetchData, interval);
            return () => {
                if (intervalRef.current) {
                    clearInterval(intervalRef.current);
                }
            };
        }
    }, [enabled, interval, fetchData]);

    // Refetch on window focus
    useEffect(() => {
        const handleFocus = () => {
            if (enabled) {
                fetchData();
            }
        };

        window.addEventListener('focus', handleFocus);
        return () => window.removeEventListener('focus', handleFocus);
    }, [enabled, fetchData]);

    return { data, error, isLoading, isOffline, refetch, lastUpdated, mutate: setData };
}

// ==========================================
// useConfirmDialog Hook
// ==========================================

interface ConfirmDialogState {
    isOpen: boolean;
    title: string;
    message: string;
    confirmText: string;
    variant: 'danger' | 'warning' | 'default';
    onConfirm: () => void;
}

export function useConfirmDialog() {
    const [state, setState] = useState<ConfirmDialogState>({
        isOpen: false,
        title: '',
        message: '',
        confirmText: 'Confirm',
        variant: 'default',
        onConfirm: () => { },
    });

    const confirm = useCallback(
        (options: Omit<ConfirmDialogState, 'isOpen'>): Promise<boolean> => {
            return new Promise((resolve) => {
                setState({
                    ...options,
                    isOpen: true,
                    onConfirm: () => {
                        options.onConfirm();
                        setState((s) => ({ ...s, isOpen: false }));
                        resolve(true);
                    },
                });
            });
        },
        []
    );

    const close = useCallback(() => {
        setState((s) => ({ ...s, isOpen: false }));
    }, []);

    return { state, confirm, close };
}

// ==========================================
// useToast Hook
// ==========================================

export type ToastType = 'success' | 'error' | 'warning' | 'info';

interface Toast {
    id: string;
    type: ToastType;
    message: string;
    duration?: number;
    onUndo?: () => void;
    undoLabel?: string;
}

let toastListeners: ((toasts: Toast[]) => void)[] = [];
let toasts: Toast[] = [];

function notifyListeners() {
    toastListeners.forEach((listener) => listener([...toasts]));
}

interface ShowToastOptions {
    duration?: number;
    onUndo?: () => void;
    undoLabel?: string;
}

export function showToast(type: ToastType, message: string, options: ShowToastOptions | number = 4000) {
    const id = Math.random().toString(36).substr(2, 9);

    // Handle legacy number-only duration parameter
    const opts = typeof options === 'number' ? { duration: options } : options;
    const duration = opts.duration ?? 4000;

    const newToast: Toast = {
        id,
        type,
        message,
        duration,
        onUndo: opts.onUndo,
        undoLabel: opts.undoLabel,
    };
    toasts.push(newToast);
    notifyListeners();

    if (duration > 0) {
        setTimeout(() => {
            toasts = toasts.filter((t) => t.id !== id);
            notifyListeners();
        }, duration);
    }

    return id;
}

export function dismissToast(id: string) {
    toasts = toasts.filter((t) => t.id !== id);
    notifyListeners();
}

export function useToasts() {
    const [currentToasts, setCurrentToasts] = useState<Toast[]>([]);

    useEffect(() => {
        const listener = (t: Toast[]) => setCurrentToasts(t);
        toastListeners.push(listener);
        return () => {
            toastListeners = toastListeners.filter((l) => l !== listener);
        };
    }, []);

    return currentToasts;
}

// Convenience functions
export const toast = {
    success: (message: string, options?: ShowToastOptions) => showToast('success', message, options ?? 4000),
    error: (message: string, options?: ShowToastOptions) => showToast('error', message, options ?? { duration: 0 }), // Errors persist
    warning: (message: string, options?: ShowToastOptions) => showToast('warning', message, options ?? 4000),
    info: (message: string, options?: ShowToastOptions) => showToast('info', message, options ?? 4000),
    // Special undo toast for 30s assignment flow
    withUndo: (message: string, onUndo: () => void, undoDuration = 30000) =>
        showToast('success', message, { duration: undoDuration, onUndo, undoLabel: 'Undo' }),
};

