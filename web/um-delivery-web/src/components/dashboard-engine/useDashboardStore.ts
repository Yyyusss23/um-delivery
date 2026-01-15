import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type WidgetType = 'REVENUE_CHART' | 'ACTIVITY_HEATMAP' | 'DRIVER_PERFORMANCE' | 'FLEET_STATUS' | 'SUMMARY_CARDS';

export interface DashboardWidget {
    id: string; // unique instance ID
    type: WidgetType;
    visible: boolean;
    order: number;
}

interface DashboardState {
    widgets: DashboardWidget[];
    isEditMode: boolean;
    toggleEditMode: () => void;
    toggleWidgetVisibility: (id: string) => void;
    moveWidget: (id: string, direction: 'up' | 'down') => void;
    resetLayout: () => void;
}

const DEFAULT_LAYOUT: DashboardWidget[] = [
    { id: 'summary-cards', type: 'SUMMARY_CARDS', visible: true, order: 0 },
    { id: 'fleet-status', type: 'FLEET_STATUS', visible: true, order: 1 },
    { id: 'revenue-chart', type: 'REVENUE_CHART', visible: true, order: 2 },
    { id: 'driver-perf', type: 'DRIVER_PERFORMANCE', visible: true, order: 3 },
    { id: 'activity-map', type: 'ACTIVITY_HEATMAP', visible: true, order: 4 },
];

export const useDashboardStore = create<DashboardState>()(
    persist(
        (set) => ({
            widgets: DEFAULT_LAYOUT,
            isEditMode: false,
            toggleEditMode: () => set((state) => ({ isEditMode: !state.isEditMode })),
            toggleWidgetVisibility: (id) =>
                set((state) => ({
                    widgets: state.widgets.map((w) =>
                        w.id === id ? { ...w, visible: !w.visible } : w
                    ),
                })),
            moveWidget: (id, direction) =>
                set((state) => {
                    const index = state.widgets.findIndex((w) => w.id === id);
                    if (index === -1) return {};

                    const newWidgets = [...state.widgets];
                    const targetIndex = direction === 'up' ? index - 1 : index + 1;

                    if (targetIndex >= 0 && targetIndex < newWidgets.length) {
                        const temp = newWidgets[index];
                        newWidgets[index] = newWidgets[targetIndex];
                        newWidgets[targetIndex] = temp;

                        // Update order properties
                        newWidgets.forEach((w, i) => (w.order = i));
                    }
                    return { widgets: newWidgets };
                }),
            resetLayout: () => set({ widgets: DEFAULT_LAYOUT }),
        }),
        {
            name: 'dashboard-layout-storage',
            partialize: (state) => ({ widgets: state.widgets }), // Only persist widgets
        }
    )
);
