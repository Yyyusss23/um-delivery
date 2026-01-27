'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { DriverAuthProvider, useDriverAuth } from '@/lib/auth/DriverAuthContext';
import { Loader2 } from 'lucide-react';

function DriverGuardContent({ children }: { children: React.ReactNode }) {
    const { isAuthenticated, isLoading } = useDriverAuth();
    const router = useRouter();

    useEffect(() => {
        if (!isLoading && !isAuthenticated) {
            router.replace('/driver/login');
        }
    }, [isLoading, isAuthenticated, router]);

    if (isLoading || !isAuthenticated) {
        return (
            <div className="flex flex-col items-center justify-center min-h-screen bg-slate-50">
                <Loader2 className="h-8 w-8 animate-spin text-indigo-600 mb-4" />
                <h2 className="text-lg font-semibold text-slate-700">Loading Driver Profile...</h2>
            </div>
        );
    }

    return <>{children}</>;
}

export default function DriverGuard({ children }: { children: React.ReactNode }) {
    return (
        <DriverAuthProvider>
            <DriverGuardContent>{children}</DriverGuardContent>
        </DriverAuthProvider>
    );
}
