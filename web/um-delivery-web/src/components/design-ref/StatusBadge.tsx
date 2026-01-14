import { Clock, CheckCircle, ChefHat, Package, Truck, CircleCheck, XCircle } from 'lucide-react';

export type StatusType = 'pending' | 'confirmed' | 'preparing' | 'ready' | 'in-transit' | 'delivered' | 'cancelled';

interface StatusBadgeProps {
  status: StatusType;
  size?: 'sm' | 'md' | 'lg';
}

const statusConfig = {
  pending: {
    label: 'Pending',
    backgroundColor: '#FFA500',
    textColor: '#1E293B',
    icon: Clock,
  },
  confirmed: {
    label: 'Confirmed',
    backgroundColor: '#3B82F6',
    textColor: '#FFFFFF',
    icon: CheckCircle,
  },
  preparing: {
    label: 'Preparing',
    backgroundColor: '#8B5CF6',
    textColor: '#FFFFFF',
    icon: ChefHat,
  },
  ready: {
    label: 'Ready',
    backgroundColor: '#10B981',
    textColor: '#FFFFFF',
    icon: Package,
  },
  'in-transit': {
    label: 'In Transit',
    backgroundColor: '#06B6D4',
    textColor: '#FFFFFF',
    icon: Truck,
  },
  delivered: {
    label: 'Delivered',
    backgroundColor: '#22C55E',
    textColor: '#FFFFFF',
    icon: CircleCheck,
  },
  cancelled: {
    label: 'Cancelled',
    backgroundColor: '#EF4444',
    textColor: '#FFFFFF',
    icon: XCircle,
  },
};

const sizeConfig = {
  sm: {
    padding: '6px 10px',
    fontSize: '11px',
    iconSize: 12,
  },
  md: {
    padding: '8px 12px',
    fontSize: '12px',
    iconSize: 14,
  },
  lg: {
    padding: '10px 16px',
    fontSize: '14px',
    iconSize: 16,
  },
};

export function StatusBadge({ status, size = 'md' }: StatusBadgeProps) {
  const config = statusConfig[status];
  const sizeStyle = sizeConfig[size];
  const Icon = config.icon;

  return (
    <div
      className="inline-flex items-center gap-1.5 font-medium rounded-lg transition-all duration-200 hover:scale-105"
      style={{
        backgroundColor: config.backgroundColor,
        color: config.textColor,
        padding: sizeStyle.padding,
        fontSize: sizeStyle.fontSize,
      }}
    >
      <Icon size={sizeStyle.iconSize} strokeWidth={2.5} />
      <span>{config.label}</span>
    </div>
  );
}
