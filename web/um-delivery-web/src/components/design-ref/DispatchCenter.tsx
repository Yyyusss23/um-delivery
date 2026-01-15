import { StatusBadge, StatusType } from './StatusBadge';
import { Package, Users, Clock, Eye, Edit, ChevronLeft, ChevronRight } from 'lucide-react';

interface Order {
  id: string;
  studentName: string;
  restaurant: string;
  status: StatusType;
  driver: string | null;
  time: string;
}

export function DispatchCenter() {
  const liveStats = [
    { label: 'Total Orders', value: '142', icon: Package, color: 'bg-blue-100 text-blue-600' },
    { label: 'Active Drivers', value: '23', icon: Users, color: 'bg-green-100 text-green-600' },
    { label: 'Avg Delivery Time', value: '18m', icon: Clock, color: 'bg-purple-100 text-purple-600' },
  ];

  const orders: Order[] = [
    { id: '#UM-2024-0156', studentName: 'Ahmad Rahman', restaurant: 'Nasi Lemak Corner', status: 'in-transit', driver: 'Driver #12', time: '15m' },
    { id: '#UM-2024-0157', studentName: 'Sarah Lee', restaurant: 'Western Grill', status: 'preparing', driver: 'Driver #08', time: '8m' },
    { id: '#UM-2024-0158', studentName: 'Kumar Raj', restaurant: 'Roti Canai Express', status: 'pending', driver: null, time: '2m' },
    { id: '#UM-2024-0159', studentName: 'Lisa Tan', restaurant: 'Burger Station', status: 'confirmed', driver: null, time: '5m' },
    { id: '#UM-2024-0160', studentName: 'David Wong', restaurant: 'Thai Kitchen', status: 'ready', driver: null, time: '12m' },
    { id: '#UM-2024-0161', studentName: 'Fatima Ali', restaurant: 'Pizza Palace', status: 'in-transit', driver: 'Driver #15', time: '20m' },
    { id: '#UM-2024-0162', studentName: 'John Lim', restaurant: 'Chinese Wok', status: 'preparing', driver: 'Driver #04', time: '10m' },
    { id: '#UM-2024-0163', studentName: 'Maya Singh', restaurant: 'Sushi Bar', status: 'confirmed', driver: null, time: '3m' },
    { id: '#UM-2024-0164', studentName: 'Chen Wei', restaurant: 'Noodle House', status: 'ready', driver: null, time: '7m' },
    { id: '#UM-2024-0165', studentName: 'Aisha Ibrahim', restaurant: 'Salad Stop', status: 'pending', driver: null, time: '1m' },
  ];

  return (
    <div className="space-y-6">
      {/* Title */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900 mb-1">Dispatch Center</h1>
        <p className="text-sm text-gray-600">Real-time order management and driver assignment</p>
      </div>

      {/* Live Stats Row */}
      <div className="grid grid-cols-3 gap-4">
        {liveStats.map((stat) => (
          <div key={stat.label} className="bg-white rounded-lg p-4 border border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">{stat.label}</p>
                <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
              </div>
              <div className={`w-12 h-12 ${stat.color} rounded-lg flex items-center justify-center`}>
                <stat.icon className="w-6 h-6" />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Order Queue Table */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Real-time Order Queue</h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  Order ID
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  Student Name
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  Restaurant
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  Assigned Driver
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  Time
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {orders.map((order) => (
                <tr key={order.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="text-sm font-medium text-gray-900">{order.id}</span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="text-sm text-gray-900">{order.studentName}</span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="text-sm text-gray-700">{order.restaurant}</span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <StatusBadge status={order.status} size="sm" />
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {order.driver ? (
                      <span className="text-sm font-medium text-gray-900">{order.driver}</span>
                    ) : (
                      <button className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium rounded transition-colors">
                        Assign
                      </button>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="text-sm text-gray-600">{order.time}</span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <button className="p-1.5 hover:bg-gray-100 rounded transition-colors" title="View">
                        <Eye className="w-4 h-4 text-gray-600" />
                      </button>
                      <button className="p-1.5 hover:bg-gray-100 rounded transition-colors" title="Edit">
                        <Edit className="w-4 h-4 text-gray-600" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="px-6 py-4 border-t border-gray-200 flex items-center justify-between">
          <div className="text-sm text-gray-600">
            Showing <span className="font-medium">1-10</span> of <span className="font-medium">142</span> orders
          </div>
          <div className="flex items-center gap-2">
            <button className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors flex items-center gap-1">
              <ChevronLeft className="w-4 h-4" />
              Previous
            </button>
            <div className="flex items-center gap-1">
              <button className="w-8 h-8 bg-blue-600 text-white rounded-lg text-sm font-medium">1</button>
              <button className="w-8 h-8 hover:bg-gray-100 rounded-lg text-sm font-medium text-gray-700">2</button>
              <button className="w-8 h-8 hover:bg-gray-100 rounded-lg text-sm font-medium text-gray-700">3</button>
              <span className="px-2 text-gray-500">...</span>
              <button className="w-8 h-8 hover:bg-gray-100 rounded-lg text-sm font-medium text-gray-700">15</button>
            </div>
            <button className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors flex items-center gap-1">
              Next
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
