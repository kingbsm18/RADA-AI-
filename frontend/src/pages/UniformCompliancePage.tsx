// frontend/src/pages/UniformCompliancePage.tsx
import { Shield, CheckCircle, XCircle, Clock, AlertTriangle, Gauge } from 'lucide-react';
import { motion } from 'framer-motion';
import AnimatedCounter from '../components/AnimatedCounter';

const complianceLogs = [
    { id: 1, employee: 'Ahmed B.', status: 'compliant', time: '08:42', uniform: 'Full' },
    { id: 2, employee: 'Fatima Z.', status: 'missing_hat', time: '09:15', uniform: 'No hat' },
    { id: 3, employee: 'Youssef A.', status: 'compliant', time: '10:03', uniform: 'Full' },
    { id: 4, employee: 'Nadia K.', status: 'missing_vest', time: '10:45', uniform: 'No vest' },
];

export default function UniformCompliance() {
    const complianceRate = 62; // percentage

    return (
        <div className="space-y-8">
            <div>
                <h2 className="text-3xl font-bold text-white tracking-tight">Uniform Compliance</h2>
                <p className="text-sm text-gray-500 mt-1">AI‑powered PPE and uniform monitoring</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <motion.div whileHover={{ scale: 1.02 }} className="glass rounded-2xl p-6 flex flex-col items-center text-center relative overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-b from-green-500/10 to-transparent" />
                    <div className="relative z-10">
                        <div className="w-20 h-20 rounded-full border-4 border-green-500/30 flex items-center justify-center mx-auto mb-4">
                            <CheckCircle size={32} className="text-green-400" />
                        </div>
                        <p className="text-xs text-gray-400 uppercase tracking-wide">Compliance Rate</p>
                        <p className="text-3xl font-black text-green-400 mt-1"><AnimatedCounter value={complianceRate} />%</p>
                    </div>
                </motion.div>

                <motion.div whileHover={{ scale: 1.02 }} className="glass rounded-2xl p-6 flex flex-col items-center text-center relative overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-b from-red-500/10 to-transparent" />
                    <div className="relative z-10">
                        <div className="w-20 h-20 rounded-full border-4 border-red-500/30 flex items-center justify-center mx-auto mb-4">
                            <XCircle size={32} className="text-red-400" />
                        </div>
                        <p className="text-xs text-gray-400 uppercase tracking-wide">Violations Today</p>
                        <p className="text-3xl font-black text-red-400 mt-1"><AnimatedCounter value={2} /></p>
                    </div>
                </motion.div>

                <motion.div whileHover={{ scale: 1.02 }} className="glass rounded-2xl p-6 flex flex-col items-center text-center relative overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-b from-yellow-500/10 to-transparent" />
                    <div className="relative z-10">
                        <div className="w-20 h-20 rounded-full border-4 border-yellow-500/30 flex items-center justify-center mx-auto mb-4">
                            <AlertTriangle size={32} className="text-yellow-400" />
                        </div>
                        <p className="text-xs text-gray-400 uppercase tracking-wide">Pending Review</p>
                        <p className="text-3xl font-black text-yellow-400 mt-1"><AnimatedCounter value={1} /></p>
                    </div>
                </motion.div>
            </div>

            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-2xl p-5">
                <h3 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
                    <Shield size={18} className="text-blue-400" /> Today's Log
                </h3>
                <table className="w-full text-sm text-gray-300">
                    <thead className="text-xs text-gray-400 uppercase border-b border-white/10">
                        <tr>
                            <th className="p-3 text-left">Employee</th>
                            <th className="p-3 text-left">Status</th>
                            <th className="p-3 text-left">Time</th>
                            <th className="p-3 text-left">Uniform</th>
                        </tr>
                    </thead>
                    <tbody>
                        {complianceLogs.map(log => (
                            <tr key={log.id} className="border-t border-white/5 hover:bg-white/5 transition-colors">
                                <td className="p-3">{log.employee}</td>
                                <td className="p-3">
                                    {log.status === 'compliant' ? (
                                        <span className="text-green-400 flex items-center gap-1"><CheckCircle size={12} /> OK</span>
                                    ) : (
                                        <span className="text-red-400 flex items-center gap-1"><XCircle size={12} /> {log.status.replace(/_/g, ' ')}</span>
                                    )}
                                </td>
                                <td className="p-3 text-gray-400">{log.time}</td>
                                <td className="p-3">{log.uniform}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </motion.div>
        </div>
    );
}