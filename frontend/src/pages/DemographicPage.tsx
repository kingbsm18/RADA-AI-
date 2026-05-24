// frontend/src/pages/DemographicPage.tsx
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { motion } from "motion/react";
import { ShieldCheck } from 'lucide-react';

const genderData = [
    { name: 'Male', value: 48, color: '#3b82f6' },
    { name: 'Female', value: 52, color: '#ec4899' },
];
const ageData = [
    { age: '0-18', count: 12 },
    { age: '19-30', count: 35 },
    { age: '31-45', count: 28 },
    { age: '46-60', count: 15 },
    { age: '60+', count: 10 },
];

export default function Demographics() {
    return (
        <div className="space-y-8">
            <div>
                <h2 className="text-3xl font-bold text-white tracking-tight">Demographic Profiling</h2>
                <div className="flex items-center gap-3 mt-2">
                    <ShieldCheck size={16} className="text-green-400" />
                    <p className="text-xs text-gray-500">Anonymous, privacy‑first estimation. No facial recognition data is stored.</p>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="glass rounded-2xl p-6">
                    <h3 className="text-sm font-semibold text-white mb-6">Gender Distribution</h3>
                    <ResponsiveContainer width="100%" height={250}>
                        <PieChart>
                            <Pie data={genderData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={60} outerRadius={90} paddingAngle={5}>
                                {genderData.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.color} stroke="transparent" />)}
                            </Pie>
                        </PieChart>
                    </ResponsiveContainer>
                    <div className="flex justify-center gap-8 mt-4">
                        {genderData.map(item => (
                            <div key={item.name} className="flex items-center gap-2">
                                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                                <span className="text-xs text-gray-400">{item.name} <span className="text-white font-bold">{item.value}%</span></span>
                            </div>
                        ))}
                    </div>
                </motion.div>

                <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.2 }} className="glass rounded-2xl p-6">
                    <h3 className="text-sm font-semibold text-white mb-6">Age Groups</h3>
                    <ResponsiveContainer width="100%" height={250}>
                        <BarChart data={ageData}>
                            <defs>
                                <linearGradient id="ageGradient" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.9} />
                                    <stop offset="100%" stopColor="#8b5cf6" stopOpacity={0.3} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="#ffffff08" />
                            <XAxis dataKey="age" stroke="#666" fontSize={10} />
                            <YAxis stroke="#666" fontSize={10} />
                            <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '12px', color: '#fff' }} />
                            <Bar dataKey="count" fill="url(#ageGradient)" radius={[8, 8, 0, 0]} barSize={35} />
                        </BarChart>
                    </ResponsiveContainer>
                </motion.div>
            </div>
        </div>
    );
}