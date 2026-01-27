import { MapPin, User, Navigation } from 'lucide-react';

interface Driver {
  id: string;
  name: string;
  status: 'online' | 'busy' | 'offline';
  activeOrders: number;
  location: string;
}

export function DriverPanel() {
  const drivers: Driver[] = [
    { id: '#12', name: 'Ali Hassan', status: 'busy', activeOrders: 2, location: 'Block A' },
    { id: '#08', name: 'Lee Ming', status: 'busy', activeOrders: 1, location: 'Block C' },
    { id: '#15', name: 'Kumar Dev', status: 'busy', activeOrders: 2, location: 'Block B' },
    { id: '#04', name: 'Tan Wei', status: 'busy', activeOrders: 1, location: 'Block D' },
    { id: '#19', name: 'Siti Nor', status: 'online', activeOrders: 0, location: 'Main Gate' },
  ];

  return (
    <aside className="w-[320px] bg-white border-l border-gray-200 p-4">
      {/* Live Map Placeholder */}
      <div className="mb-6">
        <h2 className="text-sm font-semibold text-gray-900 mb-3">Live Driver Tracking</h2>
        <div className="relative bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg h-64 border border-blue-200 overflow-hidden">
          {/* Map Grid Background */}
          <div className="absolute inset-0 opacity-20">
            <div className="grid grid-cols-4 grid-rows-4 h-full">
              {Array.from({ length: 16 }).map((_, i) => (
                <div key={i} className="border border-blue-300"></div>
              ))}
            </div>
          </div>

          {/* Map Content */}
          <div className="relative h-full flex items-center justify-center">
            <div className="text-center">
              <MapPin className="w-12 h-12 text-blue-600 mx-auto mb-2" />
              <p className="text-sm font-medium text-blue-900">UM Campus</p>
              <p className="text-xs text-blue-700">23 drivers active</p>
            </div>

            {/* Driver Markers */}
            <div className="absolute top-4 left-6 w-3 h-3 bg-green-500 rounded-full animate-pulse shadow-lg"></div>
            <div className="absolute top-12 right-8 w-3 h-3 bg-cyan-500 rounded-full animate-pulse shadow-lg"></div>
            <div className="absolute bottom-8 left-12 w-3 h-3 bg-green-500 rounded-full animate-pulse shadow-lg"></div>
            <div className="absolute bottom-6 right-10 w-3 h-3 bg-cyan-500 rounded-full animate-pulse shadow-lg"></div>
          </div>

          {/* Map Legend */}
          <div className="absolute bottom-2 left-2 bg-white/90 rounded px-2 py-1 text-xs">
            <div className="flex items-center gap-1.5">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <span className="text-gray-700">Available</span>
            </div>
          </div>
          <div className="absolute bottom-2 right-2 bg-white/90 rounded px-2 py-1 text-xs">
            <div className="flex items-center gap-1.5">
              <div className="w-2 h-2 bg-cyan-500 rounded-full"></div>
              <span className="text-gray-700">On Delivery</span>
            </div>
          </div>
        </div>
      </div>

      {/* Available Drivers List */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-gray-900">Available Drivers</h2>
          <span className="px-2 py-0.5 bg-green-100 text-green-700 text-xs font-medium rounded-full">
            5 Online
          </span>
        </div>

        <div className="space-y-2">
          {drivers.map((driver) => (
            <div key={driver.id} className="bg-gray-50 rounded-lg p-3 hover:bg-gray-100 transition-colors">
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center text-white text-xs font-semibold">
                    {/* Safe Initials */}
                    {(driver.name || '?').slice(0, 1)}
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-gray-900">{driver.name}</div>
                    <div className="text-xs text-gray-500">Driver {driver.id}</div>
                  </div>
                </div>
                <div className={`px-2 py-0.5 rounded-full text-xs font-medium ${driver.status === 'online'
                    ? 'bg-green-100 text-green-700'
                    : driver.status === 'busy'
                      ? 'bg-cyan-100 text-cyan-700'
                      : 'bg-gray-200 text-gray-600'
                  }`}>
                  {driver.status === 'online' ? 'Available' : driver.status === 'busy' ? 'Busy' : 'Offline'}
                </div>
              </div>

              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-1 text-gray-600">
                  <Navigation className="w-3 h-3" />
                  <span>{driver.location}</span>
                </div>
                {driver.activeOrders > 0 && (
                  <span className="text-gray-600">
                    {driver.activeOrders} {driver.activeOrders === 1 ? 'order' : 'orders'}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* View All Button */}
        <button className="w-full mt-3 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors">
          View All Drivers
        </button>
      </div>
    </aside>
  );
}
