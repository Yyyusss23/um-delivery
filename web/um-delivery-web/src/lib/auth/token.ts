
// SEPARATION OF CONCERNS:
// Users (Senders/Admins) use 'um_delivery_token'
// Drivers use 'um_delivery_driver_token' to prevent domain mismatch crashes.
export const USER_TOKEN_KEY = 'um_delivery_token';
export const DRIVER_TOKEN_KEY = 'um_delivery_driver_token';

// --- DRIVER HELPERS ---

export const getDriverToken = (): string | null => {
    if (typeof window === 'undefined') return null;
    const token = localStorage.getItem(DRIVER_TOKEN_KEY);
    return (token && token !== 'undefined' && token !== 'null') ? token : null;
};

export const setDriverToken = (token: string) => {
    if (typeof window === 'undefined') return;
    localStorage.setItem(DRIVER_TOKEN_KEY, token);
};

export const clearDriverToken = () => {
    if (typeof window === 'undefined') return;
    localStorage.removeItem(DRIVER_TOKEN_KEY);
};

// --- USER (ADMIN/SENDER) HELPERS ---

export const getUserToken = (): string | null => {
    if (typeof window === 'undefined') return null;
    const token = localStorage.getItem(USER_TOKEN_KEY);
    return (token && token !== 'undefined' && token !== 'null') ? token : null;
};

export const setUserToken = (token: string) => {
    if (typeof window === 'undefined') return;
    localStorage.setItem(USER_TOKEN_KEY, token);
};

export const clearUserToken = () => {
    if (typeof window === 'undefined') return;
    localStorage.removeItem(USER_TOKEN_KEY);
};

export const isProbablyJwt = (token: string | null): boolean => {
    if (!token) return false;
    const parts = token.split('.');
    return parts.length === 3;
};
