// frontend/src/pages/Analytics.tsx
import { useState, useEffect } from 'react';
import { useStore } from '../store';
import { motion } from "motion/react";
import {
    Users, Clock, ShoppingCart, Activity, TrendingUp, TrendingDown,
    Maximize2, MapPin, Camera
} from 'lucide-react';

import VisitorCounting from './VisitorCountingPage';
import HeatmapPage from './HeatmapPage';
import QueueDetection from './QueueDetectionPage';
import CustomerJourney from './CustomerJourneyPage';
import Demographics from './DemographicPage'; // Fixed: Added 's' to match sidebar
import EmployeeAttendance from './EmployeeAttendancePage';
import OdooIntegration from './OdooIntegrationPage';
import UniformCompliance from './UniformCompliancePage';
import SuspiciousBehavior from './SuspiciousBehaviorPage';

// NOTE: Check your sidebar for these two. If they don't exist yet,
// you may need to comment them out until you create the files:
// import UniformCompliance from './UniformCompliancePage';
// import SuspiciousBehavior from './SuspiciousBehaviorPage';

const TABS = [
    { id: 'retail', label: 'Retail Analytics' },
    { id: 'visitors', label: 'Visitor Counting' },
    { id: 'heatmaps', label: 'Heatmaps' },
    { id: 'queues', label: 'Queue Detection' },
    { id: 'journey', label: 'Customer Journey' },
    { id: 'demographics', label: 'Demographics' },
    { id: 'uniform', label: 'Uniform Compliance' },
    { id: 'security', label: 'Security' },
    { id: 'attendance', label: 'Attendance' },
    { id: 'odoo', label: 'Odoo Sync' },
];

// ---------- Helpers (from original analytics) ----------
const formatDwell = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = Math.round(sec % 60);
    return `${m}m ${s}s`;
};

