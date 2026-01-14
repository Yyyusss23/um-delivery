'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { toast } from './hooks';

// ==========================================
// Offline Queue - Persist failed mutations for retry
// ==========================================

interface QueuedAction {
    id: string;
    type: string;
    payload: any;
    timestamp: number;
    retryCount: number;
    maxRetries: number;
}

const QUEUE_STORAGE_KEY = 'um_delivery_offline_queue';

class OfflineQueue {
    private queue: QueuedAction[] = [];
    private isProcessing = false;
    private isOnline = true;
    private listeners: Set<() => void> = new Set();

    constructor() {
        if (typeof window !== 'undefined') {
            this.loadFromStorage();
            this.isOnline = navigator.onLine;
            window.addEventListener('online', this.handleOnline);
            window.addEventListener('offline', this.handleOffline);
        }
    }

    private loadFromStorage() {
        try {
            const stored = localStorage.getItem(QUEUE_STORAGE_KEY);
            if (stored) {
                this.queue = JSON.parse(stored);
            }
        } catch (e) {
            console.error('Failed to load offline queue:', e);
        }
    }

    private saveToStorage() {
        try {
            localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(this.queue));
        } catch (e) {
            console.error('Failed to save offline queue:', e);
        }
    }

    private notify() {
        this.listeners.forEach(fn => fn());
    }

    private handleOnline = () => {
        this.isOnline = true;
        this.processQueue();
    };

    private handleOffline = () => {
        this.isOnline = false;
    };

    add(type: string, payload: any, maxRetries = 3): string {
        const id = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        const action: QueuedAction = {
            id,
            type,
            payload,
            timestamp: Date.now(),
            retryCount: 0,
            maxRetries,
        };
        this.queue.push(action);
        this.saveToStorage();
        this.notify();

        if (this.isOnline) {
            this.processQueue();
        }

        return id;
    }

    remove(id: string) {
        this.queue = this.queue.filter(a => a.id !== id);
        this.saveToStorage();
        this.notify();
    }

    getQueue(): QueuedAction[] {
        return [...this.queue];
    }

    getQueueCount(): number {
        return this.queue.length;
    }

    subscribe(fn: () => void): () => void {
        this.listeners.add(fn);
        return () => this.listeners.delete(fn);
    }

    async processQueue() {
        if (this.isProcessing || !this.isOnline || this.queue.length === 0) {
            return;
        }

        this.isProcessing = true;

        for (const action of [...this.queue]) {
            try {
                await this.executeAction(action);
                this.remove(action.id);
                toast.success(`Synced: ${action.type}`);
            } catch (error) {
                action.retryCount++;
                if (action.retryCount >= action.maxRetries) {
                    this.remove(action.id);
                    toast.error(`Failed to sync: ${action.type}`);
                }
                this.saveToStorage();
            }
        }

        this.isProcessing = false;
        this.notify();
    }

    private async executeAction(action: QueuedAction): Promise<void> {
        // Import apiClient dynamically to avoid circular deps
        const { apiClient } = await import('./api');

        switch (action.type) {
            case 'MARK_PICKED_UP':
                await apiClient.markPickedUp(action.payload.orderId);
                break;
            case 'MARK_DELIVERING':
                await apiClient.markDelivering(action.payload.orderId);
                break;
            case 'MARK_DELIVERED':
                await apiClient.markDelivered(action.payload.orderId);
                break;
            case 'MARK_FAILED':
                await apiClient.markFailed(action.payload.orderId, action.payload.reason);
                break;
            case 'ASSIGN_ORDER':
                await apiClient.assignOrder(
                    action.payload.orderId,
                    action.payload.riderId
                );
                break;
            case 'CANCEL_ORDER':
                await apiClient.cancelOrder(action.payload.orderId, action.payload.reason);
                break;
            default:
                console.warn('Unknown action type:', action.type);
        }
    }
}

export const offlineQueue = new OfflineQueue();

// ==========================================
// useOfflineQueue Hook
// ==========================================

export function useOfflineQueue() {
    const [queue, setQueue] = useState<QueuedAction[]>([]);
    const [count, setCount] = useState(0);

    useEffect(() => {
        setQueue(offlineQueue.getQueue());
        setCount(offlineQueue.getQueueCount());

        return offlineQueue.subscribe(() => {
            setQueue(offlineQueue.getQueue());
            setCount(offlineQueue.getQueueCount());
        });
    }, []);

    const addToQueue = useCallback((type: string, payload: any) => {
        return offlineQueue.add(type, payload);
    }, []);

    const processQueue = useCallback(() => {
        offlineQueue.processQueue();
    }, []);

    return { queue, count, addToQueue, processQueue };
}

