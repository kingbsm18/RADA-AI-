// frontend/src/pages/System.tsx
import { useEffect, useState } from 'react';
import { useStore } from '../store';
import { Cpu, HardDrive, MemoryStickIcon as Memory, Monitor, CheckCircle2 } from 'lucide-react';

export default function System() {
    const stats = useStore(s => s.stats);
    const [uptime, setUptime] = useState('0h 0m');

    useEffect(() => {
        // In real app, fetch from /api/system
        setUptime('4h 23m');
    }, []);

    return (
        <div className="space-y-6">
            <h2 className="text-2xl font-bold text-white">System Health</h2>
            <div className="grid grid-cols-4 gap-4">
                <SystemCard icon={<Cpu />} label="CPU Usage" value={`${stats?.cpu_percent ?? 0}%`} />
                <SystemCard icon={<Memory />} label="RAM Usage" value="65%" />
                <SystemCard icon={<HardDrive />} label="Disk" value="45%" />
                <SystemCard icon={<Monitor />} label="GPU Memory" value="2.1 GB" />
            </div>
            <div className="grid grid-cols-2 gap-6">
                <div className="bg-[rgba(255,255,255,0.03)] backdrop-blur-[10px] border border-[rgba(255,255,255,0.06)] p-4 rounded-xl">
                    <h3 className="text-sm font-bold text-white mb-2">Server Uptime</h3>
                    <p className="text-3xl font-bold text-green-400">{uptime}</p>
                </div>
                <div className="bg-[rgba(255,255,255,0.03)] backdrop-blur-[10px] border border-[rgba(255,255,255,0.06)] p-4 rounded-xl">
                    <h3 className="text-sm font-bold text-white mb-2">AI Inference Speed</h3>
                    <p className="text-xl font-mono text-white">~48 ms / frame</p>
                </div>
            </div>
            <div className="bg-[rgba(255,255,255,0.03)] backdrop-blur-[10px] border border-[rgba(255,255,255,0.06)] p-4 rounded-xl">
                <h3 className="text-sm font-bold text-white mb-4">Camera Status</h3>
                <div className="space-y-2">
                    {Object.entries(stats?.cameras || {}).map(([id, cam]: [string, any]) => (
                        <div key={id} className="flex items-center justify-between p-2 bg-[rgba(255,255,255,0.03)] backdrop-blur-[10px] border border-[rgba(255,255,255,0.06)] rounded">
                            <span className="text-white">Camera {parseInt(id) + 1}</span>
                            <span className="flex items-center gap-2 text-green-400 text-sm">
                                <CheckCircle2 size={14} /> Online · {cam.fps} FPS
                            </span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}

function SystemCard({ icon, label, value }: any) {
    return (
        <div className="bg-[rgba(255,255,255,0.03)] backdrop-blur-[10px] border border-[rgba(255,255,255,0.06)] p-4 rounded-xl flex items-center gap-4">
            <div className="p-3 bg-white/10 rounded text-gray-400">{icon}</div>
            <div>
                <p className="text-xs text-gray-400">{label}</p>
                <p className="text-lg font-bold text-white">{value}</p>
            </div>
        </div>
    );
}