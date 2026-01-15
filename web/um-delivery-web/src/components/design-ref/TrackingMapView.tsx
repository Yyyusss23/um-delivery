import { MapPin, Navigation } from 'lucide-react';

export function TrackingMapView() {
  return (
    <div className="relative bg-gradient-to-br from-blue-100 via-green-50 to-green-100 h-[250px] border-b border-gray-200">
      {/* Map Grid Background */}
      <div className="absolute inset-0 opacity-10">
        <div className="grid grid-cols-6 grid-rows-6 h-full">
          {Array.from({ length: 36 }).map((_, i) => (
            <div key={i} className="border border-gray-400"></div>
          ))}
        </div>
      </div>

      {/* Route Line */}
      <svg className="absolute inset-0 w-full h-full" style={{ zIndex: 1 }}>
        <path
          d="M 280 80 Q 200 120, 120 180"
          stroke="#3B82F6"
          strokeWidth="3"
          strokeDasharray="8,4"
          fill="none"
          opacity="0.6"
        />
      </svg>

      {/* Driver Location Marker (Blue Dot - Moving) */}
      <div className="absolute" style={{ top: '80px', left: '280px', zIndex: 2 }}>
        <div className="relative">
          {/* Pulsing Ring */}
          <div className="absolute -inset-2 bg-blue-400 rounded-full animate-ping opacity-75"></div>
          {/* Driver Marker */}
          <div className="relative w-10 h-10 bg-blue-600 rounded-full border-4 border-white shadow-lg flex items-center justify-center">
            <Navigation className="w-5 h-5 text-white" style={{ transform: 'rotate(45deg)' }} />
          </div>
        </div>
      </div>

      {/* Delivery Destination Marker (Green Pin) */}
      <div className="absolute" style={{ top: '180px', left: '120px', zIndex: 2 }}>
        <div className="relative">
          {/* Destination Pin */}
          <div className="w-10 h-10 bg-green-500 rounded-full border-4 border-white shadow-lg flex items-center justify-center relative">
            <MapPin className="w-5 h-5 text-white fill-white" />
            {/* Pin Point */}
            <div className="absolute -bottom-2 left-1/2 -ml-1 w-0 h-0 border-l-[6px] border-r-[6px] border-t-[8px] border-l-transparent border-r-transparent border-t-green-500"></div>
          </div>
        </div>
      </div>

      {/* Distance/Time Badge */}
      <div className="absolute top-4 left-4 bg-white/95 backdrop-blur-sm rounded-lg px-3 py-2 shadow-md" style={{ zIndex: 3 }}>
        <div className="text-xs text-gray-600 mb-0.5">Estimated Arrival</div>
        <div className="text-lg font-bold text-green-600">8 minutes</div>
      </div>

      {/* Map Controls */}
      <div className="absolute bottom-4 right-4 flex flex-col gap-2" style={{ zIndex: 3 }}>
        <button className="w-10 h-10 bg-white rounded-lg shadow-md flex items-center justify-center hover:bg-gray-50 active:scale-95 transition-all">
          <span className="text-gray-700 font-bold text-lg">+</span>
        </button>
        <button className="w-10 h-10 bg-white rounded-lg shadow-md flex items-center justify-center hover:bg-gray-50 active:scale-95 transition-all">
          <span className="text-gray-700 font-bold text-lg">−</span>
        </button>
      </div>
    </div>
  );
}
