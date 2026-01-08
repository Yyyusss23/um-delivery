export interface Location {
    id: string;
    code: string;
    name: string;
    type: string;
    createdAt: string;
}

export interface Route {
    id: string;
    from: string;
    to: string;
    distance: number;
    createdAt: string;
}

export interface Rider {
    id: string;
    riderCode: string;
    name: string;
    currentLocation: string | null;
    status: 'available' | 'delivering' | 'offline';
    createdAt: string;
}

export interface Order {
    id: string;
    orderCode: string;
    studentName: string;
    pickupLocation: string;
    deliveryLocation: string;
    priority: number;
    status: 'pending' | 'assigned' | 'delivering' | 'delivered' | 'cancelled';
    assignedRider: string | null;
    orderTime: number;
    createdAt: string;
    updatedAt: string;
}

export interface Stats {
    orders: {
        total: number;
        pending: number;
        assigned: number;
        delivering: number;
        delivered: number;
        cancelled: number;
    };
    urgentPending: number;
    riders: {
        total: number;
        available: number;
        delivering: number;
        offline: number;
    };
    locations: number;
}

export interface PathResult {
    path: string[];
    totalDistance: number;
}
