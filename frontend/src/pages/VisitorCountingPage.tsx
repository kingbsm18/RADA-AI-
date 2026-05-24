// frontend/src/pages/VisitorCountingPage.tsx
import { useState, useEffect } from 'react';
import { useStore } from '../store';
import { Users, TrendingUp, Clock, BarChart3, Activity } from 'lucide-react';
import { ResponsiveContainer, XAxis, YAxis, CartesianGrid, Tooltip, Area, AreaChart, ComposedChart, Bar } from 'recharts';
import { motion } from "motion/react";   // ✅ FIXED
import AnimatedCounter from '../components/AnimatedCounter';

const hourlyData = Array.from({ length: 24 }, (_, i) => ({ hour: `${i}:00`, visitors: Math.floor(Math.random() * 150 + 30) }));
const weeklyData = [
    { day: 'Mon', visitors: 320 },
    { day: 'Tue', visitors: 280 },
    { day: 'Wed', visitors: 410 },
    { day: 'Thu', visitors: 360 },
    { day: 'Fri', visitors: 480 },
    { day: 'Sat', visitors: 590 },
    { day: 'Sun', visitors: 220 },
];

export default function VisitorCounting() {
    const stats = useStore(s => s.stats);
    const [peakHour, setPeakHour] = useState('14:00');
    const [conversionEstimate, setConversionEstimate] = useState(12.4);

    useEffect(() => {
        const interval = setInterval(() => {
            setPeakHour(`${Math.floor(Math.random() * 12 + 9)}:00`);
            setConversionEstimate(+(Math.random() * 15 + 5).toFixed(1));
        }, 5000);
        return () => clearInterval(interval);
    }, []);

    return (
        <div className="space-y-8">
            <div className="flex items-center justify-between">
                <h2 className="text-3xl font-bold text-white tracking-tight">Visitor Counting</h2>
                <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-green-500/10 border border-green-500/20">
                    <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                    <span className="text-xs font-bold text-green-400 uppercase tracking-wider">Live</span>
                </div>
            </div>

            {/* KPI Cards with animated values */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <motion.div whileHover={{ scale: 1.02 }} className="glass rounded-2xl p-5 flex items-center gap-4 relative overflow-hidden group">
                    <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                    <div className="p-3 rounded-xl bg-blue-500/20 text-blue-400 relative z-10"><Users size={24} /></div>
                    <div className="relative z-10">
                        <p className="text-xs text-gray-400 uppercase tracking-wide">Visitors Today</p>
                        <p className="text-2xl font-black text-white">
                            <AnimatedCounter value={stats?.total_visitors ?? 0} />
                        </p>
                    </div>
                </motion.div>

                <motion.div whileHover={{ scale: 1.02 }} className="glass rounded-2xl p-5 flex items-center gap-4 relative overflow-hidden group">
                    <div className="absolute inset-0 bg-gradient-to-br from-orange-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                    <div className="p-3 rounded-xl bg-orange-500/20 text-orange-400 relative z-10"><TrendingUp size={24} /></div>
                    <div className="relative z-10">
                        <p className="text-xs text-gray-400 uppercase tracking-wide">Peak Hour</p>
                        <p className="text-2xl font-black text-white">{peakHour}</p>
                    </div>
                </motion.div>

                <motion.div whileHover={{ scale: 1.02 }} className="glass rounded-2xl p-5 flex items-center gap-4 relative overflow-hidden group">
                    <div className="absolute inset-0 bg-gradient-to-br from-purple-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                    <div className="p-3 rounded-xl bg-purple-500/20 text-purple-400 relative z-10"><Clock size={24} /></div>
                    <div className="relative z-10">
                        <p className="text-xs text-gray-400 uppercase tracking-wide">Avg. Dwell Time</p>
                        <p className="text-2xl font-black text-white">7m 24s</p>
                    </div>
                </motion.div>

                <motion.div whileHover={{ scale: 1.02 }} className="glass rounded-2xl p-5 flex items-center gap-4 relative overflow-hidden group">
                    <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                    <div className="p-3 rounded-xl bg-emerald-500/20 text-emerald-400 relative z-10"><BarChart3 size={24} /></div>
                    <div className="relative z-10">
                        <p className="text-xs text-gray-400 uppercase tracking-wide">Conversion Est.</p>
                        <p className="text-2xl font-black text-white">{conversionEstimate}%</p>
                    </div>
                </motion.div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="glass rounded-2xl p-6">
                    <h3 className="text-sm font-semibold text-white mb-6 flex items-center gap-2">
                        <Activity size={18} className="text-blue-400" /> Hourly Traffic
                    </h3>
                    <ResponsiveContainer width="100%" height={280}>
                        <AreaChart data={hourlyData}>
                            <defs>
                                <linearGradient id="colorVisitors" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.4} />
                                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="#ffffff08" />
                            <XAxis dataKey="hour" stroke="#666" fontSize={10} />
                            <YAxis stroke="#666" fontSize={10} />
                            <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '12px', color: '#fff' }} />
                            <Area type="monotone" dataKey="visitors" stroke="#3b82f6" strokeWidth={3} fillOpacity={1} fill="url(#colorVisitors)" />
                        </AreaChart>
                    </ResponsiveContainer>
                </motion.div>

                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="glass rounded-2xl p-6">
                    <h3 className="text-sm font-semibold text-white mb-6 flex items-center gap-2">
                        <BarChart3 size={18} className="text-purple-400" /> Weekly Overview
                    </h3>
                    <ResponsiveContainer width="100%" height={280}>
                        <ComposedChart data={weeklyData}>
                            <defs>
                                <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.8} />
                                    <stop offset="100%" stopColor="#8b5cf6" stopOpacity={0.2} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="#ffffff08" />
                            <XAxis dataKey="day" stroke="#666" fontSize={10} />
                            <YAxis stroke="#666" fontSize={10} />
                            <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '12px', color: '#fff' }} />
                            <Bar dataKey="visitors" fill="url(#barGradient)" radius={[8, 8, 0, 0]} barSize={30} />
                        </ComposedChart>
                    </ResponsiveContainer>
                </motion.div>
            </div>
        </div>
    );
}