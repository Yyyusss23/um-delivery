'use client';

import { useState, useEffect, useCallback } from 'react';

// ==========================================
// Push Notification Service
// ==========================================

interface NotificationPayload {
    title: string;
    body: string;
    icon?: string;
    badge?: string;
    tag?: string;
    data?: Record<string, any>;
    onClick?: () => void;
}

class PushNotificationService {
    private permission: NotificationPermission = 'default';
    private swRegistration: ServiceWorkerRegistration | null = null;

    async init(): Promise<boolean> {
        if (!('Notification' in window)) {
            console.warn('[Push] Notifications not supported');
            return false;
        }

        this.permission = Notification.permission;

        // Register service worker for push
        if ('serviceWorker' in navigator) {
            try {
                this.swRegistration = await navigator.serviceWorker.ready;
            } catch (error) {
                console.warn('[Push] Service worker not available:', error);
            }
        }

        return this.permission === 'granted';
    }

    async requestPermission(): Promise<boolean> {
        if (!('Notification' in window)) return false;

        try {
            this.permission = await Notification.requestPermission();
            return this.permission === 'granted';
        } catch (error) {
            console.error('[Push] Permission request failed:', error);
            return false;
        }
    }

    async show(payload: NotificationPayload): Promise<void> {
        if (this.permission !== 'granted') {
            console.warn('[Push] Permission not granted');
            return;
        }

        const options: NotificationOptions = {
            body: payload.body,
            icon: payload.icon || '/icon-192.png',
            badge: payload.badge || '/badge-72.png',
            tag: payload.tag,
            data: payload.data,
            requireInteraction: true,
        };

        try {
            if (this.swRegistration) {
                await this.swRegistration.showNotification(payload.title, options);
            } else {
                const notification = new Notification(payload.title, options);
                if (payload.onClick) {
                    notification.onclick = () => {
                        window.focus();
                        payload.onClick?.();
                        notification.close();
                    };
                }
            }
        } catch (error) {
            console.error('[Push] Failed to show notification:', error);
        }
    }

    getPermission(): NotificationPermission {
        return this.permission;
    }

    isSupported(): boolean {
        return 'Notification' in window;
    }
}

// Singleton
export const pushService = new PushNotificationService();

// ==========================================
// usePushNotifications Hook
// ==========================================

export function usePushNotifications() {
    const [permission, setPermission] = useState<NotificationPermission>('default');
    const [isSupported, setIsSupported] = useState(false);

    useEffect(() => {
        pushService.init().then(() => {
            setPermission(pushService.getPermission());
            setIsSupported(pushService.isSupported());
        });
    }, []);

    const requestPermission = useCallback(async () => {
        const granted = await pushService.requestPermission();
        setPermission(pushService.getPermission());
        return granted;
    }, []);

    const notify = useCallback((payload: NotificationPayload) => {
        return pushService.show(payload);
    }, []);

    return {
        permission,
        isSupported,
        isGranted: permission === 'granted',
        requestPermission,
        notify,
    };
}

// ==========================================
// Notification Types for UM Delivery
// ==========================================

export const notifications = {
    newOrder: (orderCode: string) => ({
        title: '🔔 New Order',
        body: `Order ${orderCode} needs to be dispatched`,
        tag: `order-${orderCode}`,
    }),

    orderAssigned: (orderCode: string, driverName: string) => ({
        title: '📦 Order Assigned',
        body: `Order ${orderCode} assigned to ${driverName}`,
        tag: `order-${orderCode}`,
    }),

    driverPickedUp: (orderCode: string) => ({
        title: '🚀 Order Picked Up',
        body: `Your order ${orderCode} is on the way!`,
        tag: `order-${orderCode}`,
    }),

    orderDelivered: (orderCode: string) => ({
        title: '✅ Order Delivered',
        body: `Order ${orderCode} has been delivered`,
        tag: `order-${orderCode}`,
    }),

    urgentOrder: (orderCode: string) => ({
        title: '⚡ Urgent Order',
        body: `High priority order ${orderCode} waiting`,
        tag: `urgent-${orderCode}`,
    }),
};

// ==========================================
// Notification Permission Banner
// ==========================================

import { Bell, X } from 'lucide-react';
import { cn } from '@/lib/utils';

export function NotificationPermissionBanner() {
    const { permission, isSupported, requestPermission } = usePushNotifications();
    const [dismissed, setDismissed] = useState(false);
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
        const wasDismissed = localStorage.getItem('um_notification_dismissed');
        if (wasDismissed) setDismissed(true);
    }, []);

    const handleDismiss = () => {
        setDismissed(true);
        localStorage.setItem('um_notification_dismissed', 'true');
    };

    const handleEnable = async () => {
        await requestPermission();
        handleDismiss();
    };

    if (!mounted || !isSupported || permission !== 'default' || dismissed) {
        return null;
    }

    return (
        <div className="fixed bottom-4 left-4 right-4 md:left-auto md:right-4 md:w-96 bg-white dark:bg-slate-800 rounded-xl shadow-lg border border-slate-200 dark:border-slate-700 p-4 z-50">
            <div className="flex items-start gap-3">
                <div className="p-2 bg-indigo-100 dark:bg-indigo-900/50 rounded-lg">
                    <Bell className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                </div>
                <div className="flex-1">
                    <h4 className="font-medium text-slate-900 dark:text-slate-100">
                        Enable Notifications
                    </h4>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                        Get notified about new orders and delivery updates.
                    </p>
                    <div className="flex gap-2 mt-3">
                        <button
                            onClick={handleEnable}
                            className="px-3 py-1.5 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 transition"
                        >
                            Enable
                        </button>
                        <button
                            onClick={handleDismiss}
                            className="px-3 py-1.5 text-slate-500 text-sm hover:text-slate-700 transition"
                        >
                            Not now
                        </button>
                    </div>
                </div>
                <button
                    onClick={handleDismiss}
                    className="p-1 hover:bg-slate-100 dark:hover:bg-slate-700 rounded"
                >
                    <X className="h-4 w-4 text-slate-400" />
                </button>
            </div>
        </div>
    );
}
