// frontend/src/components/Sidebar.tsx
import { Link } from 'react-router-dom';
import { cn } from '../lib/utils';
import {
    LayoutDashboard, Video, BarChart3, Search, Bell, Settings,
    Eye, FileText, Smartphone, ShieldAlert, Activity, MapPin,
    Cpu
} from 'lucide-react';
import { useStore } from '../store';

const NAV_ITEMS = [
    { path: '/', label: 'Dashboard', icon: LayoutDashboard },
    { path: '/live', label: 'Live Monitoring', icon: Video },
    { path: '/analytics', label: 'Analytics', icon: BarChart3 },
    { path: '/detections', label: 'Detections', icon: Eye },
    { path: '/playback', label: 'Playback', icon: Search },
    { path: '/reports', label: 'Reports', icon: FileText },
    { path: '/devices', label: 'Devices', icon: Smartphone },
    { path: '/alerts', label: 'Alerts', icon: Bell, badge: true },
    { path: '/system', label: 'System', icon: Activity },
    { path: '/settings', label: 'Settings', icon: Settings },
    { path: '/zones', label: 'Zone Editor', icon: MapPin },
    { path: '/events', label: 'Events', icon: Bell },
    { path: '/algorithms', label: 'Algorithms', icon: Cpu },
];

export default function Sidebar({ currentPath }: { currentPath: string }) {
    const alertsCount = useStore(s => s.alerts.length);
    const platformName = useStore(s => s.platformName);
    const logoUrl = useStore(s => s.logoUrl);

    return (
        <aside className="w-60 flex-shrink-0 h-screen flex flex-col bg-[rgba(255,255,255,0.03)] backdrop-blur-[10px] border-r border-[rgba(255,255,255,0.06)]">
            {/* Logo */}
            <div className="px-5 pt-6 pb-4 flex items-center gap-3">
                <img
                    src={logoUrl || '/vite.svg'}
                    alt="Logo"
                    className="w-7 h-7 rounded-md object-contain"
                    onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
                />
                <div>
                    <h1 className="text-base font-semibold text-white leading-tight">
                        {platformName || 'RADA'}
                    </h1>
                    <p className="text-[10px] text-gray-500 font-medium uppercase tracking-wider">CV Analytics</p>
                </div>
            </div>

            {/* Navigation */}
            <nav className="flex-1 px-3 py-2 space-y-0.5 overflow-y-auto scrollbar-hide">
                {NAV_ITEMS.map(item => (
                    <Link
                        key={item.path}
                        to={item.path}
                        className={cn(
                            "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-150",
                            currentPath === item.path
                                ? "bg-blue-600/10 text-blue-400 shadow-sm"
                                : "text-gray-400 hover:text-gray-200 hover:bg-white/5"
                        )}
                    >
                        <item.icon size={17} strokeWidth={1.8} />
                        <span className="truncate">{item.label}</span>
                        {item.badge && alertsCount > 0 && (
                            <span className="ml-auto bg-red-500/20 text-red-400 text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                                {alertsCount}
                            </span>
                        )}
                    </Link>
                ))}
            </nav>

            {/* Footer */}
            <div className="px-5 pb-5 pt-3 border-t border-white/5 text-[10px] text-gray-600">
                <p>© {new Date().getFullYear()} {platformName}</p>
            </div>
        </aside>
    );
}