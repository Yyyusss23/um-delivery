import { z } from 'zod';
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
// Zod Schemas (Runtime Validation)
// ==========================================

export const LocationSchema = z.object({
    code: z.string(),
    name: z.string(),
    latitude: z.number(),
    longitude: z.number(),
    category: z.string().optional(),
});

export const DriverSchema = z.object({
    id: z.string().uuid().optional(),
    driverCode: z.string(),
    name: z.string().nullable().transform(v => v || ''),
    email: z.string().email(),
    phone: z.string(),
    plateNumber: z.string(),
    vehicleType: z.string(),
    status: z.string(),
    rating: z.number().optional(),
    currentLocation: LocationSchema.optional().nullable(),
});

export const OrderSchema = z.object({
    id: z.string().uuid(),
    orderCode: z.string(),
    studentName: z.string(),
    pickupLocation: z.string().nullable().transform(v => v ?? ""),
    pickupLocationCode: z.string().nullable().transform(v => v ?? ""),
    deliveryLocation: z.string().nullable().transform(v => v ?? ""),
    deliveryLocationCode: z.string().nullable().transform(v => v ?? ""),
    priority: z.union([z.literal(1), z.literal(2), z.literal(3)]),
    description: z.string().optional(),
    requiresCare: z.boolean(),
    offerPrice: z.number().optional(),
    status: z.nativeEnum(OrderStatus),
    assignedDriver: z.string().nullable().optional().transform(v => v ?? undefined),

    // Transform Timestamps to ISO Strings (Backend sends Long, Interface expects String)
    orderTime: z.union([z.string(), z.number(), z.date()]).nullable().optional().transform(v => {
        if (v === null || v === undefined) return undefined;
        if (typeof v === 'number') return new Date(v).toISOString();
        if (v instanceof Date) return v.toISOString();
        return v;
    }),
    assignedTime: z.union([z.string(), z.number(), z.date()]).nullable().optional().transform(v => {
        if (v === null || v === undefined) return undefined;
        if (typeof v === 'number') return new Date(v).toISOString();
        if (v instanceof Date) return v.toISOString();
        return v;
    }),
    pickedUpTime: z.union([z.string(), z.number(), z.date()]).nullable().optional().transform(v => {
        if (v === null || v === undefined) return undefined;
        if (typeof v === 'number') return new Date(v).toISOString();
        if (v instanceof Date) return v.toISOString();
        return v;
    }),
    deliveredTime: z.union([z.string(), z.number(), z.date()]).nullable().optional().transform(v => {
        if (v === null || v === undefined) return undefined;
        if (typeof v === 'number') return new Date(v).toISOString();
        if (v instanceof Date) return v.toISOString();
        return v;
    }),
    estimatedDelivery: z.union([z.string(), z.number(), z.date()]).nullable().optional().transform(v => {
        if (v === null || v === undefined) return undefined;
        if (typeof v === 'number') return new Date(v).toISOString();
        if (v instanceof Date) return v.toISOString();
        return v;
    }),

    createdAt: z.string().datetime({ offset: true }).optional(),
    updatedAt: z.string().datetime({ offset: true }).optional(),
});

export const OrdersResponseSchema = z.object({
    orders: z.array(OrderSchema),
    count: z.number().optional(), // Backend sends count
    total: z.number().optional(),
    page: z.number().optional(),
    pageSize: z.number().optional(),
}).transform(data => ({
    orders: data.orders,
    // Ensure frontend contract is met by defaulting missing fields
    total: data.total ?? data.count ?? data.orders.length,
    page: data.page ?? 1,
    pageSize: data.pageSize ?? Math.max(data.orders.length, 10),
    count: data.count ?? data.orders.length
}));

// ==========================================
// API Configuration
// ==========================================

export const API_BASE_URL = (() => {
    const url = process.env.NEXT_PUBLIC_API_BASE_URL;
    if (!url && process.env.NODE_ENV === 'production') {
        throw new Error('NEXT_PUBLIC_API_BASE_URL is not defined in production environment');
    }
    return url || 'http://localhost:8080';
})();

