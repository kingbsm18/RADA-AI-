// frontend/src/pages/ZoneEditor.tsx
import { useState, useRef, useEffect } from 'react';
import { useStore } from '../store';
import { MapPin, Plus, Trash2, Save, Camera, AlertTriangle, X } from 'lucide-react';

interface Point { x: number; y: number }
interface ZoneDef {
    id: string;
    name: string;
    type: string;
    poly: number[][];
}

export default function ZoneEditor() {
    const cameraIds = useStore(s => s.cameraIds);
    const [selectedCam, setSelectedCam] = useState(cameraIds[0] ?? 0);
    const [zones, setZones] = useState<ZoneDef[]>([]);
    const [currentPoints, setCurrentPoints] = useState<Point[]>([]);
    const [zoneName, setZoneName] = useState('');
    const [zoneType, setZoneType] = useState('polygon');
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const imageRef = useRef<HTMLImageElement>(null);
    const [saving, setSaving] = useState(false);
    const [toast, setToast] = useState('');
    const [errorDetail, setErrorDetail] = useState('');

    // Load zones for the selected camera
    const loadZones = async () => {
        try {
            const res = await fetch(`/api/zones/${selectedCam}`);
            const data = await res.json();
            setZones(Array.isArray(data) ? data : []);
        } catch (err) {
            console.error("Failed to load zones", err);
        }
    };

    useEffect(() => {
        if (selectedCam) {
            loadZones();
            setCurrentPoints([]);
        }
    }, [selectedCam]);

    // Redraw loop for the canvas overlay
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Draw existing zones
        zones.forEach(zone => {
            if (!zone.poly || zone.poly.length < 2) return;
            ctx.beginPath();
            ctx.moveTo(zone.poly[0][0] * canvas.width, zone.poly[0][1] * canvas.height);
            for (let i = 1; i < zone.poly.length; i++) {
                ctx.lineTo(zone.poly[i][0] * canvas.width, zone.poly[i][1] * canvas.height);
            }
            if (zone.type === 'polygon' || zone.type === 'intrusion' || zone.type === 'loitering_zones') {
                ctx.closePath();
                ctx.fillStyle = 'rgba(255, 0, 0, 0.2)';
                ctx.fill();
            }
            ctx.strokeStyle = '#ef4444';
            ctx.lineWidth = 2;
            ctx.stroke();

            // Draw zone name text
            ctx.fillStyle = '#ffffff';
            ctx.font = '12px sans-serif';
            ctx.fillText(zone.name, zone.poly[0][0] * canvas.width, zone.poly[0][1] * canvas.height - 5);
        });

        // Draw current active drawing line/polygon path
        if (currentPoints.length > 0) {
            ctx.beginPath();
            ctx.moveTo(currentPoints[0].x * canvas.width, currentPoints[0].y * canvas.height);
            for (let i = 1; i < currentPoints.length; i++) {
                ctx.lineTo(currentPoints[i].x * canvas.width, currentPoints[i].y * canvas.height);
            }
            ctx.strokeStyle = '#3b82f6';
            ctx.lineWidth = 2;
            ctx.stroke();

            // Draw handles at points
            currentPoints.forEach(p => {
                ctx.beginPath();
                ctx.arc(p.x * canvas.width, p.y * canvas.height, 4, 0, 2 * Math.PI);
                ctx.fillStyle = '#3b82f6';
                ctx.fill();
            });
        }
    }, [zones, currentPoints]);

    const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const rect = canvas.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width;
        const y = (e.clientY - rect.top) / rect.height;

        if (zoneType === 'line_crossing' || zoneType === 'counting_line') {
            if (currentPoints.length >= 2) {
                setCurrentPoints([{ x, y }]);
            } else {
                setCurrentPoints([...currentPoints, { x, y }]);
            }
        } else {
            setCurrentPoints([...currentPoints, { x, y }]);
        }
    };

    const finishZone = () => {
        if (!zoneName.trim()) {
            setToast('Please provide a name for this analytical zone.');
            return;
        }
        if ((zoneType === 'polygon' || zoneType === 'intrusion' || zoneType === 'loitering_zones') && currentPoints.length < 3) {
            setToast('Polygons require at least 3 distinct boundary points.');
            return;
        }
        if ((zoneType === 'line_crossing' || zoneType === 'counting_line') && currentPoints.length !== 2) {
            setToast('Vector lines require exactly 2 anchor points.');
            return;
        }

        const newZone: ZoneDef = {
            id: Math.random().toString(36).substr(2, 9),
            name: zoneName,
            type: zoneType,
            poly: currentPoints.map(p => [p.x, p.y])
        };

        setZones([...zones, newZone]);
        setCurrentPoints([]);
        setZoneName('');
    };

    const removeZone = (id: string) => {
        setZones(zones.filter(z => z.id !== id));
    };

    const saveZones = async () => {
        setSaving(true);
        setErrorDetail('');
        try {
            const res = await fetch(`/api/zones/${selectedCam}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(zones)
            });
            if (!res.ok) throw new Error(await res.text());
            setToast('Spatial boundaries saved successfully.');
        } catch (err: any) {
            setErrorDetail(err.message || 'Transmission failed.');
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold text-white flex items-center gap-2"><MapPin /> Spatial Zone Editor</h2>
                {toast && (
                    <div className="bg-blue-500/10 border border-blue-500/20 text-blue-400 text-sm px-4 py-2 rounded flex items-center gap-2">
                        <span>{toast}</span>
                        <button onClick={() => setToast('')} className="hover:text-white"><X size={14} /></button>
                    </div>
                )}
            </div>

            {errorDetail && (
                <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm p-3 rounded flex items-start gap-2">
                    <AlertTriangle className="mt-0.5 shrink-0" size={16} />
                    <div><p className="font-semibold">Save Conflict Occurred</p><p className="text-xs opacity-80">{errorDetail}</p></div>
                </div>
            )}

            <div className="grid grid-cols-3 gap-6">
                <div className="col-span-2 space-y-4">
                    <div className="flex items-center gap-3 bg-[rgba(255,255,255,0.03)] backdrop-blur-[10px] border border-[rgba(255,255,255,0.06)] p-3 rounded-lg">
                        <Camera size={18} className="text-gray-400" />
                        <select
                            value={selectedCam}
                            onChange={e => setSelectedCam(Number(e.target.value))}
                            className="bg-transparent text-white focus:outline-none text-sm w-full"
                        >
                            {cameraIds.map(id => <option key={id} value={id} className="bg-gray-900">Camera Configuration Asset Slot {id}</option>)}
                        </select>
                    </div>

                    <div className="relative rounded-xl overflow-hidden bg-black/60 border border-[rgba(255,255,255,0.06)] aspect-video flex items-center justify-center group">
                        {selectedCam ? (
                            <>
                                <img
                                    ref={imageRef}
                                    src={`/video_feed/${selectedCam}`}
                                    alt="Live Editor Reference Feed"
                                    className="w-full h-full object-contain absolute inset-0 pointer-events-none"
                                    onError={(e) => {
                                        (e.target as HTMLImageElement).style.display = 'none';
                                    }}
                                />
                                <canvas
                                    ref={canvasRef}
                                    width={1280}
                                    height={720}
                                    onClick={handleCanvasClick}
                                    className="w-full h-full object-contain relative z-10 cursor-crosshair"
                                />
                            </>
                        ) : (
                            <div className="text-center p-6 text-gray-500 space-y-2">
                                <AlertTriangle size={32} className="mx-auto opacity-40 text-yellow-500" />
                                <p className="text-sm font-medium text-gray-400">No Target Reference Video Feed Selected</p>
                                <p className="text-xs max-w-xs text-gray-500">Verify active connection links in the Devices manager dashboard tab.</p>
                            </div>
                        )}
                    </div>
                </div>

                <div className="space-y-4">
                    <div className="bg-[rgba(255,255,255,0.03)] backdrop-blur-[10px] border border-[rgba(255,255,255,0.06)] p-4 rounded-xl space-y-4">
                        <h3 className="text-white font-semibold text-sm flex items-center gap-2"><Plus size={16} /> Draw Analytics Mesh</h3>

                        <div className="space-y-1">
                            <label className="text-xs text-gray-400">Boundary Identifier Tag</label>
                            <input
                                type="text"
                                placeholder="e.g., Main Entrance Gate Line"
                                value={zoneName}
                                onChange={e => setZoneName(e.target.value)}
                                className="w-full bg-[rgba(255,255,255,0.06)] backdrop-blur-[10px] border border-[rgba(255,255,255,0.06)] rounded p-2 text-white text-sm focus:outline-none focus:border-blue-500"
                            />
                        </div>

                        <div className="space-y-1">
                            <label className="text-xs text-gray-400">Heuristic Engine Ruleset</label>
                            <select
                                value={zoneType}
                                onChange={e => { setZoneType(e.target.value); setCurrentPoints([]); }}
                                className="w-full bg-[rgba(255,255,255,0.06)] backdrop-blur-[10px] border border-[rgba(255,255,255,0.06)] rounded p-2 text-white text-sm focus:outline-none focus:border-blue-500"
                            >
                                <option value="polygon" className="bg-gray-900">Standard Perimeter Area (Polygon)</option>
                                <option value="intrusion" className="bg-gray-900">Intrusion Vector Zone</option>
                                <option value="line_crossing" className="bg-gray-900">Line Crossing Counter</option>
                                <option value="loitering_zones" className="bg-gray-900">Dwell & Loitering Hotspot</option>
                                <option value="counting_line" className="bg-gray-900">Inbound / Outbound Counting Vector</option>
                            </select>
                        </div>

                        <button
                            onClick={finishZone}
                            disabled={currentPoints.length === 0}
                            className="w-full bg-blue-500/20 hover:bg-blue-500 text-blue-400 hover:text-white py-2 rounded text-sm font-semibold transition-colors disabled:opacity-40 disabled:pointer-events-none"
                        >
                            Finish Zone ({currentPoints.length} pts)
                        </button>
                        <p className="text-xs text-gray-500 mt-2">{zoneType === 'polygon' || zoneType === 'intrusion' || zoneType === 'loitering_zones' ? 'Click ≥3 points.' : 'Click exactly 2 points.'}</p>
                    </div>

                    <div className="bg-[rgba(255,255,255,0.03)] backdrop-blur-[10px] border border-[rgba(255,255,255,0.06)] p-4 rounded">
                        <h3 className="text-white font-semibold mb-2 flex items-center gap-2"><MapPin size={16} /> Zones ({zones.length})</h3>
                        {zones.length === 0 ? <p className="text-gray-500 text-sm">No zones</p> : zones.map(zone => (
                            <div key={zone.id} className="flex justify-between items-center py-1 border-b border-white/5 last:border-none">
                                <span className="text-white">{zone.name} <span className="text-xs text-gray-400">({zone.type})</span></span>
                                <button onClick={() => removeZone(zone.id)} className="text-red-400 hover:text-red-300"><Trash2 size={14} /></button>
                            </div>
                        ))}
                    </div>

                    <button onClick={saveZones} disabled={saving || zones.length === 0} className="w-full bg-blue-500 text-white py-2 rounded flex items-center justify-center gap-2">
                        <Save size={16} /> {saving ? 'Saving...' : 'Save All Zones'}
                    </button>
                </div>
            </div>
        </div>
    );
}