// frontend/src/pages/Playback.tsx
import { useState, useEffect } from 'react';
import { useStore } from '../store';
import { fetchCameraConfigs } from '../api';

export default function Playback() {
    const [cameras, setCameras] = useState<any[]>([]);
    const [selectedCam, setSelectedCam] = useState<string>('');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [segments, setSegments] = useState<any[]>([]);
    const [playing, setPlaying] = useState(false);

    useEffect(() => { fetchCameraConfigs().then(setCameras); }, []);

    const search = async () => {
        // Mock – backend endpoint not yet implemented
        setSegments([]);
    };

    return (
        <div className="space-y-6">
            <h2 className="text-2xl font-bold text-white">Search & Playback</h2>
            <div className="flex gap-4 flex-wrap bg-[rgba(255,255,255,0.03)] backdrop-blur-[10px] border border-[rgba(255,255,255,0.06)] p-4 rounded-xl">
                <select
                    value={selectedCam}
                    onChange={e => setSelectedCam(e.target.value)}
                    className="bg-[rgba(255,255,255,0.06)] backdrop-blur-[10px] border border-[rgba(255,255,255,0.06)] rounded p-2 text-white"
                >
                    <option value="">Select Camera</option>
                    {cameras.map(cam => (
                        <option key={cam.id} value={cam.id.toString()}>{cam.name}</option>
                    ))}
                </select>
                <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="bg-[rgba(255,255,255,0.06)] backdrop-blur-[10px] border border-[rgba(255,255,255,0.06)] rounded p-2 text-white" />
                <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="bg-[rgba(255,255,255,0.06)] backdrop-blur-[10px] border border-[rgba(255,255,255,0.06)] rounded p-2 text-white" />
                <button onClick={search} className="bg-blue-500 text-white px-4 py-2 rounded">Search</button>
            </div>

            {/* Timeline placeholder */}
            <div className="bg-[rgba(255,255,255,0.03)] backdrop-blur-[10px] border border-[rgba(255,255,255,0.06)] rounded-xl p-4 h-64 flex items-center justify-center">
                {segments.length === 0 ? (
                    <div className="text-gray-500 text-center">
                        <p>No recordings found.</p>
                        <p className="text-xs mt-1">Select a camera and date range to search.</p>
                    </div>
                ) : (
                    <div>Timeline & Playback UI (to be connected)</div>
                )}
            </div>
        </div>
    );
}