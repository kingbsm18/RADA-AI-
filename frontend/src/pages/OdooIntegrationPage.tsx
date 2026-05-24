// frontend/src/pages/OdooIntegrationPage.tsx
import { Link, BarChart3, ShoppingCart, TrendingUp, RefreshCw, CheckCircle, Activity } from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, Area, ComposedChart } from 'recharts';
import { motion } from 'framer-motion';
import AnimatedCounter from '../components/AnimatedCounter';

const revenueVsTraffic = [
    { hour: '10:00', traffic: 120, revenue: 450 },
    { hour: '11:00', traffic: 200, revenue: 780 },
    { hour: '12:00', traffic: 300, revenue: 1200 },
    { hour: '13:00', traffic: 250, revenue: 950 },
    { hour: '14:00', traffic: 280, revenue: 1100 },
    { hour: '15:00', traffic: 320, revenue: 1350 },
];

export default function OdooIntegration() {
    return (
        <div className="space-y-8">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-3xl font-bold text-white tracking-tight">Odoo POS Integration</h2>
                    <p className="text-sm text-gray-500 mt-1">Sync transactions with store traffic</p>
                </div>
                <div className="flex items-center gap-4">
                    <motion.span
                        animate={{ opacity: [0.7, 1, 0.7] }}
                        transition={{ duration: 2, repeat: Infinity }}
                        className="flex items-center gap-2 bg-green-500/20 text-green-400 px-3 py-1 rounded-full text-xs font-semibold"
                    >
                        <CheckCircle size={14} /> Connected
                    </motion.span>
                    <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} className="bg-blue-500 text-white px-4 py-2 rounded-lg text-sm flex items-center gap-2 shadow-lg shadow-blue-500/25">
                        <RefreshCw size={14} /> Sync Now
                    </motion.button>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <motion.div whileHover={{ scale: 1.02 }} className="glass rounded-2xl p-5 flex items-center gap-4">
                    <div className="p-3 rounded-xl bg-blue-500/20 text-blue-400"><ShoppingCart size={24} /></div>
                    <div>
                        <p className="text-xs text-gray-400 uppercase">Transactions</p>
                        <p className="text-2xl font-black text-white"><AnimatedCounter value={142} /></p>
                    </div>
                </motion.div>
                <motion.div whileHover={{ scale: 1.02 }} className="glass rounded-2xl p-5 flex items-center gap-4">
                    <div className="p-3 rounded-xl bg-emerald-500/20 text-emerald-400"><TrendingUp size={24} /></div>
                    <div>
                        <p className="text-xs text-gray-400 uppercase">Avg. Basket</p>
                        <p className="text-2xl font-black text-white">$23.40</p>
                    </div>
                </motion.div>
                <motion.div whileHover={{ scale: 1.02 }} className="glass rounded-2xl p-5 flex items-center gap-4">
                    <div className="p-3 rounded-xl bg-purple-500/20 text-purple-400"><BarChart3 size={24} /></div>
                    <div>
                        <p className="text-xs text-gray-400 uppercase">Conversion</p>
                        <p className="text-2xl font-black text-white"><AnimatedCounter value={18.5} />%</p>
                    </div>
                </motion.div>
            </div>

            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-2xl p-6">
                <h3 className="text-sm font-semibold text-white mb-6 flex items-center gap-2">
                    <Activity size={18} className="text-blue-400" /> Revenue vs Traffic
                </h3>
                <ResponsiveContainer width="100%" height={300}>
                    <ComposedChart data={revenueVsTraffic}>
                        <defs>
                            <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                                <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                            </linearGradient>
                            <linearGradient id="trafficGradient" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                            </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#ffffff08" />
                        <XAxis dataKey="hour" stroke="#666" fontSize={10} />
                        <YAxis stroke="#666" fontSize={10} />
                        <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '12px', color: '#fff' }} />
                        <Legend />
                        <Line type="monotone" dataKey="traffic" stroke="#3b82f6" strokeWidth={3} dot={{ r: 4, fill: '#3b82f6' }} />
                        <Line type="monotone" dataKey="revenue" stroke="#10b981" strokeWidth={3} dot={{ r: 4, fill: '#10b981' }} />
                    </ComposedChart>
                </ResponsiveContainer>
            </motion.div>
        </div>
    );
}