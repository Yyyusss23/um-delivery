import { Bell, User, Truck } from 'lucide-react';

export function DashboardHeader() {
  return (
    <header className="bg-white border-b border-gray-200 px-6 py-4">
      <div className="flex items-center justify-between">
        {/* Logo */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
            <Truck className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-900">UM Delivery</h1>
            <p className="text-xs text-gray-500">Dispatch System</p>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex items-center gap-1">
          <button className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg">
            Dashboard
          </button>
          <button className="px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">
            Orders
          </button>
          <button className="px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">
            Drivers
          </button>
          <button className="px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">
            Analytics
          </button>
        </nav>

        {/* Right Section */}
        <div className="flex items-center gap-4">
          {/* Admin Badge */}
          <div className="px-3 py-1.5 bg-indigo-100 text-indigo-700 rounded-lg flex items-center gap-2">
            <div className="w-2 h-2 bg-indigo-600 rounded-full"></div>
            <span className="text-sm font-medium">Admin</span>
          </div>

          {/* Notification Bell */}
          <button className="relative p-2 hover:bg-gray-100 rounded-lg transition-colors">
            <Bell className="w-5 h-5 text-gray-600" />
            <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
          </button>

          {/* Profile Avatar */}
          <button className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center text-white font-semibold hover:shadow-lg transition-shadow">
            <User className="w-5 h-5" />
          </button>
        </div>
      </div>
    </header>
  );
}
