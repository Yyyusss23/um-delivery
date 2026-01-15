'use client';

import { useDashboardStore } from './useDashboardStore';
import { WIDGET_LABELS } from './WidgetRegistry';
import { GripVertical, Eye, EyeOff, ArrowUp, ArrowDown } from 'lucide-react';
import { cn } from '@/lib/utils';

export function LayoutEditor() {
    const { widgets, toggleWidgetVisibility, moveWidget } = useDashboardStore();
    const sortedWidgets = [...widgets].sort((a, b) => a.order - b.order);

    return (
        <div className="space-y-4">
            <h3 className="text-sm font-semibold text-slate-900">Dashboard Layout</h3>
            <div className="space-y-2">
                {sortedWidgets.map((widget, index) => (
                    <div
                        key={widget.id}
                        className={cn(
                            "flex items-center justify-between p-3 bg-white rounded-md border transition-all",
                            widget.visible ? "border-slate-200 shadow-sm" : "border-slate-100 bg-slate-50 opacity-75"
                        )}
                    >
                        <div className="flex items-center gap-3">
                            <span className="text-slate-400 cursor-move">
                                <GripVertical className="w-4 h-4" />
                            </span>
                            <span className={cn("text-sm font-medium", !widget.visible && "text-slate-500 line-through")}>
                                {WIDGET_LABELS[widget.type]}
                            </span>
                        </div>

                        <div className="flex items-center gap-2">
                            <button
                                onClick={() => moveWidget(widget.id, 'up')}
                                disabled={index === 0}
                                className="p-1 text-slate-400 hover:text-indigo-600 disabled:opacity-30 disabled:hover:text-slate-400"
                                title="Move Up"
                            >
                                <ArrowUp className="w-4 h-4" />
                            </button>
                            <button
                                onClick={() => moveWidget(widget.id, 'down')}
                                disabled={index === sortedWidgets.length - 1}
                                className="p-1 text-slate-400 hover:text-indigo-600 disabled:opacity-30 disabled:hover:text-slate-400"
                                title="Move Down"
                            >
                                <ArrowDown className="w-4 h-4" />
                            </button>
                            <div className="w-px h-4 bg-slate-200 mx-1" />
                            <button
                                onClick={() => toggleWidgetVisibility(widget.id)}
                                className={cn(
                                    "p-1.5 rounded transition-colors",
                                    widget.visible
                                        ? "text-indigo-600 bg-indigo-50 hover:bg-indigo-100"
                                        : "text-slate-400 hover:text-slate-600 hover:bg-slate-200"
                                )}
                                title={widget.visible ? "Hide" : "Show"}
                            >
                                {widget.visible ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                            </button>
                        </div>
                    </div>
                ))}
            </div>
            <p className="text-xs text-slate-500 mt-2">
                Your changes are saved automatically.
            </p>
        </div>
    );
}
