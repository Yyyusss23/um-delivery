import { ColorSwatch } from './ColorSwatch';

interface ColorItem {
  name: string;
  hex: string;
  description?: string;
}

export function ColorPalette() {
  const statusColors: ColorItem[] = [
    { name: 'Pending', hex: '#FFA500', description: 'Order pending confirmation' },
    { name: 'Confirmed', hex: '#3B82F6', description: 'Order confirmed' },
    { name: 'Preparing', hex: '#8B5CF6', description: 'Food being prepared' },
    { name: 'Ready', hex: '#10B981', description: 'Ready for pickup' },
    { name: 'In Transit', hex: '#06B6D4', description: 'Out for delivery' },
    { name: 'Delivered', hex: '#22C55E', description: 'Successfully delivered' },
    { name: 'Cancelled', hex: '#EF4444', description: 'Order cancelled' },
  ];

  const roleColors: ColorItem[] = [
    { name: 'Admin', hex: '#6366F1', description: 'Admin user role' },
    { name: 'Driver', hex: '#3B82F6', description: 'Delivery driver role' },
    { name: 'Student', hex: '#10B981', description: 'Student customer role' },
  ];

  const uiColors: ColorItem[] = [
    { name: 'Primary', hex: '#3B82F6', description: 'Main brand color' },
    { name: 'Secondary', hex: '#64748B', description: 'Secondary actions' },
    { name: 'Success', hex: '#10B981', description: 'Success states' },
    { name: 'Warning', hex: '#F59E0B', description: 'Warning states' },
    { name: 'Error', hex: '#EF4444', description: 'Error states' },
    { name: 'Background', hex: '#FFFFFF', description: 'Page background' },
    { name: 'Surface', hex: '#F8FAFC', description: 'Card surfaces' },
    { name: 'Text Primary', hex: '#1E293B', description: 'Primary text' },
    { name: 'Text Secondary', hex: '#64748B', description: 'Secondary text' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-6 py-12">
      {/* Header */}
      <div className="mb-12">
        <h1 className="text-4xl font-bold text-gray-900 mb-3">UM Delivery Design System</h1>
        <p className="text-lg text-gray-600">Comprehensive color palette for the food delivery application</p>
      </div>

      {/* Status Colors Section */}
      <section className="mb-16">
        <div className="mb-6">
          <h2 className="text-2xl font-semibold text-gray-900 mb-2">Status Colors</h2>
          <p className="text-gray-600">Colors representing different order states throughout the delivery process</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {statusColors.map((color) => (
            <ColorSwatch
              key={color.name}
              name={color.name}
              hex={color.hex}
              description={color.description}
            />
          ))}
        </div>
      </section>

      {/* Role Colors Section */}
      <section className="mb-16">
        <div className="mb-6">
          <h2 className="text-2xl font-semibold text-gray-900 mb-2">Role Colors</h2>
          <p className="text-gray-600">Colors identifying different user roles in the system</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {roleColors.map((color) => (
            <ColorSwatch
              key={color.name}
              name={color.name}
              hex={color.hex}
              description={color.description}
            />
          ))}
        </div>
      </section>

      {/* UI Colors Section */}
      <section className="mb-16">
        <div className="mb-6">
          <h2 className="text-2xl font-semibold text-gray-900 mb-2">UI Colors</h2>
          <p className="text-gray-600">Core interface colors for consistent user experience</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {uiColors.map((color) => (
            <ColorSwatch
              key={color.name}
              name={color.name}
              hex={color.hex}
              description={color.description}
            />
          ))}
        </div>
      </section>

      {/* Usage Guidelines */}
      <section className="bg-white rounded-xl p-8 border border-gray-200">
        <h2 className="text-2xl font-semibold text-gray-900 mb-4">Usage Guidelines</h2>
        <div className="grid md:grid-cols-3 gap-6">
          <div>
            <h3 className="font-semibold text-gray-900 mb-2">Status Colors</h3>
            <p className="text-sm text-gray-600">Use status colors to indicate order progress. Each color should be clearly distinguishable and accessible.</p>
          </div>
          <div>
            <h3 className="font-semibold text-gray-900 mb-2">Role Colors</h3>
            <p className="text-sm text-gray-600">Apply role colors to user badges, avatars, and role-specific interfaces for quick identification.</p>
          </div>
          <div>
            <h3 className="font-semibold text-gray-900 mb-2">UI Colors</h3>
            <p className="text-sm text-gray-600">Maintain consistency by using the defined UI colors for buttons, backgrounds, and text throughout the application.</p>
          </div>
        </div>
      </section>
    </div>
  );
}
