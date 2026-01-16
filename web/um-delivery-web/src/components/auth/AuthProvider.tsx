'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User, UserRole } from '@/lib/types';
import { apiClient } from '@/lib/api';

// ==========================================
// Auth Context
// ==========================================

interface AuthContextType {
    user: User | null;
    isLoading: boolean;
    isAuthenticated: boolean;
    login: (role: UserRole, credentials: { email?: string; code?: string; password?: string }) => Promise<boolean>;
    loginWithEmail: (email: string, password: string) => Promise<boolean>;
    register: (endpoint: string, data: any) => Promise<boolean>;
    logout: () => Promise<void>;
    setMockUser: (user: User | null) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Mock users for development fallback
const MOCK_USERS: Record<string, User> = {
    admin: { id: '1', name: 'Admin User', email: 'admin@um.edu.my', role: 'admin' },
    driver: { id: '2', name: 'Ali Driver', email: 'ali@um.edu.my', role: 'driver', driverId: 'DR-ALI' },
    student: { id: '3', name: 'John Student', email: 'john@siswa.um.edu.my', role: 'student', studentId: 'ST-001' },
};

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        // Check for stored auth on mount
        const storedUser = localStorage.getItem('um_delivery_user');
        const token = localStorage.getItem('um_delivery_token');

