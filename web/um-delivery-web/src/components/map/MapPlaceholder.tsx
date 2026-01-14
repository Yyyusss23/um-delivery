import { MapPin, AlertCircle } from 'lucide-react';

interface MapPlaceholderProps {
    className?: string;
    height?: string;
    state?: 'missing-key' | 'error' | 'loading';
}

export function MapPlaceholder({
    className = '',
    height = '500px',
    state = 'missing-key'
}: MapPlaceholderProps) {
    if (state === 'loading') {
        return (
            <div className={`flex items-center justify-center bg-slate-50/50 rounded-xl border border-slate-200 ${className}`} style={{ height }}>
                <div className="text-center">
                    <div className="w-10 h-10 border-4 border-indigo-500/30 border-t-indigo-600 rounded-full animate-spin mx-auto mb-4" />
                    <p className="text-slate-500 font-medium animate-pulse">Loading Campus Map...</p>
                </div>
            </div>
        );
    }

    const isMissingKey = state === 'missing-key';

    return (
        <div className={`relative overflow-hidden flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100 rounded-xl border border-slate-200 ${className}`} style={{ height }}>
            {/* Abstract Background Pattern */}
            <div className="absolute inset-0 opacity-[0.03]"
                style={{
                    backgroundImage: 'radial-gradient(#4f46e5 1px, transparent 1px)',
                    backgroundSize: '24px 24px'
                }}
            />

            <div className="relative z-10 max-w-md mx-auto text-center p-8">
                <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg rotate-3 transition-transform hover:rotate-6 ${isMissingKey ? 'bg-amber-100 text-amber-600' : 'bg-red-100 text-red-600'
                    }`}>
                    {isMissingKey ? (
                        <MapPin className="w-8 h-8" />
                    ) : (
                        <AlertCircle className="w-8 h-8" />
                    )}
                </div>

                <h3 className="text-xl font-bold text-slate-900 mb-2">
                    {isMissingKey ? 'Map Configuration Required' : 'Map Unavailable'}
                </h3>

                <p className="text-slate-500 mb-6 leading-relaxed">
                    {isMissingKey
                        ? 'To view the campus map, you need to configure the Google Maps API key in your environment variables.'
                        : 'We encountered an error while loading the map. Please look at the console for more details.'}
                </p>

                {isMissingKey && (
                    <div className="bg-white/80 backdrop-blur-sm p-4 rounded-lg border border-slate-200/60 shadow-sm text-left">
                        <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Required Variable</p>
                        <code className="block w-full bg-slate-100 px-3 py-2 rounded text-sm font-mono text-slate-700 select-all">
                            NEXT_PUBLIC_GOOGLE_MAPS_API_KEY
                        </code>
                        <p className="text-xs text-slate-500 mt-2">
                            Must start with <span className="font-mono text-indigo-600 bg-indigo-50 px-1 rounded">AIza</span>
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
}
