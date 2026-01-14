import { StatusBadge, StatusType } from './StatusBadge';
import { Store, Clock, DollarSign, MapPin, ChevronRight } from 'lucide-react';

export interface OrderItem {
  name: string;
  quantity: number;
  price?: number;
}

export interface OrderCardProps {
  orderNumber: string;
  restaurantName: string;
  restaurantLogo?: string;
  items: OrderItem[];
  status: StatusType;
  totalAmount: number;
  estimatedTime?: string;
  deliveredTime?: string;
  waitingTime?: string;
  actionLabel: string;
  onAction?: () => void;
}

export function OrderCard({
  orderNumber,
  restaurantName,
  restaurantLogo,
  items,
  status,
  totalAmount,
  estimatedTime,
  deliveredTime,
  waitingTime,
  actionLabel,
  onAction,
}: OrderCardProps) {
  return (
    <div className="w-full max-w-[350px] bg-white rounded-xl p-4 border border-gray-200 shadow-sm hover:shadow-md transition-shadow duration-200">
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <div className="text-xs text-gray-500 font-medium mb-1">Order Number</div>
          <div className="font-semibold text-gray-900">{orderNumber}</div>
        </div>
        <StatusBadge status={status} size="sm" />
      </div>

      {/* Restaurant Info */}
      <div className="flex items-center gap-3 mb-4 pb-4 border-b border-gray-100">
        <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-blue-100 to-blue-200 flex items-center justify-center flex-shrink-0">
          {restaurantLogo ? (
            <img src={restaurantLogo} alt={restaurantName} className="w-full h-full rounded-lg object-cover" />
          ) : (
            <Store className="w-6 h-6 text-blue-600" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <div className="font-semibold text-gray-900 truncate">{restaurantName}</div>
          <div className="text-xs text-gray-500 flex items-center gap-1 mt-0.5">
            <MapPin className="w-3 h-3" />
            <span>Campus Delivery</span>
          </div>
        </div>
      </div>

      {/* Order Items */}
      <div className="mb-4">
        <div className="text-xs text-gray-500 font-medium mb-2">Order Items</div>
        <div className="space-y-1.5">
          {items.map((item, index) => (
            <div key={index} className="flex items-start justify-between text-sm">
              <div className="flex-1">
                <span className="text-gray-700">{item.quantity}x</span>
                <span className="text-gray-900 ml-2">{item.name}</span>
              </div>
              {item.price && (
                <span className="text-gray-600 font-medium ml-2">
                  ${item.price.toFixed(2)}
                </span>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Time Info */}
      {(estimatedTime || deliveredTime || waitingTime) && (
        <div className="mb-4 p-3 bg-gray-50 rounded-lg">
          <div className="flex items-center gap-2 text-sm">
            <Clock className="w-4 h-4 text-gray-500" />
            {estimatedTime && (
              <span className="text-gray-900 font-medium">
                Estimated delivery: <span className="text-blue-600">{estimatedTime}</span>
              </span>
            )}
            {deliveredTime && (
              <span className="text-gray-600">
                Delivered at {deliveredTime}
              </span>
            )}
            {waitingTime && (
              <span className="text-gray-600">
                Waiting for {waitingTime}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Total Amount */}
      <div className="flex items-center justify-between mb-4 pb-4 border-b border-gray-100">
        <div className="flex items-center gap-2 text-gray-600">
          <DollarSign className="w-4 h-4" />
          <span className="text-sm font-medium">Total Amount</span>
        </div>
        <div className="text-lg font-bold text-gray-900">
          ${totalAmount.toFixed(2)}
        </div>
      </div>

      {/* Action Button */}
      <button
        onClick={onAction}
        className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 px-4 rounded-lg flex items-center justify-center gap-2 transition-colors duration-200"
      >
        <span>{actionLabel}</span>
        <ChevronRight className="w-4 h-4" />
      </button>
    </div>
  );
}