class ApiClient {
    private baseUrl: string;

    constructor(baseUrl: string) {
        this.baseUrl = baseUrl;
    }

    private async request<T>(
        endpoint: string,
        options: RequestInit = {}
    ): Promise<T> {
        // TOKEN STRATEGY: Namespace-based separation
        // Drivers have their own isolated token storage to prevent Admin/Sender collisions.
        let activeToken: string | null = null;

        // Define driver-exclusive namespaces
        // Define driver-exclusive namespaces
        const isDriverEndpoint =
            endpoint.startsWith('/driver/') || // Singular with slash to avoid matching /drivers (Admin)
            endpoint.startsWith('/drivers/me') || // Specific Driver Profile
            endpoint.startsWith('/bids') ||
            endpoint.includes('/marketplace') ||
            endpoint.includes('driverId=') || // Heuristic for driver orders
            endpoint.includes('driverId=') || // Heuristic for driver orders
            endpoint.includes('driverCode=') ||
            endpoint.includes('scope=driver'); // Explicit scope hint

        if (isDriverEndpoint) {
            // Strict Mode: Only use Driver Token for Driver Endpoints
            if (typeof window !== 'undefined') {
                activeToken = localStorage.getItem('um_delivery_driver_token');
            }
        } else {
            // Strict Mode: Only use User Token for Admin/Sender Endpoints
            if (typeof window !== 'undefined') {
                activeToken = localStorage.getItem('um_delivery_token');
            }
        }

        // GUARD: Prevent protected calls without token
        const protectedPrefixes = ['/driver/', '/orders', '/marketplace', '/stats', '/bids'];
        const isProtected = protectedPrefixes.some(p => endpoint.startsWith(p));

        // Exception: /drivers/register is public
        if (isProtected && !activeToken && !endpoint.includes('/register') && !endpoint.includes('/login')) {
            console.warn(`[API] Blocked unauthenticated request to ${endpoint}`);
            // Fix: Differentiate error type based on expected role
            if (isDriverEndpoint) {
                throw new Error('NO_DRIVER_TOKEN');
            } else {
                throw new Error('NO_AUTH_TOKEN');
            }
        }

        const headers: HeadersInit = {
            'Content-Type': 'application/json',
            ...(activeToken && { Authorization: `Bearer ${activeToken}` }),
            ...options.headers,
        };

        try {
            const response = await fetch(`${this.baseUrl}${endpoint}`, {
                ...options,
                headers,
            });

            if (response.status === 204) {
                return {} as T;
            }

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));

                // CRITICAL FIX: Handle 401 by clearing token and redirecting
                if (response.status === 401) {
                    console.error('[API] Unauthorized (401). Clearing token and redirecting.');
                    if (typeof window !== 'undefined') {
                        if (isDriverEndpoint) {
                            localStorage.removeItem('um_delivery_driver_token');
                            // Force redirect to driver login if appropriate
                            if (!window.location.pathname.includes('/login')) {
                                window.location.href = '/driver/login';
                            }
                        } else {
                            localStorage.removeItem('um_delivery_token');
                            if (!window.location.pathname.includes('/login')) {
                                window.location.href = '/login';
                            }
                        }
                    }
                    throw new Error('SESSION_EXPIRED');
                }

                if (response.status === 403) {
                    console.error('[API] Access Denied (403). Token Valid but Forbidden.', activeToken);
                }

                if (response.status === 409) {
                    throw new Error("CONCURRENCY_ERROR: Data was updated by another user.");
                }

                throw new Error(errorData.message || errorData.error || `HTTP ${response.status}`);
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

    async trackOrder(id: string, asDriver: boolean = false): Promise<OrderTrack> {
        return this.request<OrderTrack>(`/orders/${id}/track${asDriver ? '?scope=driver' : ''}`);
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
        return this.request(`/orders/${orderId}/picked-up?scope=driver`, { method: 'POST' });
    }

