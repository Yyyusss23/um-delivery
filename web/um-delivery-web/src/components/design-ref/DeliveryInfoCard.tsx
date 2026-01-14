import { Store, ChevronDown, Clock, DollarSign } from 'lucide-react';
import { useState } from 'react';

export function DeliveryInfoCard() {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4">
      <h2 className="text-sm font-semibold text-gray-900 mb-4">Delivery Information</h2>

      {/* Order Number */}
      <div className="mb-4">
        <div className="text-xs text-gray-500 mb-1">Order Number</div>
        <div className="font-semibold text-gray-900">#UM-2024-0166</div>
      </div>

      {/* Restaurant */}
      <div className="flex items-center gap-3 mb-4 pb-4 border-b border-gray-100">
        <div className="w-12 h-12 bg-gradient-to-br from-orange-100 to-orange-200 rounded-lg flex items-center justify-center flex-shrink-0">
          <Store className="w-6 h-6 text-orange-600" />
        </div>
        <div className="flex-1">
          <div className="font-semibold text-gray-900">Bangkok Street Food</div>
          <div className="text-xs text-gray-500">Thai Cuisine</div>
        </div>
      </div>

      {/* Items Summary */}
      <div className="mb-4">
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="w-full flex items-center justify-between text-left"
        >
          <div>
            <div className="text-xs text-gray-500 mb-1">Order Items</div>
            <div className="text-sm text-gray-900">2x Pad Thai, 1x Spring Rolls</div>
          </div>
          <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform ${
            isExpanded ? 'rotate-180' : ''
          }`} />
        </button>

        {/* Expanded Items List */}
        {isExpanded && (
          <div className="mt-3 pt-3 border-t border-gray-100 space-y-2">
            <div className="flex items-start justify-between text-sm">
              <div className="flex-1">
                <span className="text-gray-700">2x</span>
                <span className="text-gray-900 ml-2">Pad Thai</span>
              </div>
              <span className="text-gray-600 font-medium">$7.00</span>
            </div>
            <div className="flex items-start justify-between text-sm">
              <div className="flex-1">
                <span className="text-gray-700">1x</span>
                <span className="text-gray-900 ml-2">Spring Rolls</span>
              </div>
              <span className="text-gray-600 font-medium">$4.50</span>
            </div>
          </div>
        )}
      </div>

      {/* Estimated Arrival & Total */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-blue-50 rounded-lg p-3">
          <div className="flex items-center gap-2 mb-1">
            <Clock className="w-4 h-4 text-blue-600" />
            <span className="text-xs text-blue-700">Est. Arrival</span>
          </div>
          <div className="text-lg font-bold text-blue-600">8 minutes</div>
        </div>

        <div className="bg-green-50 rounded-lg p-3">
          <div className="flex items-center gap-2 mb-1">
            <DollarSign className="w-4 h-4 text-green-600" />
            <span className="text-xs text-green-700">Total</span>
          </div>
          <div className="text-lg font-bold text-green-600">$18.50</div>
        </div>
      </div>
    </div>
  );
}
