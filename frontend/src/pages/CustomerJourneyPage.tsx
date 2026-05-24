// frontend/src/pages/CustomerJourneyPage.tsx
import { MapPin, Activity, TrendingDown, GitBranch, ArrowRight, ArrowLeft } from 'lucide-react';
import { motion } from 'framer-motion';

const flows = [
    { from: 'Entrance', to: 'Aisle 1', percentage: 45 },
    { from: 'Entrance', to: 'Aisle 2', percentage: 30 },
    { from: 'Entrance', to: 'Checkout', percentage: 15 },
    { from: 'Aisle 1', to: 'Checkout', percentage: 28 },
    { from: 'Aisle 2', to: 'Checkout', percentage: 22 },
    { from: 'Aisle 1', to: 'Exit', percentage: 12 },
    { from: 'Aisle 2', to: 'Exit', percentage: 8 },
];

const bounceRate = 15.2;

export default function CustomerJourney() {
    return (
        <div className="space-y-8">
            <div>
                <h2 className="text-3xl font-bold text-white tracking-tight">Customer Journey</h2>
                <p className="text-sm text-gray-500 mt-1">Understand movement patterns and drop‑off points</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="lg:col-span-2 glass rounded-2xl p-6"
                >
                    <h3 className="text-sm font-semibold text-white mb-6 flex items-center gap-2">
                        <GitBranch size={18} className="text-blue-400" /> Movement Flow
                    </h3>
                    <div className="space-y-4">
                        {flows.map((flow, i) => (
                            <motion.div
                                key={i}
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: i * 0.1 }}
                                className="flex items-center gap-4 p-3 bg-white/5 rounded-lg hover:bg-white/10 transition-colors"
                            >
                                <span className="w-20 text-xs text-white font-medium truncate">{flow.from}</span>
                                <ArrowRight size={14} className="text-gray-600 shrink-0" />
                                <span className="w-20 text-xs text-white font-medium truncate">{flow.to}</span>
                                <div className="flex-1 h-2 bg-white/5 rounded-full overflow-hidden">
                                    <motion.div
                                        initial={{ width: 0 }}
                                        animate={{ width: `${flow.percentage}%` }}
                                        transition={{ duration: 1, ease: 'easeOut' }}
                                        className="h-full bg-gradient-to-r from-blue-500 to-purple-500 rounded-full"
                                    />
                                </div>
                                <span className="text-xs text-gray-400 font-mono w-10 text-right">{flow.percentage}%</span>
                            </motion.div>
                        ))}
                    </div>
                </motion.div>

                <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-6">
                    <div className="glass rounded-2xl p-5">
                        <h3 className="text-sm font-semibold text-white mb-4">Key Metrics</h3>
                        <div className="space-y-4">
                            <Metric icon={MapPin} label="Most Visited Zone" value="Aisle 1 (45%)" />
                            <Metric icon={TrendingDown} label="Bounce Rate" value={`${bounceRate}%`} />
                            <Metric icon={Activity} label="Avg. Engagement" value="4m 30s" />
                        </div>
                    </div>
                    <div className="glass rounded-2xl p-5">
                        <h3 className="text-sm font-semibold text-white mb-4">AI Recommendations</h3>
                        <div className="space-y-2 text-xs text-gray-300">
                            <div className="border-l-2 border-blue-500 pl-3 py-1">Add signage to reduce Aisle 2 → Exit flow.</div>
                            <div className="border-l-2 border-blue-500 pl-3 py-1">Promote impulse items at Checkout.</div>
                        </div>
                    </div>
                </motion.div>
            </div>
        </div>
    );
}

function Metric({ icon: Icon, label, value }: any) {
    return (
        <div className="flex items-center gap-3 p-3 bg-white/5 rounded-lg">
            <Icon size={18} className="text-blue-400" />
            <div>
                <p className="text-[10px] text-gray-400 uppercase">{label}</p>
                <p className="text-sm font-bold text-white">{value}</p>
            </div>
        </div>
    );
}