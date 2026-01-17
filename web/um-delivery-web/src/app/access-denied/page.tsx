import Link from 'next/link';
import { AlertCircle } from 'lucide-react';

export default function AccessDeniedPage() {
    return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
            <div className="bg-white max-w-md w-full rounded-2xl shadow-xl p-8 text-center ring-1 ring-slate-900/5">
                <div className="mx-auto w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mb-6">
                    <AlertCircle className="h-8 w-8 text-red-600" />
                </div>

                <h1 className="text-2xl font-bold text-slate-900 mb-2">Access Denied</h1>
                <p className="text-slate-600 mb-8">
                    You don't have permission to view this page. Please log in with the appropriate account.
                </p>

                <div className="space-y-3">
                    <Link
                        href="/login"
                        className="block w-full py-2.5 bg-indigo-600 text-white rounded-xl font-medium hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-200"
                    >
                        Go to Login
                    </Link>
                    <Link
                        href="/"
                        className="block w-full py-2.5 text-slate-600 hover:text-slate-900 font-medium transition-colors"
                    >
                        Back to Home
                    </Link>
                </div>
            </div>
        </div>
    );
}
