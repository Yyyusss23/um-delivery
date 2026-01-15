import { Package, Star, Clock } from 'lucide-react';

export function DriverQuickStats() {
  const stats = [
    { label: 'Today', value: '12 orders', icon: Package, color: 'bg-blue-100 text-blue-600' },
    { label: 'Rating', value: '4.8⭐', icon: Star, color: 'bg-yellow-100 text-yellow-600' },
    { label: 'On-time', value: '95%', icon: Clock, color: 'bg-green-100 text-green-600' },
  ];

  return (
    <div className="grid grid-cols-3 gap-2">
      {stats.map((stat) => (
        <div key={stat.label} className="bg-white rounded-lg p-3 border border-gray-200 text-center">
          <div className={`w-8 h-8 ${stat.color} rounded-full flex items-center justify-center mx-auto mb-2`}>
            <stat.icon className="w-4 h-4" />
          </div>
          <div className="text-xs text-gray-500 mb-1">{stat.label}</div>
          <div className="text-sm font-bold text-gray-900">{stat.value}</div>
        </div>
      ))}
    </div>
  );
}
