import { DriverStatusBar } from './DriverStatusBar';
import { CurrentDeliveryCard } from './CurrentDeliveryCard';
import { DriverQuickStats } from './DriverQuickStats';
import { AvailableOrders } from './AvailableOrders';
import { DriverBottomNav } from './DriverBottomNav';

export function DriverMobileDashboard() {
  return (
    <div className="w-full max-w-[375px] bg-white rounded-2xl shadow-2xl overflow-hidden">
      {/* Top Status Bar */}
      <DriverStatusBar />

      {/* Scrollable Content */}
      <div className="overflow-y-auto max-h-[calc(100vh-200px)] pb-20">
        {/* Current Delivery Card */}
        <div className="px-4 pt-4 pb-2">
          <CurrentDeliveryCard />
        </div>

        {/* Quick Stats Row */}
        <div className="px-4 py-4">
          <DriverQuickStats />
        </div>

        {/* Available Orders Section */}
        <div className="px-4 pb-4">
          <AvailableOrders />
        </div>
      </div>

      {/* Bottom Navigation */}
      <DriverBottomNav />
    </div>
  );
}
