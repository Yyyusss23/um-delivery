'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { getDriverToken, setDriverToken, clearDriverToken } from './token';
import { apiClient, API_BASE_URL } from '@/lib/api';
import { Driver } from '@/lib/types'; // Assumes Driver interface exists

interface DriverAuthContextType {
    driver: any | null; // Using any temporarily to match strict vs loose types, clean up later
    isLoading: boolean;
    isAuthenticated: boolean;
    login: (token: string, driverData: any) => void;
    logout: () => void;
    refreshDriver: () => Promise<void>;
}

const DriverAuthContext = createContext<DriverAuthContextType | undefined>(undefined);

export function DriverAuthProvider({ children }: { children: ReactNode }) {
    const [driver, setDriver] = useState<any | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const router = useRouter();

    useEffect(() => {
        // On mount, check if we have a driver token
        const token = getDriverToken();
        if (token) {
            refreshDriver().catch(() => {
                // If validation fails, clear it
                logout();
            });
        } else {
            setIsLoading(false);
        }
    }, []);

    const refreshDriver = async () => {
        setIsLoading(true);
        try {
            // We use the raw fetch here to ensure we send the DRIVER token
            // ignoring whatever apiClient might think is default
            const token = getDriverToken();
            if (!token) throw new Error('No token');

            const response = await fetch(`${API_BASE_URL}/drivers/me`, {
                headers: { Authorization: `Bearer ${token}` }
            });

            if (!response.ok) throw new Error('Failed to fetch driver profile');

            const data = await response.json();
            setDriver(data);
        } catch (err) {
            console.error('Driver auth check failed:', err);
            clearDriverToken();
            setDriver(null);
        } finally {
            setIsLoading(false);
        }
    };

    const login = (token: string, driverData: any) => {
        setDriverToken(token);
        setDriver(driverData);
        // Force reload / or router push? 
        // We'll let the component handle redirection, but updating state is immediate
    };

    const logout = () => {
        clearDriverToken();
        setDriver(null);
        router.replace('/driver/login');
    };

    return (
        <DriverAuthContext.Provider value={{ driver, isLoading, isAuthenticated: !!driver, login, logout, refreshDriver }}>
            {children}
        </DriverAuthContext.Provider>
    );
}

export function useDriverAuth() {
    const context = useContext(DriverAuthContext);
    if (context === undefined) {
        throw new Error('useDriverAuth must be used within a DriverAuthProvider');
    }
    return context;
}