// ==========================================
// ETA Smoothing - Prevent jumpy countdown
// ==========================================

interface ETAState {
    targetTime: Date;
    displayTime: Date;
    lastUpdate: Date;
}

/**
 * Smooths ETA updates to prevent jarring jumps.
 * Only adjusts if server ETA differs by more than threshold.
 */
export function useETASmoothing(serverETA: string | null | undefined, thresholdMs = 30000) {
    const [displayETA, setDisplayETA] = useState<Date | null>(null);
    const stateRef = useRef<ETAState | null>(null);
    const intervalRef = useRef<NodeJS.Timeout | null>(null);

    useEffect(() => {
        if (!serverETA) {
            setDisplayETA(null);
            stateRef.current = null;
            return;
        }

        const serverTime = new Date(serverETA);
        const now = new Date();

        // If no state or server ETA changed significantly, adopt server ETA
        if (!stateRef.current) {
            stateRef.current = {
                targetTime: serverTime,
                displayTime: serverTime,
                lastUpdate: now,
            };
            setDisplayETA(serverTime);
        } else {
            const diff = Math.abs(serverTime.getTime() - stateRef.current.targetTime.getTime());

            if (diff > thresholdMs) {
                // Significant change - smoothly adjust
                stateRef.current.targetTime = serverTime;
                // Blend: move 30% toward new target
                const currentDisplay = stateRef.current.displayTime.getTime();
                const blendedTime = currentDisplay + (serverTime.getTime() - currentDisplay) * 0.3;
                stateRef.current.displayTime = new Date(blendedTime);
                setDisplayETA(stateRef.current.displayTime);
            }
            // Otherwise, keep counting down naturally
        }
    }, [serverETA, thresholdMs]);

    // Countdown timer - update every second
    useEffect(() => {
        intervalRef.current = setInterval(() => {
            if (stateRef.current) {
                // Tick down by 1 second
                const newTime = new Date(stateRef.current.displayTime.getTime() - 1000);
                stateRef.current.displayTime = newTime;
                setDisplayETA(newTime);

                // Slowly blend toward target
                const target = stateRef.current.targetTime.getTime();
                const current = newTime.getTime();
                if (Math.abs(target - current) > 5000) {
                    // Nudge 5% toward target each second
                    const nudged = current + (target - current) * 0.05;
                    stateRef.current.displayTime = new Date(nudged);
                }
            }
        }, 1000);

        return () => {
            if (intervalRef.current) {
                clearInterval(intervalRef.current);
            }
        };
    }, []);

    // Format display
    const formatETA = useCallback((eta: Date | null): string => {
        if (!eta) return '--:--';

        const now = new Date();
        const diffMs = eta.getTime() - now.getTime();

        if (diffMs <= 0) return 'Arriving now';

        const mins = Math.floor(diffMs / 60000);
        const secs = Math.floor((diffMs % 60000) / 1000);

        if (mins > 60) {
            const hours = Math.floor(mins / 60);
            return `${hours}h ${mins % 60}m`;
        }

        if (mins > 0) {
            return `${mins}m ${secs}s`;
        }

        return `${secs}s`;
    }, []);

    return {
        displayETA,
        formattedETA: formatETA(displayETA),
        minutesRemaining: displayETA ? Math.max(0, Math.ceil((displayETA.getTime() - Date.now()) / 60000)) : null,
    };
}

// ==========================================
// Resilient Mutation - Queue on failure
// ==========================================

interface MutationOptions {
    onSuccess?: () => void;
    onError?: (error: Error) => void;
    queueOnFailure?: boolean;
    actionType?: string;
}

export function useResilientMutation<T, P>(
    mutationFn: (payload: P) => Promise<T>,
    options: MutationOptions = {}
) {
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<Error | null>(null);

    const mutate = useCallback(async (payload: P) => {
        setIsLoading(true);
        setError(null);

        try {
            const result = await mutationFn(payload);
            options.onSuccess?.();
            setIsLoading(false);
            return result;
        } catch (err) {
            const error = err instanceof Error ? err : new Error('Unknown error');
            setError(error);
            setIsLoading(false);

            // Queue for retry if offline-capable
            if (options.queueOnFailure && options.actionType) {
                offlineQueue.add(options.actionType, payload);
                toast.warning('Action queued for retry');
            } else {
                options.onError?.(error);
            }

            throw error;
        }
    }, [mutationFn, options]);

    return { mutate, isLoading, error };
}
