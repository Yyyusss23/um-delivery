'use client';

import { RoleGuard } from '@/components/auth/AuthProvider';
import { StudentNav } from '@/components/layout/StudentNav';

export default function StudentLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <RoleGuard allowedRoles={['student']}>
            <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-indigo-50/30">
                <StudentNav />
                <main className="pt-20 pb-8 px-4">
                    <div className="max-w-4xl mx-auto">
                        {children}
                    </div>
                </main>
            </div>
        </RoleGuard>
    );
}
