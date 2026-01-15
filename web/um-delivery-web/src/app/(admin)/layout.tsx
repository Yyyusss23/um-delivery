'use client';

import { RoleGuard } from '@/components/auth/AuthProvider';
import { AdminSidebar } from '@/components/layout/AdminSidebar';
import { OfflineBanner } from '@/components/states/UIStates';
import {
    CommandPalette,
    useCommandPalette,
    KeyboardShortcutsOverlay,
    useKeyboardShortcutsOverlay
} from '@/components/ui/CommandPalette';
import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';

// ==========================================
// G-Chord Navigation Hook
// ==========================================

function useGChordNavigation() {
    const router = useRouter();
    const pendingGRef = useRef(false);
    const timeoutRef = useRef<NodeJS.Timeout | null>(null);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            // Ignore if in input
            if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
                return;
            }

            // If G was pressed and waiting for second key
            if (pendingGRef.current) {
                pendingGRef.current = false;
                if (timeoutRef.current) clearTimeout(timeoutRef.current);

                switch (e.key.toLowerCase()) {
                    case 'd':
                        e.preventDefault();
                        router.push('/dashboard');
                        break;
                    case 'o':
                        e.preventDefault();
                        router.push('/orders');
                        break;
                    case 'p':
                        e.preventDefault();
                        router.push('/dispatch');
                        break;
                    case 'r':
                        e.preventDefault();
                        router.push('/riders');
                        break;
                    case 'm':
                        e.preventDefault();
                        router.push('/map');
                        break;
                    case 'c':
                        e.preventDefault();
                        router.push('/components');
                        break;
                }
                return;
            }

            // Check for 'G' key press to start chord
            if (e.key.toLowerCase() === 'g' && !e.metaKey && !e.ctrlKey && !e.altKey) {
                pendingGRef.current = true;
                // Timeout to reset if no second key within 1s
                timeoutRef.current = setTimeout(() => {
                    pendingGRef.current = false;
                }, 1000);
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            if (timeoutRef.current) clearTimeout(timeoutRef.current);
        };
    }, [router]);
}

export default function AdminLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const [isOffline, setIsOffline] = useState(false);
    const commandPalette = useCommandPalette();
    const shortcuts = useKeyboardShortcutsOverlay();

    // Enable G-chord navigation
    useGChordNavigation();

    return (
        <RoleGuard allowedRoles={['admin']}>
            <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-indigo-50/30">
                <AdminSidebar />
                <main className="md:ml-64 p-4 md:p-8 pt-16 md:pt-8 transition-all duration-300">
                    {children}
                </main>

                {/* Global Overlays */}
                <CommandPalette
                    isOpen={commandPalette.isOpen}
                    onClose={commandPalette.close}
                />
                <KeyboardShortcutsOverlay
                    isOpen={shortcuts.isOpen}
                    onClose={shortcuts.close}
                />

                {isOffline && <OfflineBanner onRetry={() => setIsOffline(false)} />}
            </div>
        </RoleGuard>
    );
}


