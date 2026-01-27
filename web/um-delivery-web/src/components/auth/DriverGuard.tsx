'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getDriverToken, isProbablyJwt } from '@/lib/auth/token';
import { Loader2 } from 'lucide-react';

export default function DriverGuard({ children }: { children: React.ReactNode }) {
    const router = useRouter();
    const [isAuthorized, setIsAuthorized] = useState(false);

    useEffect(() => {
        const token = getDriverToken();
        if (!token || !isProbablyJwt(token)) {
            console.log('[DriverGuard] No valid token found, redirecting to login...');
            router.replace('/driver/login');
        } else {
            setIsAuthorized(true);
        }
    }, [router]);

    if (!isAuthorized) {
        return (
            <div className="flex flex-col items-center justify-center min-h-screen bg-slate-50">
                <Loader2 className="h-8 w-8 animate-spin text-indigo-600 mb-4" />
                <h2 className="text-lg font-semibold text-slate-700">Redirecting to login...</h2>
            </div>
        );
    }

    return <>{children}</>;
}
