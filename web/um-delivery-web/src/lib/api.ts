import {
    Order,
    OrderDetail,
    OrderTrack,
    Rider,
    Location,
    StatsResponse,
    OrdersResponse,
    RidersResponse,
    LocationsResponse,
    AssignResponse,
    ApiError,
    OrderStatus,
} from './types';

// ==========================================
// API Configuration
// ==========================================

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8080';

class ApiClient {
    private baseUrl: string;
    private token: string | null = null;

    constructor(baseUrl: string) {
        this.baseUrl = baseUrl;
    }

    setToken(token: string | null) {
        this.token = token;
    }

    private async request<T>(
        endpoint: string,
        options: RequestInit = {}
    ): Promise<T> {
        const headers: HeadersInit = {
            'Content-Type': 'application/json',
            ...(this.token && { Authorization: `Bearer ${this.token}` }),
            ...options.headers,
        };

        try {
            const response = await fetch(`${this.baseUrl}${endpoint}`, {
                ...options,
                headers,
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.message || `HTTP ${response.status}`);
            }

            return await response.json();
        } catch (err) {
            if (err instanceof Error) {
                throw err;
            }
            throw new Error('Unable to connect to server');
        }
    }

    // ==========================================
    // Stats
    // ==========================================

    async getStats(): Promise<StatsResponse> {
        return this.request<StatsResponse>('/stats');
    }

    // ==========================================
    // Orders
    // ==========================================

    async getOrders(params?: {
        status?: OrderStatus;
        search?: string;
        page?: number;
        pageSize?: number;
    }): Promise<OrdersResponse> {
        const queryParams = new URLSearchParams();
        if (params?.status) queryParams.set('status', params.status);
        if (params?.search) queryParams.set('search', params.search);
        if (params?.page) queryParams.set('page', params.page.toString());
        if (params?.pageSize) queryParams.set('pageSize', params.pageSize.toString());

        const query = queryParams.toString();
        return this.request<OrdersResponse>(`/orders${query ? `?${query}` : ''}`);
    }

    async getOrder(id: string): Promise<OrderDetail> {
        return this.request<OrderDetail>(`/orders/${id}`);
    }

    async trackOrder(id: string): Promise<OrderTrack> {
        return this.request<OrderTrack>(`/orders/${id}/track`);
    }

    async createOrder(data: {
        orderCode: string;
        studentName: string;
        studentEmail?: string;
        pickupLocation: string;
        deliveryLocation: string;
        priority: number;
        notes?: string;
    }): Promise<Order> {
        return this.request<Order>('/orders', {
            method: 'POST',
            body: JSON.stringify(data),
        });
    }

    async assignOrder(orderId: string, riderId: string): Promise<AssignResponse> {
        return this.request<AssignResponse>(`/orders/${orderId}/assign`, {
            method: 'POST',
            body: JSON.stringify({ riderId }),
        });
    }

    async unassignOrder(orderId: string): Promise<{ success: boolean; order: Order }> {
        return this.request(`/orders/${orderId}/unassign`, { method: 'POST' });
    }

    async markPickedUp(orderId: string): Promise<{ success: boolean; order: Order }> {
        return this.request(`/orders/${orderId}/picked-up`, { method: 'POST' });
    }

    async markDelivering(orderId: string): Promise<{ success: boolean; order: Order }> {
        return this.request(`/orders/${orderId}/delivering`, { method: 'POST' });
    }

    async markDelivered(orderId: string): Promise<{ success: boolean; order: Order }> {
        return this.request(`/orders/${orderId}/delivered`, { method: 'POST' });
    }

    async markFailed(orderId: string, reason?: string): Promise<{ success: boolean; order: Order }> {
        return this.request(`/orders/${orderId}/failed`, {
            method: 'POST',
            body: JSON.stringify({ reason }),
        });
    }

    async cancelOrder(id: string, reason?: string): Promise<{ success: boolean; order: Order }> {
        return this.request(`/orders/${id}/cancel`, {
            method: 'POST',
            body: JSON.stringify({ reason }),
        });
    }

    // ==========================================
    // Riders
    // ==========================================

    async getRiders(status?: string): Promise<Rider[]> {
        const query = status ? `?status=${status}` : '';
        const res = await this.request<RidersResponse>(`/riders${query}`);
        return res.riders;
    }

    async getRider(id: string): Promise<Rider> {
        return this.request<Rider>(`/riders/${id}`);
    }

    async getRiderOrders(riderCode?: string): Promise<OrdersResponse> {
        if (riderCode) {
            return this.request<OrdersResponse>(`/orders?riderCode=${riderCode}`);
        }
        return this.request<OrdersResponse>('/orders'); // Fallback (returns all, useful for debugging if code missing)
    }

    async updateRiderStatus(status: 'available' | 'offline'): Promise<Rider> {
        return this.request<Rider>('/rider/status', {
            method: 'PATCH',
            body: JSON.stringify({ status }),
        });
    }

    // ==========================================
    // Student
    // ==========================================

    async getStudentOrders(): Promise<OrdersResponse> {
        return this.request<OrdersResponse>('/student/orders');
    }

    // ==========================================
    // Locations
    // ==========================================

    async getLocations(): Promise<Location[]> {
        const res = await this.request<LocationsResponse>('/locations');
        return res.locations;
    }

    // ==========================================
    // Graph
    // ==========================================

    async getGraph(): Promise<{ adjacencyList: Record<string, Array<{ destination: string; distance: number }>>; locationCount: number }> {
        return this.request('/graph');
    }
}

export const apiClient = new ApiClient(API_BASE_URL);

// Legacy compatibility export (deprecated)
export const api = apiClient;

