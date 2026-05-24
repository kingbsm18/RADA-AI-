// frontend/src/pages/Alerts.tsx
import { useStore } from '../store';
import { ShieldAlert, Clock, CheckCircle, XCircle } from 'lucide-react';
import { useState } from 'react';

export default function Alerts() {
    const alerts = useStore(s => s.alerts);
    const [resolved, setResolved] = useState<Set<number>>(new Set());

    const toggleResolved = (index: number) => {
        setResolved(prev => {
            const next = new Set(prev);
            next.has(index) ? next.delete(index) : next.add(index);
            return next;
        });
    };

    return (
        <div className="space-y-6">
            <h2 className="text-2xl font-bold text-white">Alerts</h2>
            <div className="flex gap-4 mb-4">
                <button className="text-xs bg-[rgba(255,255,255,0.03)] backdrop-blur-[10px] border border-[rgba(255,255,255,0.06)] px-3 py-1 rounded text-gray-400 hover:text-white">All</button>
                <button className="text-xs bg-red-500/10 px-3 py-1 rounded text-red-400">Critical</button>
                <button className="text-xs bg-orange-500/10 px-3 py-1 rounded text-orange-400">Warning</button>
                <button className="text-xs bg-blue-500/10 px-3 py-1 rounded text-blue-400">Info</button>
            </div>

            <div className="space-y-2">
                {alerts.map((msg, i) => {
                    const isResolved = resolved.has(i);
                    return (
                        <div key={i} className={`flex items-start gap-3 p-3 rounded border ${isResolved ? 'bg-green-500/5 border-green-500/20' : 'bg-[rgba(255,255,255,0.03)] backdrop-blur-[10px] border border-[rgba(255,255,255,0.06)]'}`}>
                            <ShieldAlert className={`mt-1 ${isResolved ? 'text-green-400' : 'text-red-400'}`} size={18} />
                            <div className="flex-1">
                                <p className={`text-sm ${isResolved ? 'text-green-400 line-through' : 'text-white'}`}>{msg}</p>
                                <p className="text-gray-500 text-xs mt-0.5"><Clock size={12} className="inline mr-1" />just now</p>
                            </div>
                            <button onClick={() => toggleResolved(i)} className={`p-1 rounded ${isResolved ? 'text-green-400 hover:text-green-300' : 'text-gray-500 hover:text-gray-300'}`}>
                                {isResolved ? <XCircle size={16} /> : <CheckCircle size={16} />}
                            </button>
                        </div>
                    );
                })}
                {alerts.length === 0 && (
                    <div className="text-center py-12 text-gray-500">
                        <ShieldAlert size={32} className="mx-auto mb-2 opacity-40" />
                        <p>No active alerts</p>
                    </div>
                )}
            </div>
        </div>
    );
}