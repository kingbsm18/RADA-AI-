// frontend/src/pages/EmployeeAttendancePage.tsx
import { UserCheck, Clock, Download, FileText, TrendingUp, TrendingDown } from 'lucide-react';
import { motion } from 'framer-motion';
import AnimatedCounter from '../components/AnimatedCounter';

const logs = [
    { employee: 'Ahmed B.', entry: '08:00', exit: '16:30', status: 'on_time' },
    { employee: 'Fatima Z.', entry: '08:15', exit: '16:45', status: 'late' },
    { employee: 'Youssef A.', entry: '07:55', exit: '16:00', status: 'on_time' },
    { employee: 'Nadia K.', entry: '08:05', exit: '16:30', status: 'on_time' },
];

export default function EmployeeAttendance() {
    const onTimeCount = logs.filter(l => l.status === 'on_time').length;
    const lateCount = logs.filter(l => l.status === 'late').length;

    return (
        <div className="space-y-8">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-3xl font-bold text-white tracking-tight">Employee Attendance</h2>
                    <p className="text-sm text-gray-500 mt-1">Real‑time presence tracking</p>
                </div>
                <div className="flex gap-2">
                    <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} className="bg-blue-500 text-white px-4 py-2 rounded-lg text-sm flex items-center gap-2 shadow-lg shadow-blue-500/25">
                        <Download size={14} /> Export CSV
                    </motion.button>
                    <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} className="glass px-4 py-2 rounded-lg text-sm flex items-center gap-2 text-gray-300">
                        <FileText size={14} /> Daily Report
                    </motion.button>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <motion.div whileHover={{ scale: 1.02 }} className="glass rounded-2xl p-5 flex items-center gap-4">
                    <div className="p-3 rounded-xl bg-green-500/20 text-green-400"><UserCheck size={24} /></div>
                    <div>
                        <p className="text-xs text-gray-400">On Time</p>
                        <p className="text-2xl font-black text-green-400"><AnimatedCounter value={onTimeCount} /></p>
                    </div>
                </motion.div>
                <motion.div whileHover={{ scale: 1.02 }} className="glass rounded-2xl p-5 flex items-center gap-4">
                    <div className="p-3 rounded-xl bg-red-500/20 text-red-400"><Clock size={24} /></div>
                    <div>
                        <p className="text-xs text-gray-400">Late Arrivals</p>
                        <p className="text-2xl font-black text-red-400"><AnimatedCounter value={lateCount} /></p>
                    </div>
                </motion.div>
                <motion.div whileHover={{ scale: 1.02 }} className="glass rounded-2xl p-5 flex items-center gap-4">
                    <div className="p-3 rounded-xl bg-blue-500/20 text-blue-400"><TrendingUp size={24} /></div>
                    <div>
                        <p className="text-xs text-gray-400">Attendance Rate</p>
                        <p className="text-2xl font-black text-white">{Math.round((onTimeCount / logs.length) * 100)}%</p>
                    </div>
                </motion.div>
            </div>

            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-2xl p-5">
                <h3 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
                    <Clock size={18} className="text-blue-400" /> Today's Log
                </h3>
                <table className="w-full text-sm text-gray-300">
                    <thead className="text-xs text-gray-400 uppercase border-b border-white/10">
                        <tr>
                            <th className="p-3 text-left">Employee</th>
                            <th className="p-3 text-left">Entry</th>
                            <th className="p-3 text-left">Exit</th>
                            <th className="p-3 text-left">Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        {logs.map((log, i) => (
                            <tr key={i} className="border-t border-white/5 hover:bg-white/5 transition-colors">
                                <td className="p-3">{log.employee}</td>
                                <td className="p-3">{log.entry}</td>
                                <td className="p-3">{log.exit}</td>
                                <td className="p-3">
                                    {log.status === 'on_time' ? (
                                        <span className="text-green-400 flex items-center gap-1"><TrendingUp size={12} /> On Time</span>
                                    ) : (
                                        <span className="text-red-400 flex items-center gap-1"><TrendingDown size={12} /> Late</span>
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