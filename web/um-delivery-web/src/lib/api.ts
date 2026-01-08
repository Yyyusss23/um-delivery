import { Location, Order, PathResult, Rider, Route, Stats } from './types';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8080';

async function fetchJson<T>(endpoint: string, options?: RequestInit): Promise<T> {
    const res = await fetch(`${API_BASE}${endpoint}`, {
        ...options,
        headers: {
            'Content-Type': 'application/json',
            ...options?.headers,
        },
    });

    if (!res.ok) {
        const error = await res.json().catch(() => ({}));
        throw new Error(error.message || 'API request failed');
    }

    return res.json();
}

export const api = {
    // Stats
    getStats: () => fetchJson<Stats>('/stats'),

    // Locations & Routes
    getLocations: () => fetchJson<{ locations: Location[] }>('/locations').then((r) => r.locations),
    addLocation: (code: string, name: string, type: string) =>
        fetchJson('/locations', { method: 'POST', body: JSON.stringify({ code, name, type }) }),

    getRoutes: () => fetchJson<{ routes: Route[] }>('/routes').then((r) => r.routes),
    addRoute: (from: string, to: string, distance: number) =>
        fetchJson('/routes', { method: 'POST', body: JSON.stringify({ from, to, distance }) }),

    getGraph: () => fetchJson<{ adjacencyList: Record<string, { destination: string, distance: number }[]> }>('/locations/graph'),

    // Riders
    getRiders: (status?: string) =>
        fetchJson<{ riders: Rider[] }>(`/riders${status ? `?status=${status}` : ''}`).then((r) => r.riders),
    addRider: (riderCode: string, name: string, currentLocation: string) =>
        fetchJson('/riders', { method: 'POST', body: JSON.stringify({ riderCode, name, currentLocation }) }),
    updateRider: (id: string, updates: Partial<Rider>) =>
        fetchJson(`/riders/${id}`, { method: 'PATCH', body: JSON.stringify(updates) }),

    // Orders
    getOrders: (query?: string, status?: string) => {
        const params = new URLSearchParams();
        if (query) params.append('q', query);
        if (status) params.append('status', status);
        return fetchJson<{ orders: Order[] }>(`/orders?${params.toString()}`).then((r) => r.orders);
    },

    createOrder: (data: Partial<Order>) =>
        fetchJson('/orders', { method: 'POST', body: JSON.stringify(data) }),

    assignOrder: (orderId: string, riderId: string) =>
        fetchJson<{ route: PathResult }>(`/orders/${orderId}/assign?riderId=${riderId}`, { method: 'POST' }),

    completeOrder: (orderId: string) =>
        fetchJson(`/orders/${orderId}/complete`, { method: 'POST' }),

    cancelOrder: (orderId: string) =>
        fetchJson(`/orders/${orderId}/cancel`, { method: 'POST' }),
};
