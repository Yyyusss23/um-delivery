import {
    Order,
    OrderDetail,
    OrderTrack,
    Driver,
    Location,
    StatsResponse,
    OrdersResponse,
    DriversResponse,
    LocationsResponse,
    AssignResponse,
    ApiError,
    OrderStatus,
    Bid,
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
        description?: string;
        requiresCare?: boolean;
        offerPrice?: number;
        notes?: string;
    }): Promise<Order> {
        return this.request<Order>('/orders', {
            method: 'POST',
            body: JSON.stringify(data),
        });
    }

    async assignOrder(orderId: string, driverId: string): Promise<AssignResponse> {
        return this.request<AssignResponse>(`/orders/${orderId}/assign`, {
            method: 'POST',
            body: JSON.stringify({ driverId }),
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
    // Marketplace (Drivers)
    // ==========================================

    async getAvailableOrders(): Promise<Order[]> {
        return this.request<Order[]>('/orders/available');
    }

    async acceptOrder(orderId: string, driverId: string): Promise<{ success: boolean; order: Order }> {
        console.log(`[API] Accepting order ${orderId} with driverId: ${driverId}`);
        return this.request<{ success: boolean; order: Order }>(`/orders/${orderId}/accept`, {
            method: 'POST',
            body: JSON.stringify({ driverId }),
        });
    }

    // ==========================================
    // Bidding
    // ==========================================

    async getBids(orderId: string): Promise<Bid[]> {
        return this.request<Bid[]>(`/bids/order/${orderId}`);
    }

    async placeBid(orderId: string, driverId: string, amount: number): Promise<Bid> {
        console.log(`[API] Placing bid for ${orderId} by driver ${driverId} amount ${amount}`);
        return this.request<Bid>('/bids/place', {
            method: 'POST',
            body: JSON.stringify({ orderId, driverId, amount }),
        });
    }

    async acceptBid(bidId: string): Promise<Bid> {
        return this.request<Bid>(`/bids/${bidId}/accept`, {
            method: 'POST',
        });
    }

    async rejectBid(bidId: string): Promise<Bid> {
        return this.request<Bid>(`/bids/${bidId}/reject`, {
            method: 'POST',
        });
    }

    // ==========================================
    // Drivers
    // ==========================================

    async getDrivers(status?: string): Promise<Driver[]> {
        const query = status ? `?status=${status}` : '';
        const res = await this.request<DriversResponse>(`/drivers${query}`);
        return res.drivers;
    }

    async getDriver(id: string): Promise<Driver> {
        return this.request<Driver>(`/drivers/${id}`);
    }

    async getDriverOrders(driverCode?: string): Promise<OrdersResponse> {
        if (driverCode) {
            return this.request<OrdersResponse>(`/orders?driverCode=${driverCode}`);
        }
        return this.request<OrdersResponse>('/orders'); // Fallback
    }

    async addDriver(data: {
        plateNumber: string;
        name: string;
        email: string;
        phone: string;
        vehicleType: string;
        maxCapacity: number;
        vehiclePhoto: string;
        hasCarrierBag: boolean;
        currentLocation?: string
    }): Promise<Driver> {
        const res = await this.request<{ message: string; driver: Driver }>('/drivers/register', {
            method: 'POST',
            body: JSON.stringify(data),
        });
        return res.driver;
    }

    async updateDriver(id: string, updates: { status?: string; currentLocation?: string }): Promise<Driver> {
        const res = await this.request<{ message: string; driver: Driver }>(`/drivers/${id}`, {
            method: 'PATCH',
            body: JSON.stringify(updates),
        });
        return res.driver;
    }

    async approveDriver(id: string): Promise<Driver> {
        const res = await this.request<{ message: string; driver: Driver }>(`/drivers/${id}/approve`, {
            method: 'POST',
        });
        return res.driver;
    }

    async rejectDriver(id: string): Promise<Driver> {
        const res = await this.request<{ message: string; driver: Driver }>(`/drivers/${id}/reject`, {
            method: 'POST',
        });
        return res.driver;
    }

    async banDriver(id: string): Promise<Driver> {
        const res = await this.request<{ message: string; driver: Driver }>(`/drivers/${id}/ban`, {
            method: 'POST',
        });
        return res.driver;
    }

    async deleteDriver(id: string): Promise<void> {
        return this.request<void>(`/drivers/${id}`, {
            method: 'DELETE',
        });
    }

    async updateDriverStatus(status: 'available' | 'offline'): Promise<Driver> {
        return this.request<Driver>('/driver/status', {
            method: 'PATCH',
            body: JSON.stringify({ status }),
        });
    }

    async requestDriverUpdate(id: string, updates: Record<string, any>): Promise<Driver> {
        const res = await this.request<{ message: string; driver: Driver }>(`/drivers/${id}/request-update`, {
            method: 'POST',
            body: JSON.stringify(updates),
        });
        return res.driver;
    }

    async resolveDriverUpdate(id: string, action: 'approve' | 'reject'): Promise<Driver> {
        const res = await this.request<{ message: string; driver: Driver }>(`/drivers/${id}/resolve-update`, {
            method: 'POST',
            body: JSON.stringify({ action }),
        });
        return res.driver;
    }

    // ==========================================
    // Sender
    // ==========================================

    async getSenderOrders(): Promise<OrdersResponse> {
        return this.request<OrdersResponse>('/orders');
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

    // ==========================================
    // Analytics
    // ==========================================

    async getRevenueStats(): Promise<any[]> {
        return this.request<any[]>('/stats/revenue');
    }

    async getActivityStats(): Promise<any[]> {
        return this.request<any[]>('/stats/activity');
    }

    async getDriverPerformance(): Promise<any[]> {
        return this.request<any[]>('/stats/performance');
    }

    // ==========================================
    // Ratings
    // ==========================================

    async submitRating(
        orderId: string,
        raterType: 'sender' | 'driver',
        rating: number,
        comment?: string
    ): Promise<{ success: boolean; rating: any }> {
        return this.request(`/orders/${orderId}/rate`, {
            method: 'POST',
            body: JSON.stringify({ raterType, rating, comment }),
        });
    }

    async getOrderRatings(orderId: string): Promise<{
        ratings: any[];
        senderRated: boolean;
        driverRated: boolean;
    }> {
        return this.request(`/orders/${orderId}/ratings`);
    }
}

export const apiClient = new ApiClient(API_BASE_URL);

// Legacy compatibility export (deprecated)
export const api = apiClient;
