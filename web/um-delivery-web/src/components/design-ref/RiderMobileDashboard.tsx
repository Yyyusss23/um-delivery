import { RiderStatusBar } from './RiderStatusBar';
import { CurrentDeliveryCard } from './CurrentDeliveryCard';
import { RiderQuickStats } from './RiderQuickStats';
import { AvailableOrders } from './AvailableOrders';
import { RiderBottomNav } from './RiderBottomNav';

export function RiderMobileDashboard() {
  return (
    <div className="w-full max-w-[375px] bg-white rounded-2xl shadow-2xl overflow-hidden">
      {/* Top Status Bar */}
      <RiderStatusBar />

      {/* Scrollable Content */}
      <div className="overflow-y-auto max-h-[calc(100vh-200px)] pb-20">
        {/* Current Delivery Card */}
        <div className="px-4 pt-4 pb-2">
          <CurrentDeliveryCard />
        </div>

        {/* Quick Stats Row */}
        <div className="px-4 py-4">
          <RiderQuickStats />
        </div>

        {/* Available Orders Section */}
        <div className="px-4 pb-4">
          <AvailableOrders />
        </div>
      </div>

      {/* Bottom Navigation */}
      <RiderBottomNav />
    </div>
  );
}
