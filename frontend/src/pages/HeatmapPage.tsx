// frontend/src/pages/HeatmapPage.tsx
import { useState, useEffect } from 'react';
import { useStore } from '../store';
import { MapPin, Filter, Download, Lightbulb, Zap, Layers } from 'lucide-react';
import { motion } from 'framer-motion';

const RECOMMENDATIONS = [
    "Move promotional stand near Entrance – high dwell but low conversion.",
    "Checkout zone 3 has excessive wait times; add a lane.",
    "Aisle 4 is a cold zone; consider repositioning products.",
    "Entrance heat is 23% above average – ensure queue management.",
];

export default function HeatmapPage() {
    const cameraIds = useStore(s => s.cameraIds);
    const [selectedCam, setSelectedCam] = useState(cameraIds[0] ?? 0);
    const [timeFilter, setTimeFilter] = useState('live');
    const [heatmapImg, setHeatmapImg] = useState<string | null>(null);

    useEffect(() => {
        fetch(`/api/analytics/heatmap/${selectedCam}`)
            .then(r => r.json())
            .then(data => setHeatmapImg(data.image || null))
            .catch(() => setHeatmapImg(null));
    }, [selectedCam, timeFilter]);

    return (
        <div className="space-y-8">
            <div className="flex justify-between items-center">
                <div>
                    <h2 className="text-3xl font-bold text-white tracking-tight">Store Heatmaps</h2>
                    <p className="text-sm text-gray-500 mt-1">Visualize customer density and movement patterns</p>
                </div>
                <div className="flex gap-2">
                    {['live', 'today', 'week'].map(f => (
                        <motion.button
                            key={f}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => setTimeFilter(f)}
                            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all ${timeFilter === f
                                    ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/25'
                                    : 'bg-white/5 text-gray-400 hover:bg-white/10'
                                }`}
                        >
                            {f === 'live' ? '● Live' : f === 'today' ? 'Today' : 'This Week'}
                        </motion.button>
                    ))}
                    <motion.button whileHover={{ scale: 1.05 }} className="glass p-2 rounded-lg text-gray-400 hover:text-white">
                        <Download size={16} />
                    </motion.button>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <motion.div
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="lg:col-span-2 glass rounded-2xl p-5 overflow-hidden"
                >
                    <div className="mb-4 flex items-center gap-3">
                        <div className="p-2 bg-blue-500/20 rounded-lg"><MapPin size={18} className="text-blue-400" /></div>
                        <select value={selectedCam} onChange={e => setSelectedCam(Number(e.target.value))} className="bg-transparent text-white text-sm outline-none font-semibold">
                            {cameraIds.map(id => <option key={id} value={id} className="bg-gray-900">Camera {id + 1}</option>)}
                        </select>
                        <div className="flex items-center gap-2 ml-auto">
                            <Layers size={14} className="text-gray-500" />
                            <span className="text-[10px] text-gray-500 uppercase font-semibold">Heatmap Overlay</span>
                        </div>
                    </div>
                    <div className="relative rounded-xl overflow-hidden border border-white/10 bg-black/30 min-h-[350px] flex items-center justify-center">
                        {heatmapImg ? (
                            <motion.img
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                transition={{ duration: 0.6 }}
                                src={`data:image/png;base64,${heatmapImg}`}
                                className="w-full h-auto max-h-[400px] object-contain"
                            />
                        ) : (
                            <div className="text-center text-gray-500">
                                <Zap size={48} className="mx-auto mb-2 opacity-30" />
                                <p>Accumulating foot traffic data…</p>
                                <p className="text-xs mt-1">Heatmap will appear as customers move through the store.</p>
                            </div>
                        )}
                    </div>
                </motion.div>

                <motion.div
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="glass rounded-2xl p-5 flex flex-col justify-between"
                >
                    <div>
                        <h3 className="text-sm font-semibold text-white flex items-center gap-2 mb-6">
                            <Lightbulb size={18} className="text-yellow-400" /> AI Insights
                        </h3>
                        <div className="space-y-4">
                            {RECOMMENDATIONS.map((rec, i) => (
                                <motion.div
                                    key={i}
                                    initial={{ opacity: 0, x: -10 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: i * 0.15 }}
                                    className="p-4 bg-white/5 rounded-xl border-l-4 border-blue-500 text-sm text-gray-300 hover:bg-white/10 transition-colors"
                                >
                                    {rec}
                                </motion.div>
                            ))}
                        </div>
                    </div>
                    <div className="mt-6 pt-4 border-t border-white/5 text-[10px] text-gray-600 flex justify-between">
                        <span>Updated 2 min ago</span>
                        <span className="text-blue-400">RADA AI Engine v2.4</span>
                    </div>
                </motion.div>
            </div>
        </div>
    );
}