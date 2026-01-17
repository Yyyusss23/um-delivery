import { useEffect, useRef, useState } from 'react';
import { Client, StompSubscription } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import { API_BASE_URL } from '@/lib/api';
import { toast } from 'sonner';

export function useWebSocket(onMessage?: (message: any) => void) {
    const clientRef = useRef<Client | null>(null);
    const [isConnected, setIsConnected] = useState(false);

    useEffect(() => {
        // Prevent multiple connections
        if (clientRef.current) return;

        const socketUrl = `${API_BASE_URL}/ws`;

        const client = new Client({
            // Use SockJS fallback
            webSocketFactory: () => new SockJS(socketUrl),
            debug: (str) => {
                // console.log(str); // Uncomment for debugging
            },
            onConnect: () => {
                console.log('WebSocket Connected');
                setIsConnected(true);

                // Subscribe to Orders topic
                client.subscribe('/topic/orders', (message) => {
                    if (message.body) {
                        try {
                            const payload = JSON.parse(message.body);
                            if (onMessage) {
                                onMessage(payload);
                            } else {
                                toast.info("New Order Available!", {
                                    description: `Order #${payload.orderCode}: ${payload.pickupLocation} -> ${payload.deliveryLocation}`,
                                    duration: 5000,
                                });
                            }
                        } catch (e) {
                            console.error("Failed to parse WS message", e);
                        }
                    }
                });
            },
            onStompError: (frame) => {
                console.error('Broker reported error: ' + frame.headers['message']);
                console.error('Additional details: ' + frame.body);
            },
            onDisconnect: () => {
                setIsConnected(false);
                console.log('WebSocket Disconnected');
            }
        });

        client.activate();
        clientRef.current = client;

        return () => {
            if (clientRef.current) {
                clientRef.current.deactivate();
                clientRef.current = null;
            }
        };
    }, []); // Run once on mount

    return { isConnected };
}
