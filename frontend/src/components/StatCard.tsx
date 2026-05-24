// src/components/StatCard.tsx
import { cn } from '../lib/utils';

interface StatCardProps {
    icon: React.ReactNode;
    label: string;
    value: string | number;
    color?: string;
    className?: string;
}

export default function StatCard({ icon, label, value, color = 'text-blue-400', className }: StatCardProps) {
    return (
        <div className={cn("bg-white/5 p-4 rounded-xl flex items-center gap-4", className)}>
            <div className={cn("p-3 bg-white/10 rounded-lg", color)}>
                {icon}
            </div>
            <div>
                <p className="text-xs text-gray-400">{label}</p>
                <p className="text-xl font-bold text-white">{value}</p>
            </div>
        </div>
    );
}