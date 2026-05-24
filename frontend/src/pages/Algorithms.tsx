// frontend/src/pages/Algorithms.tsx
import { useState } from 'react';
import { Search, Plus, Trash2, Send, Cpu, CheckCircle, Clock } from 'lucide-react';

interface Algorithm {
    id: string;
    name: string;
    description: string;
    returnCoords: boolean;
    precondition: string;
    createdAt: string;
    issued: boolean;
}

export default function Algorithms() {
    const [algorithms, setAlgorithms] = useState<Algorithm[]>([
        { id: '1', name: 'Person Detection v3', description: 'YOLOv8 person detection model', returnCoords: true, precondition: '', createdAt: '2026-04-20', issued: true },
        { id: '2', name: 'Face Recognition v2', description: 'DeepFace + ArcFace', returnCoords: true, precondition: 'Person Detection v3', createdAt: '2026-04-18', issued: false },
        { id: '3', name: 'Custom Algorithm', description: '', returnCoords: false, precondition: '', createdAt: '', issued: false },
    ]);
    const [search, setSearch] = useState('');
    const [selected, setSelected] = useState<Set<string>>(new Set());
    const [showModal, setShowModal] = useState(false);
    const [newAlgo, setNewAlgo] = useState({ name: '', description: '', returnCoords: false, precondition: '' });

    const filtered = algorithms.filter(a => a.name.toLowerCase().includes(search.toLowerCase()));

    const addAlgorithm = () => {
        const algo: Algorithm = {
            id: Date.now().toString(),
            ...newAlgo,
            createdAt: new Date().toISOString().slice(0, 10),
            issued: false,
        };
        setAlgorithms([...algorithms, algo]);
        setShowModal(false);
        setNewAlgo({ name: '', description: '', returnCoords: false, precondition: '' });
    };

    const deleteSelected = () => {
        setAlgorithms(algorithms.filter(a => !selected.has(a.id)));
        setSelected(new Set());
    };

    const issueToDevices = () => {
        setAlgorithms(algorithms.map(a => selected.has(a.id) ? { ...a, issued: true } : a));
    };

    return (
        <div className="space-y-4">
            <h2 className="text-2xl font-bold text-white">Algorithms</h2>
            <div className="flex items-center gap-3 flex-wrap">
                <div className="flex items-center bg-[rgba(255,255,255,0.03)] backdrop-blur-[10px] border border-[rgba(255,255,255,0.06)] rounded px-3 py-2 w-64">
                    <Search size={16} className="text-gray-500 mr-2" />
                    <input placeholder="Search models..." value={search} onChange={e => setSearch(e.target.value)} className="bg-transparent text-sm text-white focus:outline-none w-full" />
                </div>
                <div className="flex-1" />
                <button onClick={() => setShowModal(true)} className="bg-blue-500 hover:bg-blue-600 text-white text-sm px-4 py-2 rounded flex items-center gap-2">
                    <Plus size={16} /> Add Algorithm
                </button>
                <button onClick={issueToDevices} disabled={selected.size === 0} className="bg-[rgba(255,255,255,0.03)] backdrop-blur-[10px] border border-[rgba(255,255,255,0.06)] hover:bg-white/15 disabled:opacity-50 text-white text-sm px-4 py-2 rounded flex items-center gap-2">
                    <Send size={16} /> Issue to Edge Devices
                </button>
                <button onClick={deleteSelected} disabled={selected.size === 0} className="bg-red-500/20 text-red-400 hover:bg-red-500/30 disabled:opacity-50 text-sm px-4 py-2 rounded flex items-center gap-2">
                    <Trash2 size={16} /> Delete
                </button>
            </div>

            <div className="bg-[rgba(255,255,255,0.03)] backdrop-blur-[10px] border border-[rgba(255,255,255,0.06)] rounded-xl overflow-hidden">
                <table className="w-full text-left text-sm text-gray-300">
                    <thead className="bg-white/5 font-semibold text-gray-400 uppercase text-xs">
                        <tr>
                            <th className="p-3 w-10">
                                <input type="checkbox" checked={selected.size === filtered.length && filtered.length > 0} onChange={e => setSelected(e.target.checked ? new Set(filtered.map(a => a.id)) : new Set())} />
                            </th>
                            <th className="p-3">Model Name</th>
                            <th className="p-3">Description</th>
                            <th className="p-3">Precondition</th>
                            <th className="p-3">Created</th>
                            <th className="p-3">Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filtered.map(a => (
                            <tr key={a.id} className="border-t border-[rgba(255,255,255,0.06)] hover:bg-white/5">
                                <td className="p-3">
                                    <input type="checkbox" checked={selected.has(a.id)} onChange={e => {
                                        const next = new Set(selected);
                                        e.target.checked ? next.add(a.id) : next.delete(a.id);
                                        setSelected(next);
                                    }} />
                                </td>
                                <td className="p-3 font-medium text-white flex items-center gap-2"><Cpu size={14} className="text-blue-400" />{a.name}</td>
                                <td className="p-3 text-gray-400 text-xs">{a.description || '—'}</td>
                                <td className="p-3 text-xs text-gray-400">{a.precondition ? <span className="bg-[rgba(255,255,255,0.03)] backdrop-blur-[10px] border border-[rgba(255,255,255,0.06)] px-2 py-0.5 rounded">{a.precondition}</span> : 'None'}</td>
                                <td className="p-3 text-xs text-gray-500">{a.createdAt || '—'}</td>
                                <td className="p-3">
                                    {a.issued ? (
                                        <span className="text-green-400 bg-green-400/10 px-2 py-0.5 rounded text-xs inline-flex items-center gap-1"><CheckCircle size={12} /> Issued</span>
                                    ) : (
                                        <span className="text-gray-500 bg-[rgba(255,255,255,0.03)] backdrop-blur-[10px] border border-[rgba(255,255,255,0.06)] px-2 py-0.5 rounded text-xs inline-flex items-center gap-1"><Clock size={12} /> Local</span>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {showModal && (
                <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 backdrop-blur-sm z-50">
                    <div className="bg-neutral-900 border border-[rgba(255,255,255,0.06)] p-6 rounded-xl w-full max-w-md">
                        <h3 className="text-lg font-bold text-white mb-4">Add Algorithm Model</h3>
                        <div className="space-y-3">
                            <input placeholder="Name" value={newAlgo.name} onChange={e => setNewAlgo({ ...newAlgo, name: e.target.value })} className="w-full bg-[rgba(255,255,255,0.03)] backdrop-blur-[10px] border border-[rgba(255,255,255,0.06)] p-2 rounded text-white" />
                            <input placeholder="Description" value={newAlgo.description} onChange={e => setNewAlgo({ ...newAlgo, description: e.target.value })} className="w-full bg-[rgba(255,255,255,0.03)] backdrop-blur-[10px] border border-[rgba(255,255,255,0.06)] p-2 rounded text-white" />
                            <input placeholder="Precondition Algorithm" value={newAlgo.precondition} onChange={e => setNewAlgo({ ...newAlgo, precondition: e.target.value })} className="w-full bg-[rgba(255,255,255,0.03)] backdrop-blur-[10px] border border-[rgba(255,255,255,0.06)] p-2 rounded text-white" />
                            <label className="flex items-center gap-2 text-gray-300 text-sm">
                                <input type="checkbox" checked={newAlgo.returnCoords} onChange={e => setNewAlgo({ ...newAlgo, returnCoords: e.target.checked })} />
                                Return Coordinates
                            </label>
                        </div>
                        <div className="flex justify-end gap-3 mt-6">
                            <button onClick={() => setShowModal(false)} className="text-gray-400 px-4 py-2">Cancel</button>
                            <button onClick={addAlgorithm} className="bg-blue-500 text-white px-4 py-2 rounded">Add</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}