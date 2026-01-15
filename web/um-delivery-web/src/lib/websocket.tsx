'use client';

import { useState, useEffect, useCallback, useRef } from 'react';

// ==========================================
// WebSocket Client for Real-time Updates
// ==========================================

type MessageHandler = (data: any) => void;
type ConnectionStateHandler = (connected: boolean) => void;

interface WebSocketClientOptions {
    url: string;
    reconnectInterval?: number;
    maxReconnectAttempts?: number;
    onMessage?: MessageHandler;
    onConnectionChange?: ConnectionStateHandler;
}

class WebSocketClient {
    private ws: WebSocket | null = null;
    private url: string;
    private reconnectInterval: number;
    private maxReconnectAttempts: number;
    private reconnectAttempts = 0;
    private reconnectTimeout: NodeJS.Timeout | null = null;
    private messageHandlers: Set<MessageHandler> = new Set();
    private connectionHandlers: Set<ConnectionStateHandler> = new Set();
    private isConnected = false;
    private shouldReconnect = true;

    constructor(options: WebSocketClientOptions) {
        this.url = options.url;
        this.reconnectInterval = options.reconnectInterval || 3000;
        this.maxReconnectAttempts = options.maxReconnectAttempts || 10;

        if (options.onMessage) {
            this.messageHandlers.add(options.onMessage);
        }
        if (options.onConnectionChange) {
            this.connectionHandlers.add(options.onConnectionChange);
        }
    }

    connect(): void {
        if (this.ws?.readyState === WebSocket.OPEN) return;
        if (typeof window === 'undefined') return;

        try {
            this.ws = new WebSocket(this.url);

            this.ws.onopen = () => {
                console.log('[WS] Connected');
                this.isConnected = true;
                this.reconnectAttempts = 0;
                this.notifyConnectionChange(true);
            };

            this.ws.onmessage = (event) => {
                try {
                    const data = JSON.parse(event.data);
                    this.notifyMessage(data);
                } catch {
                    console.warn('[WS] Failed to parse message:', event.data);
                }
            };

            this.ws.onclose = () => {
                console.log('[WS] Disconnected');
                this.isConnected = false;
                this.notifyConnectionChange(false);
                this.attemptReconnect();
            };

            this.ws.onerror = (error) => {
                console.error('[WS] Error:', error);
            };
        } catch (error) {
            console.error('[WS] Failed to connect:', error);
            this.attemptReconnect();
        }
    }

    disconnect(): void {
        this.shouldReconnect = false;
        if (this.reconnectTimeout) {
            clearTimeout(this.reconnectTimeout);
            this.reconnectTimeout = null;
        }
        if (this.ws) {
            this.ws.close();
            this.ws = null;
        }
    }

    private attemptReconnect(): void {
        if (!this.shouldReconnect) return;
        if (this.reconnectAttempts >= this.maxReconnectAttempts) {
            console.log('[WS] Max reconnect attempts reached');
            return;
        }

        this.reconnectAttempts++;
        console.log(`[WS] Reconnecting in ${this.reconnectInterval}ms (attempt ${this.reconnectAttempts})`);

        this.reconnectTimeout = setTimeout(() => {
            this.connect();
        }, this.reconnectInterval);
    }

    send(data: any): void {
        if (this.ws?.readyState === WebSocket.OPEN) {
            this.ws.send(JSON.stringify(data));
        } else {
            console.warn('[WS] Cannot send, not connected');
        }
    }

    subscribe(type: string): void {
        this.send({ action: 'subscribe', channel: type });
    }

    unsubscribe(type: string): void {
        this.send({ action: 'unsubscribe', channel: type });
    }

    onMessage(handler: MessageHandler): () => void {
        this.messageHandlers.add(handler);
        return () => this.messageHandlers.delete(handler);
    }

    onConnectionChange(handler: ConnectionStateHandler): () => void {
        this.connectionHandlers.add(handler);
        return () => this.connectionHandlers.delete(handler);
    }

    private notifyMessage(data: any): void {
        this.messageHandlers.forEach(handler => handler(data));
    }

    private notifyConnectionChange(connected: boolean): void {
        this.connectionHandlers.forEach(handler => handler(connected));
    }

    getConnectionState(): boolean {
        return this.isConnected;
    }
}

// Singleton instance
let wsClient: WebSocketClient | null = null;

export function getWebSocketClient(): WebSocketClient {
    if (!wsClient) {
        const wsUrl = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:3001/ws';
        wsClient = new WebSocketClient({ url: wsUrl });
    }
    return wsClient;
}

