// ==========================================
// Order Types
// ==========================================

export enum OrderStatus {
    PENDING = 'pending',
    ASSIGNED = 'assigned',
    PICKED_UP = 'picked_up',
    DELIVERING = 'delivering',
    DELIVERED = 'delivered',
    CANCELLED = 'cancelled',
    FAILED = 'failed',
}

export type Priority = 1 | 2 | 3;

export interface Order {
    id: string;
    orderCode: string;
    studentName: string;
    studentEmail?: string;
    studentId?: string;
    pickupLocation: string;
    pickupLocationCode: string;
    deliveryLocation: string;
    deliveryLocationCode: string;
    status: OrderStatus;
    priority: Priority;
    assignedRider?: string;
    assignedRiderCode?: string;
    orderTime: string;
    assignedTime?: string;
    pickedUpTime?: string;
    deliveredTime?: string;
    estimatedDelivery?: string;
    notes?: string;
}

export interface OrderTimeline {
    status: OrderStatus;
    timestamp: string;
    actor?: string;
    note?: string;
}

export interface OrderDetail extends Order {
    timeline: OrderTimeline[];
    route?: {
        path: string[];
        totalDistance: number;
        estimatedMinutes: number;
        coordinates: { lat: number; lng: number }[];
    };
}

export interface OrderTrack {
    orderId: string;
    status: OrderStatus;
    riderLocation?: { lat: number; lng: number };
    pickupCoords: { lat: number; lng: number };
    deliveryCoords: { lat: number; lng: number };
    estimatedArrival?: string;
    lastUpdate: string;
}

// ==========================================
// Rider Types
// ==========================================

export type RiderStatus = 'available' | 'delivering' | 'offline';

export interface Rider {
    id: string;
    riderCode: string;
    name: string;
    phone?: string;
    status: RiderStatus;
    currentLocation?: string;
    currentLocationCode?: string;
    currentCoords?: { lat: number; lng: number };
    activeOrderId?: string;
    todayDeliveries: number;
    rating?: number;
}

// ==========================================
// Location Types
// ==========================================

export type LocationType = 'food' | 'academic' | 'residential' | 'facility';

export interface Location {
    code: string;
    name: string;
    type: LocationType;
    coordinates?: { lat: number; lng: number };
    isActive: boolean;
}

// ==========================================
// User & Auth Types
// ==========================================

export type UserRole = 'admin' | 'rider' | 'student';

export interface User {
    id: string;
    email?: string;
    name: string;
    role: UserRole;
    riderId?: string; // For rider role
    studentId?: string; // For student role
}

export interface AuthState {
    user: User | null;
    isLoading: boolean;
    isAuthenticated: boolean;
}

// ==========================================
// API Response Types
// ==========================================

export interface ApiError {
    error: string;
    message: string;
    statusCode: number;
    details?: Record<string, string>;
}

export interface StatsResponse {
    orders: {
        total: number;
        pending: number;
        assigned: number;
        delivering: number;
        delivered: number;
        cancelled: number;
    };
    riders: {
        total: number;
        available: number;
        delivering: number;
        offline: number;
    };
    locations: number;
    urgentPending: number;
    todayDelivered: number;
    avgDeliveryTime: number;
}

export interface OrdersResponse {
    orders: Order[];
    total: number;
    page: number;
    pageSize: number;
}

export interface RidersResponse {
    riders: Rider[];
    count: number;
}

export interface LocationsResponse {
    locations: Location[];
    count: number;
}

export interface AssignResponse {
    success: boolean;
    order: Order;
    route: {
        path: string[];
        totalDistance: number;
    };
}

// ==========================================
// Action Permissions
// ==========================================

export const ORDER_ACTIONS = {
    CREATE: 'create',
    ASSIGN: 'assign',
    PICK_UP: 'pick_up',
    START_DELIVERY: 'start_delivery',
    COMPLETE: 'complete',
    FAIL: 'fail',
    CANCEL: 'cancel',
    REASSIGN: 'reassign',
} as const;

export type OrderAction = typeof ORDER_ACTIONS[keyof typeof ORDER_ACTIONS];

// Status transitions allowed
export const STATUS_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
    [OrderStatus.PENDING]: [OrderStatus.ASSIGNED, OrderStatus.CANCELLED],
    [OrderStatus.ASSIGNED]: [OrderStatus.PICKED_UP, OrderStatus.CANCELLED],
    [OrderStatus.PICKED_UP]: [OrderStatus.DELIVERING, OrderStatus.CANCELLED],
    [OrderStatus.DELIVERING]: [OrderStatus.DELIVERED, OrderStatus.FAILED],
    [OrderStatus.DELIVERED]: [],
    [OrderStatus.CANCELLED]: [],
    [OrderStatus.FAILED]: [],
};

// Action permissions by role and status
export const ACTION_PERMISSIONS: Record<OrderAction, {
    roles: UserRole[];
    statuses: OrderStatus[];
    ownOnly?: boolean;
}> = {
    create: { roles: ['admin', 'student'], statuses: [] },
    assign: { roles: ['admin'], statuses: [OrderStatus.PENDING] },
    pick_up: { roles: ['rider'], statuses: [OrderStatus.ASSIGNED], ownOnly: true },
    start_delivery: { roles: ['rider'], statuses: [OrderStatus.PICKED_UP], ownOnly: true },
    complete: { roles: ['rider'], statuses: [OrderStatus.DELIVERING], ownOnly: true },
    fail: { roles: ['admin', 'rider'], statuses: [OrderStatus.DELIVERING], ownOnly: true },
    cancel: { roles: ['admin', 'student'], statuses: [OrderStatus.PENDING, OrderStatus.ASSIGNED], ownOnly: true },
    reassign: { roles: ['admin'], statuses: [OrderStatus.ASSIGNED] },
};

// Check if user can perform action
export function canPerformAction(
    action: OrderAction,
    user: User,
    order: Order,
    isOwner: boolean = false
): boolean {
    const permission = ACTION_PERMISSIONS[action];
    if (!permission) return false;

    // Check role
    if (!permission.roles.includes(user.role)) return false;

    // Check status (skip for 'create' action)
    if (permission.statuses.length > 0 && !permission.statuses.includes(order.status)) {
        return false;
    }

    // Check ownership
    if (permission.ownOnly && user.role !== 'admin' && !isOwner) {
        return false;
    }

    return true;
}
