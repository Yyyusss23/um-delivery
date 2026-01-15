import { WidgetType } from './useDashboardStore';
import dynamic from 'next/dynamic';
import { ReactNode } from 'react';

// Dynamic imports to avoid huge bundles if we have many widgets
// For now, we'll assume these paths exist (will create them next)
const RevenueChart = dynamic(() => import('../analytics/RevenueChart').then(mod => mod.RevenueChart), {
    loading: () => <div className="h-64 bg-slate-100 animate-pulse rounded-lg" />
});
const ActivityHeatmap = dynamic(() => import('../analytics/ActivityHeatmap').then(mod => mod.ActivityHeatmap), {
    loading: () => <div className="h-64 bg-slate-100 animate-pulse rounded-lg" />
});
const DriverPerformance = dynamic(() => import('../analytics/DriverPerformance').then(mod => mod.DriverPerformance), {
    loading: () => <div className="h-64 bg-slate-100 animate-pulse rounded-lg" />
});

const FleetStatus = dynamic(() => import('../analytics/FleetStatus').then(mod => mod.FleetStatus), {
    loading: () => <div className="h-64 bg-slate-100 animate-pulse rounded-lg" />
});
const SummaryCards = dynamic(() => import('../analytics/SummaryCards').then(mod => mod.SummaryCards), {
    loading: () => <div className="h-32 bg-slate-100 animate-pulse rounded-lg" />
});

// We need to export wrapper components for the existing hardcoded parts if we want them managed by the engine
// Or we refactor dashboard page to export them.
// For now, let's assume we will refactor dashboard page later to export these, or we create wrappers here.

export const WIDGET_REGISTRY: Record<WidgetType, (props: any) => ReactNode> = {
    REVENUE_CHART: (props) => <RevenueChart {...props} />,
    ACTIVITY_HEATMAP: (props) => <ActivityHeatmap {...props} />,
    DRIVER_PERFORMANCE: (props) => <DriverPerformance {...props} />,
    FLEET_STATUS: (props) => <FleetStatus {...props} />,
    SUMMARY_CARDS: (props) => <SummaryCards {...props} />,
};

export const WIDGET_LABELS: Record<WidgetType, string> = {
    REVENUE_CHART: 'Revenue Analytics',
    ACTIVITY_HEATMAP: 'Activity Heatmap',
    DRIVER_PERFORMANCE: 'Driver Performance',
    FLEET_STATUS: 'Fleet Status',
    SUMMARY_CARDS: 'Summary Cards',
};
