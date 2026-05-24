// frontend/src/pages/Detections.tsx
import { useState } from 'react';
import { useStore } from '../store';
import { Search, Camera, Clock } from 'lucide-react';

export default function Detections() {
    const stats = useStore(s => s.stats);
    const alerts = useStore(s => s.alerts);
    const [filter, setFilter] = useState({ type: '', confidence: 0, camera: '' });

    const detections = alerts.map((msg, i) => ({
        id: i,
        type: msg.includes('vehicle') ? 'Vehicle' : 'Person',
        confidence: parseFloat((0.8 + Math.random() * 0.2).toFixed(2)),
        timestamp: new Date().toLocaleTimeString(),
        camera: msg.match(/Cam (\d+)/)?.[1] || '?',
        message: msg
    }));

    const filtered = detections.filter(d => {
        if (filter.type && d.type !== filter.type) return false;
        if (filter.confidence > 0 && d.confidence < filter.confidence) return false;
        if (filter.camera && d.camera !== filter.camera) return false;
        return true;
    });

    return (
        <div className="space-y-4">
            <h2 className="text-2xl font-bold text-white">Real-time Detections</h2>

            <div className="flex gap-3 bg-[rgba(255,255,255,0.03)] backdrop-blur-[10px] border border-[rgba(255,255,255,0.06)] p-3 rounded-xl flex-wrap items-center">
                <select value={filter.type} onChange={e => setFilter({ ...filter, type: e.target.value })} className="bg-[rgba(255,255,255,0.03)] backdrop-blur-[10px] border border-[rgba(255,255,255,0.06)] text-xs p-2 rounded text-white focus:outline-none">
                    <option value="">All Classification Types</option>
                    <option value="Person">Person Only</option>
                    <option value="Vehicle">Vehicle Only</option>
                </select>
                <select value={filter.camera} onChange={e => setFilter({ ...filter, camera: e.target.value })} className="bg-[rgba(255,255,255,0.03)] backdrop-blur-[10px] border border-[rgba(255,255,255,0.06)] text-xs p-2 rounded text-white focus:outline-none">
                    <option value="">All Camera Feeds</option>
                    <option value="0">Camera 1</option>
                    <option value="1">Camera 2</option>
                    <option value="2">Camera 3</option>
                </select>
                <div className="flex items-center gap-2 text-xs text-gray-400 ml-auto">
                    <span>Min Confidence: {filter.confidence}</span>
                    <input type="range" min="0" max="0.95" step="0.05" value={filter.confidence} onChange={e => setFilter({ ...filter, confidence: parseFloat(e.target.value) })} className="accent-blue-500 h-1 bg-white/10 rounded-lg appearance-none" />
                </div>
            </div>

            <div className="bg-[rgba(255,255,255,0.03)] backdrop-blur-[10px] border border-[rgba(255,255,255,0.06)] rounded-xl overflow-hidden">
                <table className="w-full text-left text-sm text-gray-300">
                    <thead className="bg-white/5 font-semibold text-gray-400 uppercase text-xs">
                        <tr>
                            <th className="p-3">Type</th>
                            <th className="p-3">Confidence</th>
                            <th className="p-3">Time</th>
                            <th className="p-3">Camera</th>
                            <th className="p-3">Message</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filtered.length > 0 ? filtered.map(d => (
                            <tr key={d.id} className="border-t border-[rgba(255,255,255,0.06)] hover:bg-white/5">
                                <td className="p-3 flex items-center gap-2">
                                    <span className={`w-2 h-2 rounded-full ${d.type === 'Person' ? 'bg-blue-500' : 'bg-purple-500'}`} />
                                    {d.type}
                                </td>
                                <td className="p-3">{d.confidence}</td>
                                <td className="p-3 text-gray-400"><Clock size={12} className="inline mr-1" />{d.timestamp}</td>
                                <td className="p-3"><Camera size={12} className="inline mr-1" />Cam {d.camera}</td>
                                <td className="p-3 text-gray-300">{d.message}</td>
                            </tr>
                        )) : (
                            <tr><td colSpan={5} className="p-6 text-center text-gray-500">No detections match filters.</td></tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}