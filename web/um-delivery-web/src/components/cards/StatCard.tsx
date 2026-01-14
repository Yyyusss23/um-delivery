import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LucideIcon } from "lucide-react";

interface StatCardProps {
    title: string;
    value: number;
    icon: LucideIcon;
    description?: string;
    trend?: string;
    className?: string;
}

export function StatCard({ title, value, icon: Icon, description, className }: StatCardProps) {
    return (
        <div className={`glass-card relative overflow-hidden rounded-xl p-6 ${className}`}>

            <div className="relative z-10 flex justify-between items-start">
                <div>
                    <h3 className="text-sm font-medium text-slate-500">{title}</h3>
                    <div className="mt-2 flex items-baseline space-x-2">
                        <span className="text-3xl font-bold text-slate-900">{value}</span>
                    </div>
                    {description && (
                        <p className="mt-1 text-xs text-slate-400">{description}</p>
                    )}
                </div>
                <div className="rounded-lg bg-indigo-50 p-2 shadow-sm border border-indigo-100/50">
                    <Icon className="h-5 w-5 text-indigo-500" />
                </div>
            </div>
        </div>
    );
}
