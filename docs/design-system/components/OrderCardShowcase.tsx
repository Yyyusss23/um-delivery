import { OrderCard, OrderCardProps } from './OrderCard';
import { Package, Code, Smartphone } from 'lucide-react';

export function OrderCardShowcase() {
  const activeOrder: OrderCardProps = {
    orderNumber: '#UM-2024-0156',
    restaurantName: 'Nasi Lemak Corner',
    items: [
      { name: 'Nasi Lemak Special', quantity: 2, price: 8.50 },
      { name: 'Iced Milo', quantity: 2, price: 3.00 },
      { name: 'Sambal Sotong', quantity: 1, price: 4.50 },
    ],
    status: 'in-transit',
    totalAmount: 24.50,
    estimatedTime: '15 mins',
    actionLabel: 'Track Order',
    onAction: () => console.log('Track order clicked'),
  };

  const pendingOrder: OrderCardProps = {
    orderNumber: '#UM-2024-0157',
    restaurantName: 'Roti Canai Express',
    items: [
      { name: 'Roti Canai Telur', quantity: 2, price: 5.00 },
      { name: 'Teh Tarik', quantity: 2, price: 4.00 },
      { name: 'Curry Chicken', quantity: 1, price: 4.75 },
    ],
    status: 'pending',
    totalAmount: 18.75,
    waitingTime: '5 mins',
    actionLabel: 'View Details',
    onAction: () => console.log('View details clicked'),
  };

  const completedOrder: OrderCardProps = {
    orderNumber: '#UM-2024-0155',
    restaurantName: 'Western Grill House',
    items: [
      { name: 'Chicken Chop', quantity: 1, price: 15.00 },
      { name: 'Fish & Chips', quantity: 1, price: 12.00 },
      { name: 'Coleslaw', quantity: 2, price: 2.50 },
    ],
    status: 'delivered',
    totalAmount: 32.00,
    deliveredTime: '2:45 PM',
    actionLabel: 'Reorder',
    onAction: () => console.log('Reorder clicked'),
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-12">
      {/* Header */}
      <div className="mb-12">
        <div className="flex items-center gap-3 mb-3">
          <Package className="w-8 h-8 text-blue-600" />
          <h1 className="text-4xl font-bold text-gray-900">Order Card Components</h1>
        </div>
        <p className="text-lg text-gray-600">Order display cards for UM Delivery application with different states</p>
      </div>

      {/* All Cards Display */}
      <section className="mb-12">
        <div className="mb-6">
          <h2 className="text-2xl font-semibold text-gray-900 mb-2">Order Card Variants</h2>
          <p className="text-gray-600">Three states: Active, Pending, and Completed orders</p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Active Order Card */}
          <div>
            <div className="mb-3">
              <div className="inline-block px-3 py-1 bg-cyan-100 text-cyan-700 text-sm font-medium rounded-full">
                Active Order
              </div>
            </div>
            <OrderCard {...activeOrder} />
          </div>

          {/* Pending Order Card */}
          <div>
            <div className="mb-3">
              <div className="inline-block px-3 py-1 bg-orange-100 text-orange-700 text-sm font-medium rounded-full">
                Pending Order
              </div>
            </div>
            <OrderCard {...pendingOrder} />
          </div>

          {/* Completed Order Card */}
          <div>
            <div className="mb-3">
              <div className="inline-block px-3 py-1 bg-green-100 text-green-700 text-sm font-medium rounded-full">
                Completed Order
              </div>
            </div>
            <OrderCard {...completedOrder} />
          </div>
        </div>
      </section>

      {/* Card Specifications */}
      <section className="mb-12 bg-white rounded-xl p-8 border border-gray-200">
        <h2 className="text-2xl font-semibold text-gray-900 mb-6">Card Specifications</h2>
        <div className="grid md:grid-cols-3 gap-8">
          <div>
            <h3 className="font-semibold text-gray-900 mb-3">Dimensions</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Max Width:</span>
                <span className="font-mono text-gray-900">350px</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Padding:</span>
                <span className="font-mono text-gray-900">16px</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Border Radius:</span>
                <span className="font-mono text-gray-900">12px</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Shadow:</span>
                <span className="font-mono text-gray-900">sm / md hover</span>
              </div>
            </div>
          </div>

          <div>
            <h3 className="font-semibold text-gray-900 mb-3">Typography</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Font Family:</span>
                <span className="font-mono text-gray-900">Inter</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Order Number:</span>
                <span className="font-mono text-gray-900">14px/Semibold</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Restaurant:</span>
                <span className="font-mono text-gray-900">14px/Semibold</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Items:</span>
                <span className="font-mono text-gray-900">14px/Regular</span>
              </div>
            </div>
          </div>

          <div>
            <h3 className="font-semibold text-gray-900 mb-3">Colors</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Background:</span>
                <span className="font-mono text-gray-900">#FFFFFF</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Border:</span>
                <span className="font-mono text-gray-900">#E5E7EB</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Primary Text:</span>
                <span className="font-mono text-gray-900">#111827</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Button:</span>
                <span className="font-mono text-gray-900">#3B82F6</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Mobile Preview */}
      <section className="mb-12">
        <div className="mb-6">
          <h2 className="text-2xl font-semibold text-gray-900 mb-2">Mobile Interface Preview</h2>
          <p className="text-gray-600">How order cards appear in a mobile application</p>
        </div>

        <div className="bg-gradient-to-br from-gray-100 to-gray-200 rounded-xl p-8 flex items-center justify-center">
          <div className="w-full max-w-[375px] bg-white rounded-3xl shadow-2xl overflow-hidden">
            {/* Phone Header */}
            <div className="bg-blue-600 text-white p-4 pb-6">
              <div className="flex items-center gap-2 mb-1">
                <Smartphone className="w-5 h-5" />
                <span className="font-semibold">UM Delivery</span>
              </div>
              <h2 className="text-2xl font-bold">My Orders</h2>
            </div>

            {/* Phone Content */}
            <div className="p-4 space-y-4 max-h-[600px] overflow-y-auto">
              <OrderCard {...activeOrder} />
              <OrderCard {...pendingOrder} />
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
{`// Import the OrderCard component
import { OrderCard } from './components/OrderCard';

// Active Order Example
<OrderCard
  orderNumber="#UM-2024-0156"
  restaurantName="Nasi Lemak Corner"
  items={[
    { name: 'Nasi Lemak Special', quantity: 2, price: 8.50 },
    { name: 'Iced Milo', quantity: 2, price: 3.00 },
  ]}
  status="in-transit"
  totalAmount={24.50}
  estimatedTime="15 mins"
  actionLabel="Track Order"
  onAction={() => console.log('Clicked')}
/>

// Pending Order Example
<OrderCard
  orderNumber="#UM-2024-0157"
  restaurantName="Roti Canai Express"
  items={[...]}
  status="pending"
  totalAmount={18.75}
  waitingTime="5 mins"
  actionLabel="View Details"
/>

// Completed Order Example
<OrderCard
  orderNumber="#UM-2024-0155"
  restaurantName="Western Grill House"
  items={[...]}
  status="delivered"
  totalAmount={32.00}
  deliveredTime="2:45 PM"
  actionLabel="Reorder"
/>`}
          </pre>
        </div>
      </section>

      {/* Features List */}
      <section className="mt-12 grid md:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl p-6 border border-gray-200">
          <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center mb-3">
            <Package className="w-5 h-5 text-blue-600" />
          </div>
          <h3 className="font-semibold text-gray-900 mb-2">Comprehensive Info</h3>
          <p className="text-sm text-gray-600">Displays all essential order details including items, pricing, and timing information.</p>
        </div>

        <div className="bg-white rounded-xl p-6 border border-gray-200">
          <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center mb-3">
            <Smartphone className="w-5 h-5 text-green-600" />
          </div>
          <h3 className="font-semibold text-gray-900 mb-2">Mobile Optimized</h3>
          <p className="text-sm text-gray-600">Designed with mobile-first approach, perfect for student users on campus.</p>
        </div>

        <div className="bg-white rounded-xl p-6 border border-gray-200">
          <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center mb-3">
            <Code className="w-5 h-5 text-purple-600" />
          </div>
          <h3 className="font-semibold text-gray-900 mb-2">Reusable Component</h3>
          <p className="text-sm text-gray-600">Single flexible component handles all order states with different props.</p>
        </div>
      </section>
    </div>
  );
}
