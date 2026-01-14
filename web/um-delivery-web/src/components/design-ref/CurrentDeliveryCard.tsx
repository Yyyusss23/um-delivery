import { StatusBadge } from './StatusBadge';
import { Navigation, Phone, MapPin, Store, Clock, CheckCircle } from 'lucide-react';

export function CurrentDeliveryCard() {
  return (
    <div className="bg-gradient-to-br from-cyan-50 to-blue-50 rounded-xl p-4 border-2 border-cyan-200 shadow-md">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <div className="text-xs text-gray-600 mb-1">Current Delivery</div>
          <div className="font-bold text-gray-900">#UM-2024-0166</div>
        </div>
        <StatusBadge status="in-transit" size="sm" />
      </div>

      {/* Student Info */}
      <div className="bg-white rounded-lg p-3 mb-4">
        <div className="flex items-center gap-2 mb-1">
          <div className="w-8 h-8 bg-gradient-to-br from-purple-400 to-purple-500 rounded-full flex items-center justify-center text-white text-sm font-semibold">
            AC
          </div>
          <div>
            <div className="text-sm font-semibold text-gray-900">Alice Chen</div>
            <div className="text-xs text-gray-500">Student</div>
          </div>
        </div>
      </div>

      {/* Locations */}
      <div className="space-y-3 mb-4">
        {/* Pickup Location */}
        <div className="flex gap-3">
          <div className="flex-shrink-0 w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
            <Store className="w-4 h-4 text-green-600" />
          </div>
          <div className="flex-1">
            <div className="text-xs text-gray-500 mb-0.5">Pickup from</div>
            <div className="text-sm font-semibold text-gray-900">Bangkok Street Food</div>
          </div>
        </div>

        {/* Delivery Location */}
        <div className="flex gap-3">
          <div className="flex-shrink-0 w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
            <MapPin className="w-4 h-4 text-blue-600" />
          </div>
          <div className="flex-1">
            <div className="text-xs text-gray-500 mb-0.5">Deliver to</div>
            <div className="text-sm font-semibold text-gray-900">Engineering Block A</div>
          </div>
        </div>
      </div>

      {/* Progress Indicator */}
      <div className="bg-white rounded-lg p-3 mb-4">
        <div className="flex items-center justify-between mb-2">
          <div className="flex flex-col items-center">
            <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center mb-1">
              <CheckCircle className="w-5 h-5 text-white" />
            </div>
            <span className="text-xs font-medium text-green-600">Picked Up</span>
          </div>

          <div className="flex-1 h-0.5 bg-cyan-500 mx-2 mt-[-16px]"></div>

          <div className="flex flex-col items-center">
            <div className="w-8 h-8 bg-cyan-500 rounded-full flex items-center justify-center mb-1 animate-pulse">
              <Navigation className="w-5 h-5 text-white" />
            </div>
            <span className="text-xs font-medium text-cyan-600">In Transit</span>
          </div>

          <div className="flex-1 h-0.5 bg-gray-200 mx-2 mt-[-16px]"></div>

          <div className="flex flex-col items-center">
            <div className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center mb-1">
              <CheckCircle className="w-5 h-5 text-gray-400" />
            </div>
            <span className="text-xs font-medium text-gray-400">Delivered</span>
          </div>
        </div>
      </div>

      {/* Timer */}
      <div className="bg-white rounded-lg p-3 mb-4 flex items-center justify-center gap-2">
        <Clock className="w-4 h-4 text-cyan-600" />
        <span className="text-sm font-semibold text-gray-900">Est. 8 mins</span>
      </div>

      {/* Action Buttons */}
      <div className="grid grid-cols-2 gap-3">
        <button className="min-h-[44px] bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-4 rounded-lg flex items-center justify-center gap-2 transition-colors active:scale-95">
          <Navigation className="w-4 h-4" />
          <span>Navigate</span>
        </button>
        <button className="min-h-[44px] bg-white border-2 border-gray-300 text-gray-700 font-semibold py-3 px-4 rounded-lg flex items-center justify-center gap-2 hover:bg-gray-50 transition-colors active:scale-95">
          <Phone className="w-4 h-4" />
          <span>Contact</span>
        </button>
      </div>
    </div>
  );
}
