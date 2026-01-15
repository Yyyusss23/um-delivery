import { Phone, MessageCircle, Star, User, Bike } from 'lucide-react';

export function DriverInfoCard() {
  return (
    <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl border-2 border-green-200 p-4">
      <h2 className="text-sm font-semibold text-gray-900 mb-4">Your Driver</h2>

      {/* Driver Info */}
      <div className="flex items-center gap-3 mb-4">
        {/* Driver Photo */}
        <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center flex-shrink-0 border-4 border-white shadow-lg">
          <User className="w-8 h-8 text-white" />
        </div>

        {/* Driver Details */}
        <div className="flex-1">
          <h3 className="font-bold text-gray-900 mb-1">Ali Hassan</h3>
          <div className="flex items-center gap-1 mb-1">
            <Star className="w-3.5 h-3.5 text-yellow-500 fill-yellow-500" />
            <span className="text-sm font-semibold text-gray-900">4.8</span>
            <span className="text-xs text-gray-500">(245 deliveries)</span>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-gray-600">
            <Bike className="w-3.5 h-3.5" />
            <span>Motorcycle - ABC 1234</span>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="grid grid-cols-2 gap-3">
        <button className="min-h-[44px] bg-green-600 hover:bg-green-700 text-white font-semibold py-3 px-4 rounded-lg flex items-center justify-center gap-2 transition-colors active:scale-95">
          <Phone className="w-4 h-4" />
          <span>Call Driver</span>
        </button>
        <button className="min-h-[44px] bg-white border-2 border-green-300 text-green-700 font-semibold py-3 px-4 rounded-lg flex items-center justify-center gap-2 hover:bg-green-50 transition-colors active:scale-95">
          <MessageCircle className="w-4 h-4" />
          <span>Chat</span>
        </button>
      </div>
    </div>
  );
}
