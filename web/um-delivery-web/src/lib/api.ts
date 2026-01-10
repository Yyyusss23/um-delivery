import { Location, Order, PathResult, Rider, Route, Stats } from './types';

const API_BASE =
    process.env.NEXT_PUBLIC_API_BASE_URL
    ?? (process.env.NODE_ENV === 'development'
        ? 'http://localhost:8080'
        : '');

async function fetchJson<T>(endpoint: string, options?: RequestInit): Promise<T | null> {
    if (!API_BASE) {
        console.error("Configuration Error: NEXT_PUBLIC_API_BASE_URL is not set.");
        return null;
    }

    try {
        const res = await fetch(`${API_BASE}${endpoint}`, {
            ...options,
            headers: {
                'Content-Type': 'application/json',
                ...options?.headers,
            },
        });

        if (!res.ok) {
            console.error(`API Error: ${res.status} ${res.statusText}`);
            return null;
        }

        return res.json();
    } catch (err) {
        console.error("Network Error:", err);
        return null; // Ensure we never throw
    }
}

export const api = {
    // Stats
    getStats: () => fetchJson<Stats>('/stats'),

    // Locations & Routes
    getLocations: async () => {
        const r = await fetchJson<{ locations: Location[] }>('/locations');
        return r ? r.locations : null;
    },
    addLocation: (code: string, name: string, type: string) =>
        fetchJson('/locations', { method: 'POST', body: JSON.stringify({ code, name, type }) }),

    getRoutes: async () => {
        const r = await fetchJson<{ routes: Route[] }>('/routes');
        return r ? r.routes : null;
    },
    addRoute: (from: string, to: string, distance: number) =>
        fetchJson('/routes', { method: 'POST', body: JSON.stringify({ from, to, distance }) }),

    getGraph: () => fetchJson<{ adjacencyList: Record<string, { destination: string, distance: number }[]> }>('/locations/graph'),

    // Riders
    getRiders: async (status?: string) => {
        const r = await fetchJson<{ riders: Rider[] }>(`/riders${status ? `?status=${status}` : ''}`);
        return r ? r.riders : null;
    },
    addRider: (riderCode: string, name: string, currentLocation: string) =>
        fetchJson('/riders', { method: 'POST', body: JSON.stringify({ riderCode, name, currentLocation }) }),
    updateRider: (id: string, updates: Partial<Rider>) =>
        fetchJson(`/riders/${id}`, { method: 'PATCH', body: JSON.stringify(updates) }),

    // Orders
    getOrders: async (query?: string, status?: string) => {
        const params = new URLSearchParams();
        if (query) params.append('q', query);
        if (status) params.append('status', status);
        const r = await fetchJson<{ orders: Order[] }>(`/orders?${params.toString()}`);
        return r ? r.orders : null;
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
