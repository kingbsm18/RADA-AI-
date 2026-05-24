// frontend/src/pages/SuspiciousBehaviorPage.tsx
import { AlertTriangle, Shield, MapPin, Clock, BarChart3, Activity } from 'lucide-react';
import { useState } from 'react';
import { motion } from 'framer-motion';

const incidents = [
    { id: 1, type: 'Loitering', location: 'Entrance', risk: 'high', time: '14:23', status: 'unresolved' },
    { id: 2, type: 'Intrusion', location: 'Warehouse', risk: 'critical', time: '14:55', status: 'resolved' },
    { id: 3, type: 'Crowd', location: 'Checkout 3', risk: 'medium', time: '15:10', status: 'unresolved' },
    { id: 4, type: 'Suspicious', location: 'Parking', risk: 'low', time: '15:45', status: 'unresolved' },
];

export default function SuspiciousBehavior() {
    const [filter, setFilter] = useState('all');
    return (
        <div className="space-y-8">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-3xl font-bold text-white tracking-tight">Security Dashboard</h2>
                    <p className="text-sm text-gray-500 mt-1">AI‑powered suspicious activity monitoring</p>
                </div>
                <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-red-500/10 border border-red-500/20">
                    <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                    <span className="text-xs font-bold text-red-400 uppercase">Active</span>
                </div>
            </div>

            <div className="flex gap-2 flex-wrap">
                {['all', 'critical', 'high', 'medium', 'low'].map(f => (
                    <motion.button
                        key={f}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => setFilter(f)}
                        className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all ${filter === f
                                ? 'bg-red-500 text-white shadow-lg shadow-red-500/25'
                                : 'bg-white/5 text-gray-400 hover:bg-white/10'
                            }`}
                    >
                        {f.toUpperCase()}
                    </motion.button>
                ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <motion.div whileHover={{ scale: 1.02 }} className="glass rounded-2xl p-5 flex items-center gap-4">
                    <div className="p-3 rounded-xl bg-red-500/20 text-red-400"><AlertTriangle size={24} /></div>
                    <div>
                        <p className="text-xs text-gray-400">Active Incidents</p>
                        <p className="text-2xl font-black text-white">3</p>
                    </div>
                </motion.div>
                <motion.div whileHover={{ scale: 1.02 }} className="glass rounded-2xl p-5 flex items-center gap-4">
                    <div className="p-3 rounded-xl bg-yellow-500/20 text-yellow-400"><Clock size={24} /></div>
                    <div>
                        <p className="text-xs text-gray-400">Avg. Response Time</p>
                        <p className="text-2xl font-black text-white">4m 12s</p>
                    </div>
                </motion.div>
                <motion.div whileHover={{ scale: 1.02 }} className="glass rounded-2xl p-5 flex items-center gap-4">
                    <div className="p-3 rounded-xl bg-blue-500/20 text-blue-400"><BarChart3 size={24} /></div>
                    <div>
                        <p className="text-xs text-gray-400">Risk Score</p>
                        <p className="text-2xl font-black text-white">72/100</p>
                    </div>
                </motion.div>
            </div>

            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-2xl p-5">
                <h3 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
                    <Activity size={18} className="text-red-400" /> Incident Log
                </h3>
                <table className="w-full text-sm text-gray-300">
                    <thead className="text-xs text-gray-400 uppercase border-b border-white/10">
                        <tr>
                            <th className="p-3 text-left">Type</th>
                            <th className="p-3 text-left">Location</th>
                            <th className="p-3 text-left">Risk</th>
                            <th className="p-3 text-left">Time</th>
                            <th className="p-3 text-left">Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        {incidents.map(inc => (
                            <tr key={inc.id} className="border-t border-white/5 hover:bg-white/5 transition-colors">
                                <td className="p-3">{inc.type}</td>
                                <td className="p-3"><MapPin size={12} className="inline mr-1 text-gray-500" />{inc.location}</td>
                                <td className="p-3">
                                    <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${inc.risk === 'critical' ? 'bg-red-500/20 text-red-400' :
                                            inc.risk === 'high' ? 'bg-orange-500/20 text-orange-400' :
                                                inc.risk === 'medium' ? 'bg-yellow-500/20 text-yellow-400' :
                                                    'bg-green-500/20 text-green-400'
                                        }`}>{inc.risk.toUpperCase()}</span>
                                </td>
                                <td className="p-3 text-gray-400">{inc.time}</td>
                                <td className="p-3">
                                    {inc.status === 'unresolved' ? (
                                        <span className="text-red-400 flex items-center gap-1"><AlertTriangle size={12} /> Active</span>
                                    ) : (
                                        <span className="text-green-400">✓ Resolved</span>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </motion.div>
        </div>
    );
}