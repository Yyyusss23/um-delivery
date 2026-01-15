import { User, DollarSign, Package } from 'lucide-react';
import { useState } from 'react';

export function DriverStatusBar() {
  const [isOnline, setIsOnline] = useState(true);

  return (
    <div className="bg-gradient-to-r from-blue-600 to-blue-700 px-4 py-4 text-white">
      {/* Status Toggle and Driver Info */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          {/* Driver Photo */}
          <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center border-2 border-white/30">
            <User className="w-6 h-6 text-white" />
          </div>
          
          {/* Driver Name */}
          <div>
            <div className="text-sm font-semibold">Ali Hassan</div>
            <div className="text-xs text-blue-100">Driver #12</div>
          </div>
        </div>

        {/* Online Toggle */}
        <button
          onClick={() => setIsOnline(!isOnline)}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-full transition-all ${
            isOnline 
              ? 'bg-green-500 hover:bg-green-600' 
              : 'bg-gray-400 hover:bg-gray-500'
          }`}
        >
          <div className={`w-2 h-2 rounded-full ${
            isOnline ? 'bg-white animate-pulse' : 'bg-gray-200'
          }`}></div>
          <span className="text-xs font-semibold">
            {isOnline ? 'Online' : 'Offline'}
          </span>
        </button>
      </div>

      {/* Earnings and Deliveries */}
      <div className="grid grid-cols-2 gap-3">
        {/* Today's Earnings */}
        <div className="bg-white/10 backdrop-blur-sm rounded-lg p-3 border border-white/20">
          <div className="flex items-center gap-2 mb-1">
            <DollarSign className="w-4 h-4 text-green-300" />
            <span className="text-xs text-blue-100">Today's Earnings</span>
          </div>
          <div className="text-xl font-bold">$127.50</div>
        </div>

        {/* Completed Deliveries */}
        <div className="bg-white/10 backdrop-blur-sm rounded-lg p-3 border border-white/20">
          <div className="flex items-center gap-2 mb-1">
            <Package className="w-4 h-4 text-cyan-300" />
            <span className="text-xs text-blue-100">Completed</span>
          </div>
          <div className="text-xl font-bold">12/15</div>
        </div>
      </div>
    </div>
  );
}
