// frontend/src/pages/Events.tsx
import { useState, useEffect, useMemo } from 'react';
import { useStore } from '../store';
import {
    Search, Camera, Clock, Filter, Download, ChevronLeft, ChevronRight,
    User, Car, Bike, ScanFace, MapPin, X, Check
} from 'lucide-react';

interface EventItem {
    id: string;
    eventType: 'face' | 'pedestrian' | 'vehicle' | 'non_motor';
    channel: string;
    device: string;
    area: string;
    time: string;
    confidence: number;
    gender?: 'male' | 'female';
    mask?: boolean;
    faceList?: 'stranger' | 'whitelist' | 'redlist' | 'blacklist';
}

const EVENT_TYPES = [
    { value: '', label: 'All Events', icon: Filter },
    { value: 'face', label: 'Face Capture', icon: ScanFace },
    { value: 'pedestrian', label: 'Pedestrian Capture', icon: User },
    { value: 'vehicle', label: 'Vehicle Capture', icon: Car },
    { value: 'non_motor', label: 'Non‑Motor Vehicle', icon: Bike },
];

const PER_PAGE = 50;

export default function Events() {
    const alerts = useStore(s => s.alerts);
    const stats = useStore(s => s.stats);
    const [eventType, setEventType] = useState('');
    const [page, setPage] = useState(1);
    const [selected, setSelected] = useState<Set<string>>(new Set());

    // Convert alerts into event items (in production, fetch from /api/events)
    const allEvents: EventItem[] = useMemo(() => {
        if (alerts.length === 0) return [];
        return alerts.map((msg, i) => {
            const isVehicle = msg.toLowerCase().includes('vehicle');
            const isFace = msg.toLowerCase().includes('face');
            return {
                id: `evt-${i}`,
                eventType: isFace ? 'face' : isVehicle ? 'vehicle' : 'pedestrian',
                channel: msg.includes('Cam') ? msg.split(' ')[1] || 'Camera' : '1楼大厅前台',
                device: 'aaa',
                area: '1F',
                time: new Date(Date.now() - i * 60000).toLocaleString('zh-CN'),
                confidence: 0.85 + Math.random() * 0.15,
                gender: Math.random() > 0.5 ? 'male' : 'female',
                mask: Math.random() > 0.5,
                faceList: i % 4 === 0 ? 'whitelist' : 'stranger',
            };
        });
    }, [alerts]);

    // Filter by type
    const filtered = eventType ? allEvents.filter(e => e.eventType === eventType) : allEvents;
    const totalCount = filtered.length;
    const totalPages = Math.ceil(totalCount / PER_PAGE);
    const paged = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);

    const toggleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.checked) {
            setSelected(new Set(paged.map(item => item.id)));
        } else {
            setSelected(new Set());
        }
    };

    const toggleSelectItem = (id: string) => {
        setSelected(prev => {
            const next = new Set(prev);
            next.has(id) ? next.delete(id) : next.add(id);
            return next;
        });
    };

    return (
        <div className="space-y-4">
            {/* Header with quick stats */}
            <div className="flex justify-between items-center flex-wrap gap-2">
                <div>
                    <h2 className="text-2xl font-bold text-white">Event Log Query</h2>
                    <p className="text-xs text-gray-500">Query audit records of facial structures, vehicle triggers and pedestrian logs</p>
                </div>
                <button className="bg-[rgba(255,255,255,0.03)] backdrop-blur-[10px] border border-[rgba(255,255,255,0.06)] hover:bg-white/15 text-white px-4 py-2 rounded text-xs flex items-center gap-2">
                    <Download size={14} /> Batch Export CSV
                </button>
            </div>

            {/* Event Category Tab Filter */}
            <div className="flex gap-1.5 bg-[rgba(255,255,255,0.03)] backdrop-blur-[10px] border border-[rgba(255,255,255,0.06)] p-1 rounded-lg overflow-x-auto">
                {EVENT_TYPES.map(type => {
                    const Icon = type.icon;
                    const isActive = eventType === type.value;
                    return (
                        <button
                            key={type.value}
                            onClick={() => { setEventType(type.value); setPage(1); setSelected(new Set()); }}
                            className={`flex items-center gap-2 px-4 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${isActive ? 'bg-blue-500 text-white' : 'text-gray-400 hover:text-white hover:bg-white/5'}`}
                        >
                            <Icon size={14} /> {type.label}
                        </button>
                    );
                })}
            </div>

            {/* List Table Content */}
            <div className="bg-[rgba(255,255,255,0.03)] backdrop-blur-[10px] border border-[rgba(255,255,255,0.06)] rounded-xl overflow-hidden text-xs">
                <table className="w-full text-left text-gray-300">
                    <thead className="bg-white/5 text-gray-400 font-semibold uppercase border-b border-[rgba(255,255,255,0.06)]">
                        <tr>
                            <th className="p-3 w-10">
                                <input type="checkbox" checked={paged.length > 0 && paged.every(item => selected.has(item.id))} onChange={toggleSelectAll} />
                            </th>
                            <th className="p-3">Snapshot Target</th>
                            <th className="p-3">Event Type</th>
                            <th className="p-3">Capture Location</th>
                            <th className="p-3">Confidence Score</th>
                            <th className="p-3">Metadata Structure Attributes</th>
                            <th className="p-3">Time Stamped</th>
                        </tr>
                    </thead>
                    <tbody>
                        {paged.map(item => (
                            <tr key={item.id} className="border-b border-[rgba(255,255,255,0.06)] hover:bg-white/5 last:border-none">
                                <td className="p-3">
                                    <input type="checkbox" checked={selected.has(item.id)} onChange={() => toggleSelectItem(item.id)} />
                                </td>
                                <td className="p-3">
                                    <div className="w-10 h-10 bg-neutral-800 rounded border border-[rgba(255,255,255,0.06)] flex items-center justify-center text-gray-600 font-mono text-[9px]">
                                        IMG
                                    </div>
                                </td>
                                <td className="p-3 capitalize">
                                    <span className={`px-2 py-0.5 rounded text-[10px] font-medium border ${item.eventType === 'face' ? 'bg-teal-500/10 text-teal-400 border-teal-500/10' : item.eventType === 'pedestrian' ? 'bg-blue-500/10 text-blue-400 border-blue-500/10' : 'bg-purple-500/10 text-purple-400 border-purple-500/10'}`}>
                                        {item.eventType}
                                    </span>
                                </td>
                                <td className="p-3 text-gray-400"><MapPin size={12} className="inline mr-1 text-gray-600" />{item.channel}</td>
                                <td className="p-3 font-mono">{(item.confidence * 100).toFixed(1)}%</td>
                                <td className="p-3 space-y-1">
                                    {item.eventType === 'face' && (
                                        <div className="flex flex-wrap gap-1 text-[10px]">
                                            <span className="bg-[rgba(255,255,255,0.03)] backdrop-blur-[10px] border border-[rgba(255,255,255,0.06)] px-1.5 py-0.5 rounded text-gray-400">{item.gender}</span>
                                            <span className="bg-[rgba(255,255,255,0.03)] backdrop-blur-[10px] border border-[rgba(255,255,255,0.06)] px-1.5 py-0.5 rounded text-gray-400">{item.mask ? 'Mask' : 'No Mask'}</span>
                                            <span className={`px-1.5 py-0.5 rounded border ${item.faceList === 'whitelist' ? 'bg-green-500/10 text-green-400 border-green-500/10' : 'bg-orange-500/10 text-orange-400 border-orange-500/10'}`}>{item.faceList}</span>
                                        </div>
                                    )}
                                    {item.eventType === 'pedestrian' && (
                                        <div className="flex flex-wrap gap-1 text-[10px]">
                                            <span className="bg-[rgba(255,255,255,0.03)] backdrop-blur-[10px] border border-[rgba(255,255,255,0.06)] px-1.5 py-0.5 rounded text-gray-400">Upper: Black</span>
                                            <span className="bg-[rgba(255,255,255,0.03)] backdrop-blur-[10px] border border-[rgba(255,255,255,0.06)] px-1.5 py-0.5 rounded text-gray-400">Lower: Blue Jeans</span>
                                        </div>
                                    )}
                                    {item.eventType === 'vehicle' && (
                                        <div className="flex flex-wrap gap-1 text-[10px]">
                                            <span className="bg-blue-500/10 text-blue-400 border border-blue-500/10 px-1.5 py-0.5 rounded font-mono">粤B88888</span>
                                            <span className="bg-[rgba(255,255,255,0.03)] backdrop-blur-[10px] border border-[rgba(255,255,255,0.06)] px-1.5 py-0.5 rounded text-gray-400">Sedan (White)</span>
                                        </div>
                                    )}
                                </td>
                                <td className="p-3 text-gray-500 font-mono">{item.time}</td>
                            </tr>
                        ))}
                        {paged.length === 0 && (
                            <tr><td colSpan={7} className="p-8 text-center text-gray-500">No structured log entries recorded for this query.</td></tr>
                        )}
                    </tbody>
                </table>

                {/* Pagination */}
                {totalPages > 1 && (
                    <div className="flex items-center justify-between p-3 border-t border-[rgba(255,255,255,0.06)] text-xs text-gray-400">
                        <div>
                            <select className="bg-[rgba(255,255,255,0.03)] backdrop-blur-[10px] border border-[rgba(255,255,255,0.06)] rounded px-2 py-1 text-white">
                                <option>50/page</option>
                                <option>100/page</option>
                            </select>
                        </div>
                        <div className="flex items-center gap-2">
                            <button disabled={page <= 1} onClick={() => setPage(p => Math.max(1, p - 1))} className="p-1 hover:text-white disabled:opacity-30"><ChevronLeft size={16} /></button>
                            {Array.from({ length: Math.min(6, totalPages) }, (_, i) => i + 1).map(n => (
                                <button key={n} onClick={() => setPage(n)} className={`px-2 py-1 rounded ${page === n ? 'bg-blue-500 text-white' : 'hover:text-white'}`}>{n}</button>
                            ))}
                            <button disabled={page >= totalPages} onClick={() => setPage(p => Math.min(totalPages, p + 1))} className="p-1 hover:text-white disabled:opacity-30"><ChevronRight size={16} /></button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}