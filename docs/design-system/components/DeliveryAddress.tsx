import { MapPin, Navigation } from 'lucide-react';

export function DeliveryAddress() {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4 mb-4">
      <h2 className="text-sm font-semibold text-gray-900 mb-4">Delivery Address</h2>

      <div className="flex gap-3">
        {/* Pin Icon */}
        <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
          <MapPin className="w-5 h-5 text-green-600" />
        </div>

        {/* Address Details */}
        <div className="flex-1">
          <div className="font-semibold text-gray-900 mb-1">Engineering Block A</div>
          <div className="text-sm text-gray-600 mb-3">Room 304</div>

          {/* Open in Maps Button */}
          <button className="flex items-center gap-2 text-sm text-green-600 font-medium hover:text-green-700 active:scale-95 transition-all">
            <Navigation className="w-4 h-4" />
            <span>Open in Maps</span>
          </button>
        </div>
      </div>
    </div>
  );
}
