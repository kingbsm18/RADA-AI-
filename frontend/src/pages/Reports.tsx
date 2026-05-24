// frontend/src/pages/Reports.tsx
import { useState } from 'react';
import { useStore } from '../store';
import { FileText, Download } from 'lucide-react';

export default function Reports() {
    const stats = useStore(s => s.stats);
    const [format, setFormat] = useState('pdf');
    const [type, setType] = useState('daily');

    const generateReport = () => {
        // In production, call an API that returns a download link or streams a PDF
        alert(`Generating ${type} report as ${format}. This will be served from backend.`);
    };

    return (
        <div className="space-y-6">
            <h2 className="text-2xl font-bold text-white">Reports</h2>
            <div className="grid grid-cols-2 gap-6">
                <div className="bg-[rgba(255,255,255,0.03)] backdrop-blur-[10px] border border-[rgba(255,255,255,0.06)] p-6 rounded-xl">
                    <h3 className="text-lg font-semibold text-white mb-4">Generate Report</h3>
                    <div className="space-y-4">
                        <div>
                            <label className="text-sm text-gray-400">Report Type</label>
                            <select onChange={e => setType(e.target.value)} value={type} className="w-full bg-[rgba(255,255,255,0.06)] backdrop-blur-[10px] border border-[rgba(255,255,255,0.06)] rounded p-2 mt-1 text-white">
                                <option value="daily">Daily Summary</option>
                                <option value="weekly">Weekly Analytics</option>
                                <option value="monthly">Monthly Audit</option>
                            </select>
                        </div>
                        <div>
                            <label className="text-sm text-gray-400">Export Format</label>
                            <select onChange={e => setFormat(e.target.value)} value={format} className="w-full bg-[rgba(255,255,255,0.06)] backdrop-blur-[10px] border border-[rgba(255,255,255,0.06)] rounded p-2 mt-1 text-white">
                                <option value="pdf">PDF</option>
                                <option value="csv">CSV</option>
                            </select>
                        </div>
                        <button onClick={generateReport} className="flex items-center gap-2 bg-blue-500 text-white px-4 py-2 rounded mt-2">
                            <Download size={16} /> Generate & Download
                        </button>
                    </div>
                </div>

                <div className="bg-[rgba(255,255,255,0.03)] backdrop-blur-[10px] border border-[rgba(255,255,255,0.06)] p-6 rounded-xl">
                    <h3 className="text-lg font-semibold text-white mb-2">Current Stats</h3>
                    <div className="space-y-3 text-sm">
                        <div className="flex justify-between"><span className="text-gray-400">Total Visitors Today</span><span className="text-white font-bold">{stats?.total_visitors ?? 0}</span></div>
                        <div className="flex justify-between"><span className="text-gray-400">Conversion Rate</span><span className="text-white font-bold">{stats?.conversion_rate?.toFixed(1) ?? 0}%</span></div>
                        <div className="flex justify-between"><span className="text-gray-400">Active Alerts</span><span className="text-red-400 font-bold">{stats?.alerts?.length ?? 0}</span></div>
                    </div>
                </div>
            </div>
        </div>
    );
}