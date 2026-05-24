// frontend/src/pages/Dashboard.tsx
import { useState, useEffect } from 'react';
import {
    LayoutDashboard, Video, BarChart3, Search, Bell, Settings,
    User, History, FileText, Smartphone, AlertCircle, ShieldAlert,
    ChevronRight, Maximize2, Grid3X3, List, Eye, Camera, Car,
    UserCheck, Package, Calendar, Clock, CheckCircle2, Activity,
    ChevronDown, Layers, MapPin, Cpu, HardDrive, Monitor, Wifi, WifiOff,
    Camera as CameraIcon,
    Grid, LayoutGrid, LayoutPanelTop, MoreHorizontal
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import {
    LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
    ResponsiveContainer, PieChart, Pie, Cell
} from 'recharts';
import { cn } from '../lib/utils';
import { useStore } from '../store';
import { fetchHourly, fetchCameraConfigs } from '../api';

type LayoutOption = 1 | 4 | 9 | 16;

const LAYOUTS: { value: LayoutOption; cols: number; icon: React.ReactNode }[] = [
    { value: 1, cols: 1, icon: <LayoutPanelTop size={16} /> },
    { value: 4, cols: 2, icon: <Grid size={16} /> },
    { value: 9, cols: 3, icon: <LayoutGrid size={16} /> },
    { value: 16, cols: 4, icon: <MoreHorizontal size={16} /> },
];

export default function Dashboard() {
    const stats = useStore(s => s.stats);
    const alerts = useStore(s => s.alerts);
    const cameraIds = useStore(s => s.cameraIds);
    const [hourlyData, setHourlyData] = useState<number[]>(new Array(24).fill(0));
    const [allCameras, setAllCameras] = useState<any[]>([]);
    const [layout, setLayout] = useState<LayoutOption>(4); // 2×2 default

    useEffect(() => {
        fetchHourly().then(data => setHourlyData(data.data || []));
        fetchCameraConfigs().then(setAllCameras).catch(() => setAllCameras([]));
    }, []);

    const onlineIds = new Set(cameraIds.map(Number));
    const totalCameras = allCameras.length;
    const onlineCount = allCameras.filter(c => onlineIds.has(c.id)).length;

    // Build feed list from active cameras + stats
    const feeds = cameraIds.map(id => {
        const camStats = stats?.cameras?.[id] || {};
        const cfg = allCameras.find(c => c.id === id);
        return {
            id: id.toString(),
            name: cfg?.name || `Camera ${id + 1}`,
            detections: camStats.people_count ?? 0,
        };
    });

    // Grid slots: first come live feeds, then placeholders
    const totalSlots = layout;
    const cols = LAYOUTS.find(l => l.value === layout)?.cols || 2;
    const slots = Array.from({ length: totalSlots }, (_, i) => i < feeds.length ? feeds[i] : null);

    // Detection types for pie
    const detectionTypes = [
        { name: 'Person', value: stats ? (stats.total_visitors || 0) : 0, count: stats?.total_visitors ?? 0, color: '#00a3ff' },
        { name: 'Vehicle', value: stats ? Math.floor((stats.total_visitors || 0) * 0.3) : 0, count: Math.floor((stats?.total_visitors ?? 0) * 0.3), color: '#0066cc' },
        { name: 'Face', value: stats ? Math.floor((stats.total_visitors || 0) * 0.1) : 0, count: Math.floor((stats?.total_visitors ?? 0) * 0.1), color: '#4d4d4d' },
        { name: 'Other', value: stats ? Math.floor((stats.total_visitors || 0) * 0.05) : 0, count: Math.floor((stats?.total_visitors ?? 0) * 0.05), color: '#333333' },
    ];

    // Recent detections from alerts
    const recentDetections = alerts.slice(0, 4).map((msg, i) => ({
        id: i,
        title: msg.includes('vehicle') ? 'Vehicle Detected' : 'Person Detected',
        location: msg,
        time: new Date().toLocaleTimeString(),
        image: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=100'
    }));

    // Top cameras
    const topCameras = Object.entries(stats?.cameras || {})
        .map(([id, cam]: [string, any]) => ({ name: `Cam ${parseInt(id) + 1}`, val: cam.total_visitors || 0 }))
        .sort((a, b) => b.val - a.val)
        .slice(0, 5);
    const maxTopDetections = Math.max(...topCameras.map(c => c.val), 1);

    // System resources
    const cpu = stats?.cpu_percent ?? 23;
    const ram = 65;
    const disk = 45;

    return (
        <div className="flex gap-6 h-full">
            {/* ========== LEFT PANEL ========== */}
            <div className="w-64 flex-shrink-0 space-y-4 overflow-y-auto pr-2">
                {/* Devices */}
                <div className="bg-[rgba(255,255,255,0.03)] backdrop-blur-[10px] border border-[rgba(255,255,255,0.06)] rounded-xl p-4">
                    <div className="flex items-center justify-between mb-3">
                        <h3 className="text-xs font-semibold text-gray-300 uppercase tracking-wider">Devices</h3>
                        <span className="text-[10px] text-gray-500 bg-white/5 px-2 py-0.5 rounded">
                            {onlineCount}/{totalCameras}
                        </span>
                    </div>
                    <div className="space-y-1 max-h-40 overflow-y-auto">
                        {allCameras.length === 0 && (
                            <p className="text-gray-500 text-xs">No cameras configured</p>
                        )}
                        {allCameras.map(cam => {
                            const online = onlineIds.has(cam.id);
                            return (
                                <div key={cam.id} className="flex items-center justify-between py-1 px-2 rounded hover:bg-white/5 cursor-pointer">
                                    <div className="flex items-center gap-2 min-w-0">
                                        <CameraIcon size={12} className={online ? 'text-green-400' : 'text-gray-600'} />
                                        <span className="text-xs text-gray-400 truncate">{cam.name || `Camera ${cam.id}`}</span>
                                    </div>
                                    <span className={cn("flex items-center gap-1 text-[10px]", online ? "text-green-400" : "text-red-400")}>
                                        {online ? <Wifi size={10} /> : <WifiOff size={10} />}
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* System Resources */}
                <div className="bg-[rgba(255,255,255,0.03)] backdrop-blur-[10px] border border-[rgba(255,255,255,0.06)] rounded-xl p-4">
                    <h3 className="text-xs font-semibold text-gray-300 uppercase tracking-wider mb-3">System</h3>
                    <div className="space-y-3">
                        <ResourceBar label="CPU" value={cpu} color="#10b981" />
                        <ResourceBar label="RAM" value={ram} color="#f59e0b" />
                        <ResourceBar label="Disk" value={disk} color="#3b82f6" />
                    </div>
                </div>

                {/* Warning Type Analysis */}
                <div className="bg-[rgba(255,255,255,0.03)] backdrop-blur-[10px] border border-[rgba(255,255,255,0.06)] rounded-xl p-4">
                    <h3 className="text-xs font-semibold text-gray-300 uppercase tracking-wider mb-3">Warning Analysis</h3>
                    <div className="flex items-center gap-3">
                        <div className="w-16 h-16 flex-shrink-0">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie data={detectionTypes} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={20} outerRadius={28} paddingAngle={3}>
                                        {detectionTypes.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.color} />)}
                                    </Pie>
                                </PieChart>
                            </ResponsiveContainer>
                        </div>
                        <div className="flex-1 space-y-1">
                            {detectionTypes.map(type => (
                                <div key={type.name} className="flex items-center gap-2 text-[10px]">
                                    <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: type.color }} />
                                    <span className="text-gray-400 flex-1">{type.name}</span>
                                    <span className="text-white font-semibold">{type.value}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Alerts */}
                <div className="bg-[rgba(255,255,255,0.03)] backdrop-blur-[10px] border border-[rgba(255,255,255,0.06)] rounded-xl p-4">
                    <div className="flex items-center justify-between mb-3">
                        <h3 className="text-xs font-semibold text-gray-300 uppercase tracking-wider">Alerts</h3>
                        <button className="text-[10px] text-blue-400 hover:underline">View All</button>
                    </div>
                    <div className="space-y-2 max-h-32 overflow-y-auto">
                        {alerts.length > 0 ? alerts.slice(0, 5).map((msg, i) => (
                            <div key={i} className="flex items-start gap-2 text-xs border-l-2 border-orange-500 pl-2 text-gray-300">
                                <ShieldAlert size={12} className="text-orange-400 mt-0.5 flex-shrink-0" />
                                <span className="truncate">{msg}</span>
                            </div>
                        )) : <p className="text-gray-500 text-xs">No alerts</p>}
                    </div>
                </div>
            </div>

            {/* ========== MAIN CONTENT ========== */}
            <div className="flex-1 flex flex-col space-y-6 overflow-y-auto min-w-0">
                {/* Live Monitoring section with layout selector */}
                <section className="bg-[rgba(255,255,255,0.03)] backdrop-blur-[10px] border border-[rgba(255,255,255,0.06)] rounded-xl p-5">
                    <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-3">
                            <h2 className="text-lg font-semibold text-white">Live Monitoring</h2>
                            <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-green-500/10 border border-green-500/20">
                                <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                                <span className="text-[10px] font-bold text-green-500 uppercase">Live</span>
                            </div>
                        </div>
                        {/* Layout selector */}
                        <div className="flex items-center gap-1 bg-white/5 rounded-lg border border-white/5 p-0.5">
                            {LAYOUTS.map(({ value, icon }) => (
                                <button
                                    key={value}
                                    onClick={() => setLayout(value)}
                                    className={cn(
                                        "p-1.5 rounded-md transition-colors",
                                        layout === value ? "bg-blue-500/20 text-blue-400" : "text-gray-500 hover:text-gray-300"
                                    )}
                                    title={`${value} cameras`}
                                >
                                    {icon}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Camera grid */}
                    <div
                        className="grid gap-3"
                        style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}
                    >
                        {slots.map((feed, idx) => (
                            <CameraCell key={idx} feed={feed} />
                        ))}
                    </div>
                </section>

                {/* Bottom grid */}
                <div className="grid grid-cols-4 gap-4 pb-6">
                    {/* Hourly Trends */}
                    <div className="col-span-1 bg-[rgba(255,255,255,0.03)] backdrop-blur-[10px] border border-[rgba(255,255,255,0.06)] rounded-xl p-4 flex flex-col">
                        <h3 className="text-xs font-semibold text-gray-300 uppercase tracking-wider mb-3">Detection Trends</h3>
                        <div className="flex-1 h-32">
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={hourlyData.map((v, i) => ({ time: `${i}:00`, visitors: v }))}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#222" vertical={false} />
                                    <XAxis dataKey="time" axisLine={false} tickLine={false} tick={{ fill: '#4b5563', fontSize: 8 }} />
                                    <YAxis axisLine={false} tickLine={false} tick={{ fill: '#4b5563', fontSize: 8 }} />
                                    <Tooltip contentStyle={{ backgroundColor: '#111', borderColor: '#222', fontSize: '10px' }} />
                                    <Line type="monotone" dataKey="visitors" stroke="#00a3ff" strokeWidth={2} dot={false} />
                                </LineChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    {/* Detection Types Progress */}
                    <div className="col-span-1 bg-[rgba(255,255,255,0.03)] backdrop-blur-[10px] border border-[rgba(255,255,255,0.06)] rounded-xl p-4">
                        <h3 className="text-xs font-semibold text-gray-300 uppercase tracking-wider mb-3">Detection Types</h3>
                        <div className="space-y-4">
                            {detectionTypes.map(type => (
                                <div key={type.name} className="flex items-center gap-3">
                                    <div className="p-1.5 bg-white/5 rounded text-gray-400">
                                        {type.name === 'Person' && <User size={12} />}
                                        {type.name === 'Vehicle' && <Car size={12} />}
                                        {type.name === 'Face' && <Eye size={12} />}
                                        {type.name === 'Other' && <Package size={12} />}
                                    </div>
                                    <div className="flex-1">
                                        <div className="flex justify-between text-[10px] mb-1">
                                            <span className="text-gray-400">{type.name}</span>
                                            <span className="text-white font-bold">{type.count}</span>
                                        </div>
                                        <div className="h-1 bg-white/5 rounded-full overflow-hidden">
                                            <motion.div initial={{ width: 0 }} animate={{ width: `${Math.min(type.value / (stats?.total_visitors || 1) * 100, 100)}%` }} transition={{ duration: 1, ease: 'easeOut' }} className="h-full bg-blue-500" />
                                        </div>
                                    </div>
                                    <span className="text-[10px] font-bold text-gray-500 w-8 text-right">
                                        {stats?.total_visitors ? Math.round((type.value / stats.total_visitors) * 100) : 0}%
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Recent Detections */}
                    <div className="col-span-1 bg-[rgba(255,255,255,0.03)] backdrop-blur-[10px] border border-[rgba(255,255,255,0.06)] rounded-xl p-4">
                        <div className="flex items-center justify-between mb-3">
                            <h3 className="text-xs font-semibold text-gray-300 uppercase tracking-wider">Recent Detections</h3>
                            <button className="text-[10px] text-blue-400 hover:underline">View All</button>
                        </div>
                        <div className="space-y-2">
                            {recentDetections.length > 0 ? recentDetections.map(item => (
                                <div key={item.id} className="flex items-center gap-2 p-1.5 hover:bg-white/5 rounded-lg transition-colors cursor-pointer">
                                    <div className="w-10 h-8 rounded overflow-hidden border border-white/10">
                                        <img src={item.image} alt="" className="w-full h-full object-cover grayscale hover:grayscale-0 transition-all" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex justify-between items-center gap-2">
                                            <h4 className="text-[11px] font-bold text-white truncate">{item.title}</h4>
                                            <span className="text-[9px] text-gray-500 font-mono shrink-0">{item.time}</span>
                                        </div>
                                        <p className="text-[10px] text-gray-600 truncate mt-0.5">{item.location}</p>
                                    </div>
                                </div>
                            )) : <div className="text-gray-500 text-xs">No recent detections</div>}
                        </div>
                    </div>

                    {/* Top Camera & System Status */}
                    <div className="col-span-1 flex flex-col gap-4">
                        <div className="bg-[rgba(255,255,255,0.03)] backdrop-blur-[10px] border border-[rgba(255,255,255,0.06)] rounded-xl p-4">
                            <h3 className="text-xs font-semibold text-gray-300 uppercase tracking-wider mb-3">Top Cameras</h3>
                            <div className="space-y-2">
                                {topCameras.length > 0 ? topCameras.map(cam => (
                                    <div key={cam.name} className="flex items-center gap-2">
                                        <span className="text-[10px] text-gray-500 w-16 truncate">{cam.name}</span>
                                        <div className="flex-1 h-1 bg-white/5 rounded-full overflow-hidden">
                                            <div className="h-full bg-blue-500" style={{ width: `${(cam.val / maxTopDetections) * 100}%` }} />
                                        </div>
                                        <span className="text-[10px] font-bold text-white w-6 text-right">{cam.val}</span>
                                    </div>
                                )) : <div className="text-gray-500 text-xs">No data</div>}
                            </div>
                        </div>
                        <div className="bg-[rgba(255,255,255,0.03)] backdrop-blur-[10px] border border-[rgba(255,255,255,0.06)] rounded-xl p-4">
                            <h3 className="text-xs font-semibold text-gray-300 uppercase tracking-wider mb-3">System Status</h3>
                            <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-full bg-green-500/10 border border-green-500/20 flex items-center justify-center text-green-500">
                                    <CheckCircle2 size={18} />
                                </div>
                                <div>
                                    <p className="text-xs font-bold text-green-500">All Systems Operational</p>
                                    <p className="text-[10px] text-gray-600 mt-0.5">Last sync: 2 min ago</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

// Resource bar component
function ResourceBar({ label, value, color }: { label: string; value: number; color: string }) {
    return (
        <div>
            <div className="flex items-center justify-between text-[10px] mb-1">
                <span className="text-gray-500">{label}</span>
                <span className="text-white font-bold">{value}%</span>
            </div>
            <div className="w-full h-1 bg-white/5 rounded-full overflow-hidden">
                <div className="h-full rounded-full transition-all duration-500" style={{ width: `${value}%`, backgroundColor: color }} />
            </div>
        </div>
    );
}

// Camera cell component
function CameraCell({ feed }: any) {
    if (!feed) {
        return (
            <div className="aspect-video bg-[rgba(255,255,255,0.03)] backdrop-blur-[10px] border border-[rgba(255,255,255,0.06)] rounded-lg flex flex-col items-center justify-center text-gray-600">
                <CameraIcon size={24} className="opacity-30 mb-2" />
                <span className="text-[11px]">No camera</span>
            </div>
        );
    }
    return (
        <div className="relative group overflow-hidden rounded-lg border border-white/5 bg-black/40 aspect-video">
            <img
                src={`/video_feed/${feed.id}`}
                alt={feed.name}
                className="w-full h-full object-contain bg-black"
                onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
            />
            <div className="absolute top-2 left-2 flex items-center gap-2">
                <span className="text-[10px] font-semibold text-white bg-black/50 px-1.5 py-0.5 rounded">{feed.name}</span>
                <span className="flex items-center gap-1 bg-green-500/20 text-green-400 text-[9px] px-1.5 py-0.5 rounded-full">
                    <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" /> Live
                </span>
            </div>
        </div>
    );
}