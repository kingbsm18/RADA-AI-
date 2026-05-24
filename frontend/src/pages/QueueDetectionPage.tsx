// frontend/src/pages/QueueDetectionPage.tsx
import { useState, useEffect } from 'react';
import { Clock, AlertTriangle, Users, BarChart3, TrendingUp } from 'lucide-react';
import { motion } from 'framer-motion';
import AnimatedCounter from '../components/AnimatedCounter';

const generateQueueData = () => ({
    checkout1: Math.floor(Math.random() * 10),
    checkout2: Math.floor(Math.random() * 8),
    checkout3: Math.floor(Math.random() * 12),
    waitTime: Math.floor(Math.random() * 5 + 1),
});

export default function QueueDetection() {
    const [queues, setQueues] = useState(generateQueueData());
    const [alerts, setAlerts] = useState<string[]>([]);

    useEffect(() => {
        const interval = setInterval(() => {
            const newData = generateQueueData();
            setQueues(newData);
            if (newData.checkout1 > 6 || newData.checkout2 > 6 || newData.checkout3 > 6) {
                setAlerts(prev => [...prev, `High queue at ${new Date().toLocaleTimeString()}`]);
            }
        }, 3000);
        return () => clearInterval(interval);
    }, []);

    return (
        <div className="space-y-8">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-3xl font-bold text-white tracking-tight">Queue Detection</h2>
                    <p className="text-sm text-gray-500 mt-1">Real‑time checkout monitoring</p>
                </div>
                <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-red-500/10 border border-red-500/20">
                    <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                    <span className="text-xs font-bold text-red-400 uppercase">Monitoring</span>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {['checkout1', 'checkout2', 'checkout3'].map((checkout, idx) => {
                    const count = queues[checkout as keyof typeof queues];
                    const isHigh = count > 6;
                    return (
                        <motion.div
                            key={checkout}
                            whileHover={{ scale: 1.03 }}
                            className={`glass rounded-2xl p-6 flex flex-col items-center justify-center relative overflow-hidden ${isHigh ? 'ring-1 ring-red-500/50 shadow-lg shadow-red-500/10' : ''
                                }`}
                        >
                            <div className="absolute inset-0 bg-gradient-to-b from-red-500/5 to-transparent opacity-0 hover:opacity-100 transition-opacity" />
                            <div className={`p-4 rounded-full mb-4 ${isHigh ? 'bg-red-500/20 text-red-400' : 'bg-white/5 text-gray-400'}`}>
                                <Users size={32} />
                            </div>
                            <p className="text-sm text-gray-400 uppercase tracking-wider">{`Checkout ${idx + 1}`}</p>
                            <p className={`text-4xl font-black mt-2 ${isHigh ? 'text-red-400' : 'text-white'}`}>
                                <AnimatedCounter value={count} />
                            </p>
                            {isHigh && (
                                <motion.span
                                    initial={{ opacity: 0, y: 5 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    className="mt-2 px-3 py-1 bg-red-500/20 text-red-400 text-xs font-bold rounded-full"
                                >
                                    HIGH QUEUE
                                </motion.span>
                            )}
                        </motion.div>
                    );
                })}
            </div>

            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass rounded-2xl p-5 flex items-center gap-4">
                <div className="p-3 rounded-xl bg-yellow-500/20 text-yellow-400"><Clock size={24} /></div>
                <div>
                    <p className="text-sm text-gray-400">Estimated Wait Time</p>
                    <p className="text-2xl font-bold text-yellow-400">{queues.waitTime} minutes</p>
                </div>
                <div className="ml-auto text-right text-xs text-gray-500">
                    <p>Last updated: {new Date().toLocaleTimeString()}</p>
                </div>
            </motion.div>

            {alerts.length > 0 && (
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-2xl p-5">
                    <h3 className="text-sm font-semibold text-red-400 flex items-center gap-2 mb-4">
                        <AlertTriangle size={16} /> Recent Alerts
                    </h3>
                    <ul className="space-y-2">
                        {alerts.slice(-5).reverse().map((a, i) => (
                            <li key={i} className="text-xs text-gray-300 border-l-2 border-red-500 pl-3 py-1 flex items-center gap-2">
                                <span className="w-2 h-2 rounded-full bg-red-500" />
                                {a}
                            </li>
                        ))}
                    </ul>
                </motion.div>
            )}
        </div>
    );
}