// ---------- KPI Card (original) ----------
const KpiCard = ({ icon: Icon, label, value, delta, deltaColor, color }: any) => (
    <div className="glass rounded-xl p-6 flex flex-col gap-3 hover:bg-white/10 transition-colors">
        <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-400">{label}</span>
            <Icon size={20} className={color} />
        </div>
        <div className="text-3xl font-bold text-white">{value}</div>
        <div className={`flex items-center gap-1 text-sm font-semibold ${deltaColor}`}>
            {delta > 0 ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
            <span>{delta > 0 ? `↑ +${delta}` : `↓ ${Math.abs(delta)}`} vs hier</span>
        </div>
    </div>
);

// ---------- Zones List (original) ----------
const ZonesList = ({ data }: { data: any[] }) => {
    if (!data || data.length === 0) {
        return (
            <div className="text-center py-10 text-gray-500">
                <MapPin size={32} className="mx-auto mb-2 opacity-40" />
                <p className="text-sm">Aucune zone active</p>
                <p className="text-xs mt-1">Configure zones in the Zone Editor to see live data.</p>
            </div>
        );
    }
    return (
        <div className="space-y-2 max-h-72 overflow-y-auto">
            {data.map((zone: any) => (
                <div key={zone.name} className="flex items-center justify-between p-3 glass rounded hover:bg-white/10 transition-colors">
                    <div>
                        <p className="text-sm font-medium text-white">{zone.name}</p>
                        <p className="text-[10px] text-gray-500">{zone.total_entries} entrées totales</p>
                    </div>
                    <div className="text-right">
                        <p className="text-lg font-bold text-white">{zone.current_count}</p>
                        <p className="text-xs text-blue-400">{formatDwell(zone.avg_dwell_sec)} moy.</p>
                    </div>
                </div>
            ))}
        </div>
    );
};

// ---------- Trajectory Viewer (original) ----------
function TrajectoryView({ cameraId }: { cameraId: number }) {
    const [img, setImg] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    useEffect(() => {
        setLoading(true);
        fetch(`/api/analytics/trajectory/${cameraId}`)
            .then(r => r.ok ? r.json() : null)
            .then(data => setImg(data?.image || null))
            .catch(() => setImg(null))
            .finally(() => setLoading(false));
    }, [cameraId]);
    if (loading) return <div className="text-center py-20 text-gray-500">Chargement…</div>;
    if (!img) return (
        <div className="text-center py-20 text-gray-500">
            <Maximize2 size={32} className="mx-auto mb-2 opacity-40" />
            <p>Trajectory map non disponible</p>
        </div>
    );
    return <img src={`data:image/png;base64,${img}`} className="w-full h-80 object-contain bg-black/30 rounded-lg" />;
}

// ---------- Main Analytics Component ----------
export default function Analytics() {
    const stats = useStore(s => s.stats);
    const cameraIds = useStore(s => s.cameraIds);
    const [activeTab, setActiveTab] = useState('retail');

    // ---- Original Analytics state (for retail tab) ----
    const [selectedCam, setSelectedCam] = useState(cameraIds[0] ?? 0);
    const [visitorsDelta] = useState(12);
    const [insideDelta] = useState(4);
    const [dwellDelta] = useState(-45);
    const [conversionDelta] = useState(3);
    const [heatmapImg, setHeatmapImg] = useState<string | null>(null);
    const [heatmapLoading, setHeatmapLoading] = useState(true);
    const [zoneData, setZoneData] = useState<any[]>([]);
    const [zonesLoading, setZonesLoading] = useState(true);
    const [viewMode, setViewMode] = useState<'heatmap' | 'trajectory'>('heatmap');
    const [mapBase, setMapBase] = useState<'live' | 'map'>('live');
    const [uploadingMap, setUploadingMap] = useState(false);

    const camStats = stats?.cameras?.[selectedCam] || {};
    const currentInside = camStats.current_zone_counts
        ? (Object.values(camStats.current_zone_counts) as number[]).reduce((a, b) => a + b, 0)
        : 0;
    const avgDwellAllZones = camStats.avg_dwell ?? 0;

    useEffect(() => {
        setHeatmapLoading(true);
        fetch(`/api/analytics/heatmap/${selectedCam}`)
            .then(r => r.ok ? r.json() : null)
            .then(data => setHeatmapImg(data?.image || null))
            .catch(() => setHeatmapImg(null))
            .finally(() => setHeatmapLoading(false));
    }, [selectedCam]);

    useEffect(() => {
        setZonesLoading(true);
        fetch(`/api/analytics/zone_current/${selectedCam}`)
            .then(r => r.ok ? r.json() : null)
            .then(data => setZoneData(Array.isArray(data) ? data : []))
            .catch(() => setZoneData([]))
            .finally(() => setZonesLoading(false));
    }, [selectedCam]);

    return (
        <div className="space-y-6">
            {/* ---- Tab bar ---- */}
            <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
                {TABS.map(tab => (
                    <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${activeTab === tab.id
                                ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/25'
                                : 'glass text-gray-400 hover:text-white'
                            }`}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            {/* ---- Tab content ---- */}
            {activeTab === 'retail' && (
                <div className="space-y-6">
                    {/* Header */}
                    <div className="flex flex-wrap items-center justify-between gap-4">
                        <div>
                            <h2 className="text-2xl font-bold text-white">Retail Video Analytics</h2>
                            <p className="text-xs text-gray-500 mt-1">
                                Store #042 — Agdal Mall, Rabat | {new Date().toLocaleDateString('fr-FR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                            </p>
                        </div>
                        <div className="flex items-center gap-4">
                            <select
                                value={selectedCam}
                                onChange={(e) => setSelectedCam(Number(e.target.value))}
                                className="glass rounded-lg px-4 py-2 text-white text-sm focus:outline-none"
                            >
                                {cameraIds.map(id => (
                                    <option key={id} value={id}>{`Caméra ${id + 1} — Allée centrale`}</option>
                                ))}
                            </select>
                            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-green-500/10 border border-green-500/20">
                                <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                                <span className="text-[10px] font-bold text-green-500 uppercase tracking-wider">Live</span>
                            </div>
                        </div>
                    </div>

                    {/* KPIs */}
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                        <KpiCard icon={Users} label="Visiteurs aujourd'hui" value={stats?.total_visitors ?? 0} delta={visitorsDelta} deltaColor="text-green-400" color="text-blue-400" />
                        <KpiCard icon={Activity} label="Dans le magasin" value={currentInside} delta={insideDelta} deltaColor="text-green-400" color="text-orange-400" />
                        <KpiCard icon={Clock} label="Temps moyen de présence" value={formatDwell(avgDwellAllZones)} delta={dwellDelta > 0 ? -dwellDelta : dwellDelta} deltaColor={dwellDelta > 0 ? "text-red-400" : "text-green-400"} color="text-purple-400" />
                        <KpiCard icon={ShoppingCart} label="Taux de conversion zone" value={`${stats?.conversion_rate?.toFixed(0) ?? 0}%`} delta={conversionDelta} deltaColor="text-green-400" color="text-emerald-400" />
                    </div>

                    {/* Heatmap / Trajectory & Zone Details */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <div className="glass rounded-xl p-4 space-y-4">
                            <div className="flex gap-4 items-start">
                                <div className="w-48 aspect-video bg-black rounded-lg overflow-hidden">
                                    <img src={`/video_feed/${selectedCam}`} className="w-full h-full object-contain" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                                </div>
                                <div className="flex-1">
                                    <h3 className="text-sm font-bold text-white mb-2">Live View – Camera {selectedCam + 1}</h3>
                                    <p className="text-xs text-gray-400">Heatmap and trajectory are generated from this feed.</p>
                                </div>
                            </div>
                            <div className="flex items-center justify-between">
                                <h3 className="text-sm font-bold text-white">
                                    {viewMode === 'heatmap' ? 'Heatmap du flux client' : 'Trajectoires client'}
                                </h3>
                                <div className="flex items-center gap-2">
                                    {viewMode === 'heatmap' && (
                                        <>
                                            <select value={mapBase} onChange={(e) => setMapBase(e.target.value as 'live' | 'map')} className="glass rounded px-2 py-0.5 text-xs text-white">
                                                <option value="live">Live View</option>
                                                <option value="map">Store Map</option>
                                            </select>
                                            {mapBase === 'map' && (
                                                <label className="text-xs glass px-2 py-1 rounded text-gray-400 hover:text-white cursor-pointer">
                                                    {uploadingMap ? 'Uploading…' : 'Upload Map'}
                                                    <input type="file" accept="image/*" className="hidden" onChange={async (e) => {
                                                        const file = e.target.files?.[0]; if (!file) return;
                                                        setUploadingMap(true);
                                                        const form = new FormData(); form.append('file', file);
                                                        await fetch(`/api/cameras/config/${selectedCam}/upload-map`, { method: 'POST', body: form });
                                                        setUploadingMap(false);
                                                        setHeatmapImg(null);
                                                    }} />
                                                </label>
                                            )}
                                        </>
                                    )}
                                    <button onClick={() => setViewMode(m => m === 'heatmap' ? 'trajectory' : 'heatmap')} className="text-xs glass px-3 py-1 rounded text-gray-400 hover:text-white">
                                        {viewMode === 'heatmap' ? 'Show Trajectory' : 'Show Heatmap'}
                                    </button>
                                </div>
                            </div>
                            {viewMode === 'heatmap' ? (
                                heatmapLoading ? (
                                    <div className="text-center py-20 text-gray-500">Chargement…</div>
                                ) : mapBase === 'map' ? (
                                    <HeatmapMapView cameraId={selectedCam} />
                                ) : (
                                    heatmapImg ? <img src={`data:image/png;base64,${heatmapImg}`} className="w-full h-80 object-contain bg-black/30 rounded-lg" /> :
                                        <div className="text-center py-20 text-gray-500"><Maximize2 size={32} className="mx-auto mb-2 opacity-40" /><p>Heatmap non disponible</p></div>
                                )
                            ) : (
                                <TrajectoryView cameraId={selectedCam} />
                            )}
                        </div>
                        <div className="glass rounded-xl p-4">
                            <h3 className="text-sm font-bold text-white mb-4">Zones actives</h3>
                            {zonesLoading ? <div className="text-center py-10 text-gray-500">Chargement…</div> : <ZonesList data={zoneData} />}
                        </div>
                    </div>
                </div>
            )}

            {activeTab === 'visitors' && <VisitorCounting />}
            {activeTab === 'heatmaps' && <HeatmapPage />}
            {activeTab === 'queues' && <QueueDetection />}
            {activeTab === 'journey' && <CustomerJourney />}
            {activeTab === 'demographics' && <Demographics />}
            {activeTab === 'uniform' && <UniformCompliance />}
            {activeTab === 'security' && <SuspiciousBehavior />}
            {activeTab === 'attendance' && <EmployeeAttendance />}
            {activeTab === 'odoo' && <OdooIntegration />}
        </div>
    );
}

// Fallback component for HeatmapMapView (if not already defined)
function HeatmapMapView({ cameraId }: { cameraId: number }) {
    const [img, setImg] = useState<string | null>(null);
    useEffect(() => {
        fetch(`/api/analytics/heatmap_map/${cameraId}`)
            .then(r => r.ok ? r.json() : null)
            .then(data => setImg(data?.image || null))
            .catch(() => setImg(null));
    }, [cameraId]);
    if (!img) return <div className="text-center py-20 text-gray-500">Map not available</div>;
    return <img src={`data:image/jpeg;base64,${img}`} className="w-full h-80 object-contain bg-black/30 rounded-lg" />;
}