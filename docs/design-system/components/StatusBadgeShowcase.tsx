import { StatusBadge, StatusType } from './StatusBadge';
import { Code, Smartphone, Monitor } from 'lucide-react';
import { useState } from 'react';

export function StatusBadgeShowcase() {
  const [selectedSize, setSelectedSize] = useState<'sm' | 'md' | 'lg'>('md');

  const statuses: StatusType[] = [
    'pending',
    'confirmed',
    'preparing',
    'ready',
    'in-transit',
    'delivered',
    'cancelled',
  ];

  const statusDetails = [
    {
      status: 'pending' as StatusType,
      color: '#FFA500',
      description: 'Order is awaiting confirmation from restaurant',
      usage: 'Initial state when order is placed',
    },
    {
      status: 'confirmed' as StatusType,
      color: '#3B82F6',
      description: 'Restaurant has accepted the order',
      usage: 'After restaurant confirms availability',
    },
    {
      status: 'preparing' as StatusType,
      color: '#8B5CF6',
      description: 'Food is being prepared by the restaurant',
      usage: 'During cooking/preparation phase',
    },
    {
      status: 'ready' as StatusType,
      color: '#10B981',
      description: 'Order is ready for pickup by driver',
      usage: 'When food is packaged and ready',
    },
    {
      status: 'in-transit' as StatusType,
      color: '#06B6D4',
      description: 'Driver is delivering the order',
      usage: 'During delivery to customer',
    },
    {
      status: 'delivered' as StatusType,
      color: '#22C55E',
      description: 'Order has been successfully delivered',
      usage: 'Final successful state',
    },
    {
      status: 'cancelled' as StatusType,
      color: '#EF4444',
      description: 'Order has been cancelled',
      usage: 'When order is cancelled by any party',
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-6 py-12">
      {/* Header */}
      <div className="mb-12">
        <h1 className="text-4xl font-bold text-gray-900 mb-3">Status Badge Components</h1>
        <p className="text-lg text-gray-600">Order tracking status indicators for UM Delivery</p>
      </div>

      {/* All Badges in a Row */}
      <section className="mb-12 bg-white rounded-xl p-8 border border-gray-200">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-semibold text-gray-900 mb-1">All Status Badges</h2>
            <p className="text-gray-600">Complete set of order status indicators</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setSelectedSize('sm')}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                selectedSize === 'sm'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Small
            </button>
            <button
              onClick={() => setSelectedSize('md')}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                selectedSize === 'md'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Medium
            </button>
            <button
              onClick={() => setSelectedSize('lg')}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                selectedSize === 'lg'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Large
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 p-6 bg-gray-50 rounded-lg">
          {statuses.map((status) => (
            <StatusBadge key={status} status={status} size={selectedSize} />
          ))}
        </div>
      </section>

      {/* Individual Badge Details */}
      <section className="mb-12">
        <div className="mb-6">
          <h2 className="text-2xl font-semibold text-gray-900 mb-2">Badge Specifications</h2>
          <p className="text-gray-600">Detailed view of each status badge with color codes and usage</p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {statusDetails.map((item) => (
            <div key={item.status} className="bg-white rounded-xl p-6 border border-gray-200">
              <div className="flex items-start justify-between mb-4">
                <StatusBadge status={item.status} size="md" />
                <div className="text-right">
                  <div className="text-xs text-gray-500 font-medium mb-1">Color</div>
                  <div className="flex items-center gap-2">
                    <div
                      className="w-6 h-6 rounded border border-gray-200"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="text-xs font-mono text-gray-700">{item.color}</span>
                  </div>
                </div>
              </div>

              <h3 className="font-semibold text-gray-900 mb-2">{item.description}</h3>
              <p className="text-sm text-gray-600 mb-4">{item.usage}</p>

              <div className="pt-4 border-t border-gray-100">
                <div className="grid grid-cols-3 gap-3 text-xs">
                  <div>
                    <div className="text-gray-500 mb-1">Padding</div>
                    <div className="font-mono text-gray-700">8px 12px</div>
                  </div>
                  <div>
                    <div className="text-gray-500 mb-1">Border Radius</div>
                    <div className="font-mono text-gray-700">8px</div>
                  </div>
                  <div>
                    <div className="text-gray-500 mb-1">Font Size</div>
                    <div className="font-mono text-gray-700">12px</div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Usage Examples */}
      <section className="mb-12">
        <div className="mb-6">
          <h2 className="text-2xl font-semibold text-gray-900 mb-2">Usage Examples</h2>
          <p className="text-gray-600">Status badges in real-world application contexts</p>
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          {/* Mobile Order Card */}
          <div className="bg-white rounded-xl p-6 border border-gray-200">
            <div className="flex items-center gap-2 mb-4">
              <Smartphone className="w-5 h-5 text-blue-600" />
              <h3 className="font-semibold text-gray-900">Mobile Order Card</h3>
            </div>
            <div className="bg-gray-50 rounded-lg p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-semibold text-gray-900 mb-1">Order #12345</div>
                  <div className="text-sm text-gray-600">Nasi Lemak Special × 2</div>
                </div>
                <StatusBadge status="in-transit" size="sm" />
              </div>
              <div className="pt-3 border-t border-gray-200 flex items-center justify-between">
                <span className="text-sm text-gray-600">Total: RM 24.50</span>
                <span className="text-xs text-gray-500">15 mins away</span>
              </div>
            </div>
          </div>

          {/* Desktop Dashboard */}
          <div className="bg-white rounded-xl p-6 border border-gray-200">
            <div className="flex items-center gap-2 mb-4">
              <Monitor className="w-5 h-5 text-blue-600" />
              <h3 className="font-semibold text-gray-900">Desktop Dashboard</h3>
            </div>
            <div className="bg-gray-50 rounded-lg overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-gray-100">
                  <tr>
                    <th className="text-left py-2 px-3 font-semibold text-gray-700">Order ID</th>
                    <th className="text-left py-2 px-3 font-semibold text-gray-700">Status</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-t border-gray-200">
                    <td className="py-2 px-3 text-gray-900">#12348</td>
                    <td className="py-2 px-3"><StatusBadge status="preparing" size="sm" /></td>
                  </tr>
                  <tr className="border-t border-gray-200">
                    <td className="py-2 px-3 text-gray-900">#12347</td>
                    <td className="py-2 px-3"><StatusBadge status="delivered" size="sm" /></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* Component Code */}
      <section className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-xl p-8 text-white">
        <div className="flex items-center gap-2 mb-4">
          <Code className="w-5 h-5" />
          <h2 className="text-xl font-semibold">Component Usage</h2>
        </div>
        <div className="bg-black/30 rounded-lg p-4 font-mono text-sm overflow-x-auto">
          <pre className="text-green-400">
{`// Import the StatusBadge component
import { StatusBadge } from './components/StatusBadge';

// Use in your application
<StatusBadge status="pending" size="md" />
<StatusBadge status="confirmed" size="md" />
<StatusBadge status="in-transit" size="lg" />

// Available statuses:
// 'pending' | 'confirmed' | 'preparing' | 'ready' | 
// 'in-transit' | 'delivered' | 'cancelled'

// Available sizes: 'sm' | 'md' | 'lg'`}
          </pre>
        </div>
      </section>
    </div>
  );
}