    async markDelivering(orderId: string): Promise<{ success: boolean; order: Order }> {
        return this.request(`/orders/${orderId}/delivering?scope=driver`, { method: 'POST' });
    }

    async markDelivered(orderId: string): Promise<{ success: boolean; order: Order }> {
        return this.request(`/orders/${orderId}/delivered?scope=driver`, { method: 'POST' });
    }

    async markFailed(orderId: string, reason?: string): Promise<{ success: boolean; order: Order }> {
        return this.request(`/orders/${orderId}/failed?scope=driver`, {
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
        return this.request<Order[]>('/marketplace/available');
    }

    async acceptOrder(orderId: string, driverId: string): Promise<{ success: boolean; order: Order }> {
        console.log(`[API] Accepting order ${orderId} with driverId: ${driverId}`);
        return this.request<{ success: boolean; order: Order }>(`/marketplace/${orderId}/accept`, {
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

    async getDriverOrders(driverIdOrCode?: string): Promise<OrdersResponse> {
        if (!driverIdOrCode) {
            // Safety: Return empty list if no identifier provided (prevents leaking all orders)
            return { orders: [], total: 0, page: 1, pageSize: 10 };
        }

        // Check if input looks like a UUID (simple length check or hyphen check)
        const isUuid = driverIdOrCode.length > 20 && driverIdOrCode.includes('-');

        if (isUuid) {
            const data = await this.request<OrdersResponse>(`/orders?driverId=${driverIdOrCode}`);
            try {
                return OrdersResponseSchema.parse(data);
            } catch (e) {
                console.error("Zod Validation Error in getDriverOrders:", e);
                // Return data anyway to not break UI if schema mismatch is minor, but log it.
                // Or throw? Principal Engineer decision: Fail fast in Dev, Log in Prod.
                // For now, let's throw to ensure strict contract.
                throw e;
            }
        } else {
            const data = await this.request<OrdersResponse>(`/orders?driverCode=${driverIdOrCode}`);
            return OrdersResponseSchema.parse(data);
        }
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

    async uploadDriverDocument(file: File, type: 'photo' | 'papers'): Promise<{ success: boolean; message: string; type: string }> {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('type', type);

        // Uses standard fetch because we need FormData handling (not JSON)
        // Manual auth header construction
        // Fix: Use correct token (Priority: Local method arg > Driver Token > Global Token)
        // Strict Mode applied here too
        let token: string | null = null;
        if (typeof window !== 'undefined') {
            token = localStorage.getItem('um_delivery_driver_token');
        }

        if (!token) {
            throw new Error('NO_DRIVER_TOKEN');
        }

        const res = await fetch(`${this.baseUrl}/driver/documents/upload`, {
            method: 'POST',
            headers: {
                ...(token && { Authorization: `Bearer ${token}` }),
                // Do NOT set Content-Type: multipart/form-data, browser sets it with boundary
            },
            body: formData,
        });

        if (!res.ok) {
            const error = await res.json().catch(() => ({}));

            if (res.status === 401) {
                console.error('[API] Unauthorized (401) during upload. Clearing driver token.');
                if (typeof window !== 'undefined') {
                    localStorage.removeItem('um_delivery_driver_token');
                    if (!window.location.pathname.includes('/login')) {
                        window.location.href = '/driver/login';
                    }
                }
                throw new Error('SESSION_EXPIRED');
            }

            throw new Error(error.error || error.message || 'Upload failed');
        }

        return await res.json();
    }

    async getDriverDocuments(): Promise<{
        driverId: string;
        vehiclePhotoUrl: string | null;
        hasVehiclePhoto: boolean;
        vehiclePapers: string | null;
        hasVehiclePapers: boolean;
    }> {
        return this.request('/driver/documents');
    }

    async deleteDriverDocument(type: 'photo' | 'papers'): Promise<{ success: boolean; message: string; type: string }> {
        return this.request(`/driver/documents/${type}`, { method: 'DELETE' });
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
