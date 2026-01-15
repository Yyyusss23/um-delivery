'use client';

import { RoleGuard } from '@/components/auth/AuthProvider';
import { DriverNav } from '@/components/layout/DriverNav';
import { SyncIndicator } from '@/components/ui/Controls';
import { useOfflineQueue } from '@/lib/realtime';

export default function DriverLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const { count } = useOfflineQueue();

    // Determine sync status based on queue count
    const syncStatus: 'synced' | 'pending' | 'failed' =
        count > 0 ? 'pending' : 'synced';

    return (
        <RoleGuard allowedRoles={['driver']}>
            <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-indigo-50/30">
                <DriverNav />

                {/* Sync Status Bar (when not synced) */}
                {syncStatus !== 'synced' && (
                    <div className="fixed top-16 left-0 right-0 z-40 px-4 py-2 bg-white border-b border-slate-200 shadow-sm">
                        <SyncIndicator
                            status={syncStatus}
                            pendingCount={count}
                        />
                    </div>
                )}

                <main className={`pt-16 pb-20 px-4 ${syncStatus !== 'synced' ? 'pt-28' : ''}`}>
                    {children}
                </main>
            </div>
        </RoleGuard>
    );
}
