import { CheckCircle, Circle } from 'lucide-react';

interface TimelineStep {
  label: string;
  time: string;
  status: 'completed' | 'active' | 'pending';
}

export function OrderStatusTimeline() {
  const steps: TimelineStep[] = [
    { label: 'Order Placed', time: '2:15 PM', status: 'completed' },
    { label: 'Preparing', time: '2:20 PM', status: 'completed' },
    { label: 'Out for Delivery', time: '2:35 PM', status: 'active' },
    { label: 'Delivered', time: 'Pending', status: 'pending' },
  ];

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4">
      <h2 className="text-sm font-semibold text-gray-900 mb-4">Order Status</h2>

      <div className="space-y-4">
        {steps.map((step, index) => (
          <div key={step.label} className="flex gap-3">
            {/* Icon and Line */}
            <div className="flex flex-col items-center">
              {/* Icon */}
              {step.status === 'completed' ? (
                <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center flex-shrink-0">
                  <CheckCircle className="w-5 h-5 text-white" />
                </div>
              ) : step.status === 'active' ? (
                <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center flex-shrink-0 relative">
                  <div className="absolute inset-0 bg-blue-400 rounded-full animate-ping opacity-75"></div>
                  <Circle className="w-5 h-5 text-white fill-white relative" />
                </div>
              ) : (
                <div className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center flex-shrink-0">
                  <Circle className="w-5 h-5 text-gray-400" />
                </div>
              )}

              {/* Connecting Line */}
              {index < steps.length - 1 && (
                <div className={`w-0.5 h-8 ${
                  step.status === 'completed' ? 'bg-green-500' : 'bg-gray-200'
                }`}></div>
              )}
            </div>

            {/* Content */}
            <div className="flex-1 pb-2">
              <div className="flex items-center justify-between">
                <h3 className={`font-semibold ${
                  step.status === 'completed' ? 'text-gray-900' :
                  step.status === 'active' ? 'text-blue-600' :
                  'text-gray-400'
                }`}>
                  {step.label}
                </h3>
                <span className={`text-xs ${
                  step.status === 'completed' ? 'text-gray-600' :
                  step.status === 'active' ? 'text-blue-600 font-semibold' :
                  'text-gray-400'
                }`}>
                  {step.time}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
