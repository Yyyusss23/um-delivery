import { ArrowLeft } from 'lucide-react';
import { StatusBadge } from './StatusBadge';

export function TrackingHeader() {
  return (
    <header className="bg-white border-b border-gray-200 px-4 py-3">
      <div className="flex items-center justify-between">
        {/* Back Button */}
        <button className="w-10 h-10 flex items-center justify-center hover:bg-gray-100 rounded-full transition-colors active:scale-95">
          <ArrowLeft className="w-5 h-5 text-gray-700" />
        </button>

        {/* Title */}
        <h1 className="text-lg font-bold text-gray-900">Track Order</h1>

        {/* Status Badge */}
        <StatusBadge status="in-transit" size="sm" />
      </div>
    </header>
  );
}
