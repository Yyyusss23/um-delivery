import { TrackingHeader } from './TrackingHeader';
import { TrackingMapView } from './TrackingMapView';
import { OrderStatusTimeline } from './OrderStatusTimeline';
import { DeliveryInfoCard } from './DeliveryInfoCard';
import { DriverInfoCard } from './DriverInfoCard';
import { DeliveryAddress } from './DeliveryAddress';

export function StudentTrackingScreen() {
  return (
    <div className="w-full max-w-[375px] bg-white rounded-2xl shadow-2xl overflow-hidden">
      {/* Top Header */}
      <TrackingHeader />

      {/* Scrollable Content */}
      <div className="overflow-y-auto max-h-[calc(100vh-100px)]">
        {/* Map View */}
        <TrackingMapView />

        {/* Content Sections */}
        <div className="px-4 py-4 space-y-4">
          {/* Order Status Timeline */}
          <OrderStatusTimeline />

          {/* Delivery Info Card */}
          <DeliveryInfoCard />

          {/* Driver Info Card */}
          <DriverInfoCard />

          {/* Delivery Address */}
          <DeliveryAddress />
        </div>
      </div>
    </div>
  );
}