// ==========================================
// useWebSocket Hook
// ==========================================

interface UseWebSocketOptions {
    channels?: string[];
    onMessage?: (type: string, data: any) => void;
    enabled?: boolean;
}

export function useWebSocket(options: UseWebSocketOptions = {}) {
    const { channels = [], onMessage, enabled = true } = options;
    const [isConnected, setIsConnected] = useState(false);
    const messageHandlerRef = useRef(onMessage);

    useEffect(() => {
        messageHandlerRef.current = onMessage;
    }, [onMessage]);

    useEffect(() => {
        if (!enabled || typeof window === 'undefined') return;

        const client = getWebSocketClient();

        // Connection change handler
        const unsubConnection = client.onConnectionChange((connected) => {
            setIsConnected(connected);

            // Re-subscribe to channels on reconnect
            if (connected) {
                channels.forEach(channel => client.subscribe(channel));
            }
        });

        // Message handler
        const unsubMessage = client.onMessage((data) => {
            if (messageHandlerRef.current && data.type) {
                messageHandlerRef.current(data.type, data.payload);
            }
        });

        // Connect and subscribe
        client.connect();
        channels.forEach(channel => client.subscribe(channel));

        return () => {
            channels.forEach(channel => client.unsubscribe(channel));
            unsubConnection();
            unsubMessage();
        };
    }, [enabled, channels.join(',')]);

    const send = useCallback((data: any) => {
        const client = getWebSocketClient();
        client.send(data);
    }, []);

    return { isConnected, send };
}

// ==========================================
// useRealtimeOrders Hook
// ==========================================

interface OrderUpdate {
    orderId: string;
    status?: string;
    driverId?: string; // Renamed from riderId
    driverLocation?: { lat: number; lng: number }; // Renamed from riderLocation
}

export function useRealtimeOrders(options: {
    onOrderUpdate?: (update: OrderUpdate) => void;
    onNewOrder?: (orderId: string) => void;
    enabled?: boolean;
} = {}) {
    const { onOrderUpdate, onNewOrder, enabled = true } = options;

    const handleMessage = useCallback((type: string, data: any) => {
        switch (type) {
            case 'order:updated':
                onOrderUpdate?.(data);
                break;
            case 'order:created':
                onNewOrder?.(data.orderId);
                break;
        }
    }, [onOrderUpdate, onNewOrder]);

    const { isConnected } = useWebSocket({
        channels: ['orders'],
        onMessage: handleMessage,
        enabled,
    });

    return { isConnected };
}

// ==========================================
// useRealtimeDrivers Hook (formerly useRealtimeRiders)
// ==========================================

interface DriverLocationUpdate {
    driverId: string;
    location: { lat: number; lng: number };
    heading?: number;
}

export function useRealtimeDrivers(options: {
    onLocationUpdate?: (update: DriverLocationUpdate) => void;
    onStatusChange?: (driverId: string, status: string) => void;
    enabled?: boolean;
} = {}) {
    const { onLocationUpdate, onStatusChange, enabled = true } = options;

    const handleMessage = useCallback((type: string, data: any) => {
        switch (type) {
            case 'driver:location': // Renamed from rider:location
                onLocationUpdate?.(data);
                break;
            case 'driver:status': // Renamed from rider:status
                onStatusChange?.(data.driverId, data.status);
                break;
        }
    }, [onLocationUpdate, onStatusChange]);

    const { isConnected } = useWebSocket({
        channels: ['drivers'], // Renamed from riders
        onMessage: handleMessage,
        enabled,
    });

    return { isConnected };
}

// ==========================================
// Connection Status Component
// ==========================================

export function WebSocketStatus() {
    const [isConnected, setIsConnected] = useState(() => {
        // Initialize from client state on first render (client-side only)
        if (typeof window !== 'undefined') {
            const client = getWebSocketClient();
            return client.getConnectionState();
        }
        return false;
    });

    useEffect(() => {
        const client = getWebSocketClient();
        return client.onConnectionChange(setIsConnected);
    }, []);

    if (isConnected) return null;

    return (
        <div className="fixed bottom-4 right-4 px-3 py-2 bg-amber-100 text-amber-700 text-sm rounded-lg shadow-lg flex items-center gap-2 z-50">
            <div className="w-2 h-2 bg-amber-500 rounded-full animate-pulse" />
            Connecting...
        </div>
    );
}
