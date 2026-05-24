// frontend/src/pages/LiveMonitoring.tsx
import { useState, useEffect } from 'react';
import { useStore } from '../store';
import { fetchCameraConfigs } from '../api';
import { Camera, Maximize2, Grid, LayoutGrid, LayoutPanelTop, MoreHorizontal } from 'lucide-react';
import { cn } from '../lib/utils';

type LayoutOption = 1 | 4 | 9 | 16;

const LAYOUTS: { value: LayoutOption; cols: number; icon: React.ReactNode }[] = [
    { value: 1, cols: 1, icon: <LayoutPanelTop size={16} /> },
    { value: 4, cols: 2, icon: <Grid size={16} /> },
    { value: 9, cols: 3, icon: <LayoutGrid size={16} /> },
    { value: 16, cols: 4, icon: <MoreHorizontal size={16} /> },
];

export default function LiveMonitoring() {
    const cameraIds = useStore(s => s.cameraIds);   // online cameras (IDs)
    const stats = useStore(s => s.stats);
    const [allCameras, setAllCameras] = useState<any[]>([]);
    const [layout, setLayout] = useState<LayoutOption>(4); // default 2x2

    useEffect(() => {
        fetchCameraConfigs().then(setAllCameras).catch(() => setAllCameras([]));
    }, []);

    // Active streams formatting
    const feeds = cameraIds.map(id => {
        const cfg = allCameras.find(c => c.id === id);
        return {
            id,
            name: cfg?.name || `Camera Stream ${id + 1}`
        };
    });

    const totalSlots = layout;
    const cols = LAYOUTS.find(l => l.value === layout)?.cols || 2;
    const slots = Array.from({ length: totalSlots }, (_, i) => i < feeds.length ? feeds[i] : null);

    return (
        <div className="space-y-4 h-full flex flex-col">
            <div className="flex justify-between items-center flex-shrink-0">
                <div>
                    <h2 className="text-2xl font-bold text-white">Live Monitoring Matrix</h2>
                    <p className="text-xs text-gray-500">Real-time synchronized video stream layout array with overlay metrics</p>
                </div>

                <div className="flex items-center gap-1 bg-[rgba(255,255,255,0.03)] backdrop-blur-[10px] border border-[rgba(255,255,255,0.06)] p-0.5 rounded">
                    {LAYOUTS.map(l => (
                        <button
                            key={l.value}
                            onClick={() => setLayout(l.value)}
                            className={cn(
                                "p-2 rounded text-gray-500 hover:text-white transition-all",
                                layout === l.value ? "bg-blue-500 text-white shadow-lg shadow-blue-500/20" : "hover:bg-white/5"
                            )}
                        >
                            {l.icon}
                        </button>
                    ))}
                </div>
            </div>

            <div className="flex-1 grid gap-3 overflow-y-auto pr-1" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
                {slots.map((feed, i) => (
                    <StreamCell key={feed ? feed.id : `empty-cell-${i}`} feed={feed} />
                ))}
            </div>
        </div>
    );
}

function StreamCell({ feed }: { feed: any }) {
    if (!feed) {
        return (
            <div className="aspect-video bg-[rgba(255,255,255,0.03)] backdrop-blur-[10px] border border-[rgba(255,255,255,0.06)] rounded-lg flex flex-col items-center justify-center text-gray-600">
                <Camera size={24} className="opacity-20 mb-2" />
                <span className="text-xs">No active terminal feed slotted</span>
            </div>
        );
    }

    return (
        <div className="relative group overflow-hidden rounded-lg border border-[rgba(255,255,255,0.06)] bg-black/40 aspect-video">
            <img
                src={`/video_feed/${feed.id}`}
                alt={feed.name}
                className="w-full h-full object-contain bg-black"
                onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
            />
            {/* HUD */}
            <div className="absolute top-0 left-0 p-2 w-full flex justify-between items-start">
                <span className="text-[10px] font-bold text-white/90 bg-black/40 px-1 rounded uppercase tracking-wider">
                    {feed.name}
                </span>
                <div className="flex items-center gap-1 bg-black/40 px-1.5 py-0.5 rounded backdrop-blur-sm">
                    <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                    <span className="text-[9px] font-bold text-green-500 uppercase">Live</span>
                </div>
            </div>
            <div className="absolute bottom-0 left-0 right-0 p-2 bg-gradient-to-t from-black/80 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex justify-between items-center">
                <span className="text-[10px] text-gray-400 font-mono">ID: {feed.id}</span>
                <button className="text-white hover:text-blue-400 transition-colors p-1 bg-black/40 rounded"><Maximize2 size={12} /></button>
            </div>
        </div>
    );
}