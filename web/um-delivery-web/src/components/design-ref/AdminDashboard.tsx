import { DashboardHeader } from './DashboardHeader';
import { DashboardSidebar } from './DashboardSidebar';
import { DispatchCenter } from './DispatchCenter';
import { DriverPanel } from './DriverPanel';

export function AdminDashboard() {
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <DashboardHeader />

      {/* Main Layout */}
      <div className="flex">
        {/* Left Sidebar */}
        <DashboardSidebar />

        {/* Main Content Area */}
        <main className="flex-1 p-6">
          <DispatchCenter />
        </main>

        {/* Right Panel */}
        <DriverPanel />
      </div>
    </div>
  );
}
