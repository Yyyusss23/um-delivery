import { TrendingUp, TrendingDown, DollarSign, Package, Clock, CheckCircle } from 'lucide-react';
import { useState } from 'react';

export function DashboardSidebar() {
  const [selectedFilter, setSelectedFilter] = useState('all');

  const stats = [
    { label: 'Total Revenue', value: '$12,450', change: '+12%', icon: DollarSign, trend: 'up' },
    { label: 'Orders Today', value: '142', change: '+8%', icon: Package, trend: 'up' },
    { label: 'Avg Time', value: '18m', change: '-5%', icon: Clock, trend: 'down' },
  ];

  const filters = [
    { id: 'all', label: 'All Orders', count: 142 },
    { id: 'pending', label: 'Pending', count: 23 },
    { id: 'active', label: 'Active', count: 45 },
    { id: 'completed', label: 'Completed', count: 74 },
  ];

  return (
    <aside className="w-[280px] bg-white border-r border-gray-200 p-4">
      {/* Overview Stats */}
      <div className="mb-6">
        <h2 className="text-sm font-semibold text-gray-900 mb-3">Overview Stats</h2>
        <div className="space-y-3">
          {stats.map((stat) => (
            <div key={stat.label} className="bg-gray-50 rounded-lg p-3">
              <div className="flex items-center justify-between mb-2">
                <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                  <stat.icon className="w-4 h-4 text-blue-600" />
                </div>
                <div className={`flex items-center gap-1 text-xs font-medium ${
                  stat.trend === 'up' ? 'text-green-600' : 'text-red-600'
                }`}>
                  {stat.trend === 'up' ? (
                    <TrendingUp className="w-3 h-3" />
                  ) : (
                    <TrendingDown className="w-3 h-3" />
                  )}
                  {stat.change}
                </div>
              </div>
              <div className="text-xl font-bold text-gray-900">{stat.value}</div>
              <div className="text-xs text-gray-600">{stat.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Quick Filters */}
      <div className="mb-6">
        <h2 className="text-sm font-semibold text-gray-900 mb-3">Quick Filters</h2>
        <div className="space-y-1">
          {filters.map((filter) => (
            <button
              key={filter.id}
              onClick={() => setSelectedFilter(filter.id)}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                selectedFilter === filter.id
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-gray-600 hover:bg-gray-50'
              }`}
            >
              <span>{filter.label}</span>
              <span className={`px-2 py-0.5 rounded-full text-xs ${
                selectedFilter === filter.id
                  ? 'bg-blue-100 text-blue-700'
                  : 'bg-gray-100 text-gray-600'
              }`}>
                {filter.count}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Order Status Filters */}
      <div>
        <h2 className="text-sm font-semibold text-gray-900 mb-3">Status Filters</h2>
        <div className="space-y-2">
          <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer hover:bg-gray-50 px-2 py-1.5 rounded-lg">
            <input type="checkbox" className="w-4 h-4 text-blue-600 rounded" defaultChecked />
            <span>Pending</span>
          </label>
          <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer hover:bg-gray-50 px-2 py-1.5 rounded-lg">
            <input type="checkbox" className="w-4 h-4 text-blue-600 rounded" defaultChecked />
            <span>Confirmed</span>
          </label>
          <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer hover:bg-gray-50 px-2 py-1.5 rounded-lg">
            <input type="checkbox" className="w-4 h-4 text-blue-600 rounded" defaultChecked />
            <span>Preparing</span>
          </label>
          <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer hover:bg-gray-50 px-2 py-1.5 rounded-lg">
            <input type="checkbox" className="w-4 h-4 text-blue-600 rounded" defaultChecked />
            <span>In Transit</span>
          </label>
        </div>
      </div>
    </aside>
  );
}
