import { MapPin, DollarSign, Clock } from 'lucide-react';

interface AvailableOrder {
  id: string;
  restaurant: string;
  distance: string;
  payout: string;
  estimatedTime: string;
}

export function AvailableOrders() {
  const orders: AvailableOrder[] = [
    { id: '#UM-0167', restaurant: 'Nasi Lemak Corner', distance: '0.8km', payout: '$8.50', estimatedTime: '15 mins' },
    { id: '#UM-0168', restaurant: 'Western Grill', distance: '1.2km', payout: '$10.00', estimatedTime: '20 mins' },
    { id: '#UM-0169', restaurant: 'Pizza Palace', distance: '0.5km', payout: '$7.50', estimatedTime: '12 mins' },
  ];

  return (
    <div>
      {/* Section Header */}
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-lg font-bold text-gray-900">Available Orders</h2>
        <span className="px-2 py-1 bg-blue-100 text-blue-700 text-xs font-semibold rounded-full">
          5 nearby
        </span>
      </div>

      {/* Order Cards */}
      <div className="space-y-3">
        {orders.map((order) => (
          <div key={order.id} className="bg-white rounded-lg p-4 border border-gray-200 shadow-sm">
            {/* Order Header */}
            <div className="flex items-start justify-between mb-3">
              <div>
                <div className="text-xs text-gray-500 mb-1">{order.id}</div>
                <div className="font-semibold text-gray-900 mb-2">{order.restaurant}</div>
              </div>
              <div className="text-right">
                <div className="text-lg font-bold text-green-600">{order.payout}</div>
              </div>
            </div>

            {/* Order Details */}
            <div className="flex items-center gap-4 mb-3 text-xs text-gray-600">
              <div className="flex items-center gap-1">
                <MapPin className="w-3 h-3" />
                <span>{order.distance}</span>
              </div>
              <div className="flex items-center gap-1">
                <Clock className="w-3 h-3" />
                <span>{order.estimatedTime}</span>
              </div>
            </div>

            {/* Accept Button */}
            <button className="w-full min-h-[44px] bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 px-4 rounded-lg transition-colors active:scale-95">
              Accept Order
            </button>
          </div>
        ))}
      </div>

      {/* View More Button */}
      <button className="w-full mt-3 min-h-[44px] py-2.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors">
        View All Available Orders
      </button>
    </div>
  );
}
