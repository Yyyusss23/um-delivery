'use client';

import { useDashboardStore } from './useDashboardStore';
import { WIDGET_REGISTRY } from './WidgetRegistry';
import { cn } from '@/lib/utils';
import { LayoutEditor } from './LayoutEditor';
import { Settings2 } from 'lucide-react';

export function DashboardGrid() {
    const { widgets, isEditMode, toggleEditMode } = useDashboardStore();

    // Sort widgets by order
    const sortedWidgets = [...widgets].sort((a, b) => a.order - b.order);
    const visibleWidgets = sortedWidgets.filter((w) => w.visible);

    return (
        <div className="space-y-6 relative">
            <div className="flex justify-end mb-4">
                <button
                    onClick={toggleEditMode}
                    className={cn(
                        "flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors",
                        isEditMode
                            ? "bg-indigo-100 text-indigo-700"
                            : "bg-white text-slate-600 hover:bg-slate-50 border border-slate-200"
                    )}
                >
                    <Settings2 className="w-4 h-4" />
                    {isEditMode ? 'Done Editing' : 'Customize Dashboard'}
                </button>
            </div>

            {/* Layout Editor Panel - Only visible in Edit Mode */}
            {isEditMode && (
                <div className="mb-6 p-4 bg-slate-50 border border-slate-200 rounded-lg animate-in slide-in-from-top-2">
                    <LayoutEditor />
                </div>
            )}

            {/* Render Widgets */}
            <div className="grid grid-cols-1 gap-6">
                {visibleWidgets.map((widget) => {
                    const Component = WIDGET_REGISTRY[widget.type];
                    if (!Component) return null;

                    return (
                        <div key={widget.id} className="animate-in fade-in zoom-in-95 duration-300">
                            <Component />
                        </div>
                    );
                })}

                {visibleWidgets.length === 0 && (
                    <div className="flex flex-col items-center justify-center p-12 bg-slate-50 border-2 border-dashed border-slate-200 rounded-lg text-slate-400">
                        <p>No widgets visible.</p>
                        <button onClick={toggleEditMode} className="mt-2 text-indigo-600 hover:underline">
                            Open Settings
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}