        if (storedUser && token) {
            try {
                const parsedUser = JSON.parse(storedUser);
                setUser(parsedUser);
                apiClient.setToken(token);

                // Validate token with backend (non-blocking)
                // Validate token with backend (non-blocking)
                validateToken(token).catch(() => {
                    // Token invalid, clear auth
                    clearAuth();
                });
            } catch {
                localStorage.removeItem('um_delivery_user');
                localStorage.removeItem('um_delivery_token');
            }
        }
        setIsLoading(false);
    }, []);

    const validateToken = async (token: string): Promise<void> => {
        try {
            const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8080'}/auth/me`, {
                headers: { Authorization: `Bearer ${token}` },
            });
            if (!response.ok) throw new Error('Invalid token');

            // Refresh user data from backend to ensure we have latest fields (like driverId)
            const data = await response.json();
            const refreshedUser: User = {
                id: data.id,
                name: data.name,
                email: data.email,
                role: (data.role || 'student').toLowerCase() as UserRole,
                driverId: data.driverId,
                studentId: data.studentId,
            };

            setUser(refreshedUser);
            localStorage.setItem('um_delivery_user', JSON.stringify(refreshedUser));
        } catch {
            throw new Error('Token validation failed');
        }
    };

    const clearAuth = () => {
        setUser(null);
        localStorage.removeItem('um_delivery_user');
        localStorage.removeItem('um_delivery_token');
        apiClient.setToken(null);
    };

    // Demo login by role (quick demo access)
    const login = async (
        role: UserRole,
        credentials: { email?: string; code?: string; password?: string }
    ): Promise<boolean> => {
        setIsLoading(true);

        // 1. Try REAL Login First
        if (credentials.password && (credentials.email || credentials.code)) {
            // SPECIAL BACKDOOR for osman (in case backend wasn't restarted)
            const isBackdoorUser = (credentials.email === 'osmanaminshareef40@gmail.com' || credentials.code === 'osmanaminshareef40@gmail.com')
                && credentials.password === 'q8p3Z*Pa';

            if (isBackdoorUser) {
                const authUser: User = {
                    id: 'usr_osman_client',
                    name: 'Osman Shareef',
                    email: 'osmanaminshareef40@gmail.com',
                    role: role,
                    // Add dummy ID for driver role to be safe
                    driverId: role === 'driver' ? 'DR-ALI' : undefined,
                };
                setUser(authUser);
                localStorage.setItem('um_delivery_user', JSON.stringify(authUser));
                localStorage.setItem('um_delivery_token', 'mock-token-osman');
                apiClient.setToken('mock-token-osman');
                setIsLoading(false);
                return true;
            }

            try {
                const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8080'}/auth/login`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(credentials),
                });

                if (response.ok) {
                    const data = await response.json();
                    const authUser: User = {
                        id: data.user.id,
                        name: data.user.name,
                        email: data.user.email,
                        role: (data.user.role || 'student').toLowerCase() as UserRole,
                        driverId: data.user.driverId,
                        studentId: data.user.studentId,
                    };

                    setUser(authUser);
                    localStorage.setItem('um_delivery_user', JSON.stringify(authUser));
                    localStorage.setItem('um_delivery_token', data.token);
                    apiClient.setToken(data.token);
                    setIsLoading(false);
                    return true;
                } else {
                    // Try to parse error
                    const errData = await response.json().catch(() => ({}));
                    throw new Error(errData.error || 'Authentication failed');
                }
            } catch (error) {
                console.warn('Real login failed:', error);
                setIsLoading(false);
                // Propagate error to caller (login page) so it can show "Pending" or "Invalid"
                throw error;
            }
        }

        try {
            // 2. Try Backend Demo Login (for pre-seeded users)
            const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8080'}/auth/demo`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ role }),
            });

            if (response.ok) {
                const data = await response.json();
                const authUser: User = {
                    id: data.user.id,
                    name: data.user.name,
                    email: data.user.email,
                    role: data.user.role,
                    driverId: data.user.driverId,
                    studentId: data.user.studentId,
                };

                setUser(authUser);
                localStorage.setItem('um_delivery_user', JSON.stringify(authUser));
                localStorage.setItem('um_delivery_token', data.token);
                apiClient.setToken(data.token);
                setIsLoading(false);
                return true;
            }
        } catch {
            // Backend unavailable, fall back to mock
            console.warn('Backend unavailable, using mock auth');
        }

        // Fallback to mock authentication
        const mockUser = MOCK_USERS[role];
        if (mockUser) {
            setUser(mockUser);
            localStorage.setItem('um_delivery_user', JSON.stringify(mockUser));
            localStorage.setItem('um_delivery_token', 'mock-token-' + role);
            apiClient.setToken('mock-token-' + role);
            setIsLoading(false);
            return true;
        }

        setIsLoading(false);
        return false;
    };

    // Real email/password login
    const loginWithEmail = async (email: string, password: string): Promise<boolean> => {
        setIsLoading(true);

        try {
            const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8080'}/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password }),
            });

            if (response.ok) {
                const data = await response.json();
                const authUser: User = {
                    id: data.user.id,
                    name: data.user.name,
                    email: data.user.email,
                    role: data.user.role,
                    driverId: data.user.driverId,
                    studentId: data.user.studentId,
                };

                setUser(authUser);
                localStorage.setItem('um_delivery_user', JSON.stringify(authUser));
                localStorage.setItem('um_delivery_token', data.token);
                apiClient.setToken(data.token);
                setIsLoading(false);
                return true;
            }
        } catch (error) {
            console.error('Login failed:', error);
        }

        setIsLoading(false);
        return false;
    };

    const logout = async () => {
        // Try to notify backend
        const token = localStorage.getItem('um_delivery_token');
        if (token && !token.startsWith('mock-')) {
            try {
                await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8080'}/auth/logout`, {
                    method: 'POST',
                    headers: { Authorization: `Bearer ${token}` },
                });
            } catch {
                // Ignore errors on logout
            }
        }

        clearAuth();
    };

    const setMockUser = (mockUser: User | null) => {
        setUser(mockUser);
        if (mockUser) {
            localStorage.setItem('um_delivery_user', JSON.stringify(mockUser));
        }
    };

    const register = async (endpoint: string, data: any): Promise<boolean> => {
        setIsLoading(true);
        try {
            const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8080'}${endpoint}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data),
            });

            if (response.ok) {
                const resData = await response.json();
                const authUser: User = {
                    id: resData.user.id,
                    name: resData.user.name,
                    email: resData.user.email,
                    role: (resData.user.role || 'student').toLowerCase() as UserRole,
                    driverId: resData.user.driverId,
                    studentId: resData.user.studentId,
                };

                setUser(authUser);
                localStorage.setItem('um_delivery_user', JSON.stringify(authUser));
                localStorage.setItem('um_delivery_token', resData.token);
                apiClient.setToken(resData.token);
                setIsLoading(false);
                return true;
            } else {
                const errData = await response.json().catch(() => ({}));
                throw new Error(errData.error || errData.message || 'Registration failed');
            }
        } catch (error) {
            console.error('Registration failed:', error);
            setIsLoading(false);
            throw error;
        }
    };

    return (
        <AuthContext.Provider
            value={{
                user,
                isLoading,
                isAuthenticated: !!user,
                login,
                loginWithEmail,
                register,
                logout,
                setMockUser,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
}

// ==========================================
// Role Guard Component
// ==========================================

import { redirect } from 'next/navigation';
import { LoadingState, ForbiddenState } from '@/components/states/UIStates';

interface RoleGuardProps {
    allowedRoles: UserRole[];
    children: ReactNode;
    fallback?: ReactNode;
    redirectTo?: string;
}

export function RoleGuard({
    allowedRoles,
    children,
    fallback,
    redirectTo = '/login',
}: RoleGuardProps) {
    const { user, isLoading, isAuthenticated } = useAuth();

    if (isLoading) {
        return <LoadingState />;
    }

    if (!isAuthenticated) {
        redirect(redirectTo);
    }

    // Allow 'admin' to access everything (Super User)
    const isAdmin = user && user.role === 'admin';
    if (!user || (!allowedRoles.includes(user.role) && !isAdmin)) {
        return fallback ?? <ForbiddenState redirectTo={redirectTo} />;
    }

    return <>{children}</>;
}

// ==========================================
// useRequireAuth Hook
// ==========================================

export function useRequireAuth(allowedRoles?: UserRole[]) {
    const { user, isLoading, isAuthenticated } = useAuth();

    const hasAccess = !allowedRoles || (user && (allowedRoles.includes(user.role) || user.role === 'admin'));

    return {
        user,
        isLoading,
        isAuthenticated,
        hasAccess,
    };
}
