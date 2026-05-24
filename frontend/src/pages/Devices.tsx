// frontend/src/pages/Devices.tsx
import { useState, useEffect } from 'react';
import { Plus, Wifi, WifiOff, Trash2, Play, Square, Edit3 } from 'lucide-react';
import { fetchCameraConfigs, addCamera, deleteCamera } from '../api';

// Helper to start/stop camera via API
async function startCamera(id: number) {
    await fetch(`/api/cameras/config/${id}/start`, { method: 'POST' });
}
async function stopCamera(id: number) {
    await fetch(`/api/cameras/config/${id}/stop`, { method: 'POST' });
}
async function editCamera(id: number, data: any) {
    await fetch(`/api/cameras/config/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
    });
}

export default function Devices() {
    const [cameras, setCameras] = useState<any[]>([]);
    const [showModal, setShowModal] = useState(false);
    const [editMode, setEditMode] = useState(false);
    const [form, setForm] = useState({ id: 0, name: '', src_type: 'webcam', source: '', location: '' });

    const load = async () => setCameras(await fetchCameraConfigs());
    useEffect(() => { load(); }, []);

    const openAdd = () => {
        setEditMode(false);
        setForm({ id: 0, name: '', src_type: 'webcam', source: '', location: '' });
        setShowModal(true);
    };

    const openEdit = (cam: any) => {
        setEditMode(true);
        setForm({ id: cam.id, name: cam.name, src_type: cam.src_type, source: cam.source, location: cam.location || '' });
        setShowModal(true);
    };

    const handleSave = async () => {
        if (editMode) {
            await editCamera(form.id, {
                name: form.name,
                src_type: form.src_type,
                source: form.source,
                location: form.location,
                enabled: true,
            });
        } else {
            await addCamera({
                name: form.name,
                src_type: form.src_type,
                source: form.source,
                location: form.location,
            });
        }
        setShowModal(false);
        load();
    };

    const handleDelete = async (id: number) => {
        if (confirm("Delete this camera config?")) {
            await deleteCamera(id);
            load();
        }
    };

    const toggleActive = async (cam: any) => {
        if (cam.active) {
            await stopCamera(cam.id);
        } else {
            await startCamera(cam.id);
        }
        setTimeout(load, 500);
    };

    return (
        <div className="space-y-4">
            <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold text-white">Connected Edge Nodes (Cameras)</h2>
                <button onClick={openAdd} className="bg-blue-500 hover:bg-blue-600 text-white text-sm px-4 py-2 rounded flex items-center gap-2">
                    <Plus size={16} /> Register New Node
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {cameras.map(cam => (
                    <div key={cam.id} className="bg-[rgba(255,255,255,0.03)] backdrop-blur-[10px] border border-[rgba(255,255,255,0.06)] rounded-xl p-4 flex flex-col justify-between space-y-4">
                        <div className="flex justify-between items-start">
                            <div>
                                <h3 className="text-white font-semibold">{cam.name}</h3>
                                <p className="text-xs text-gray-500 mt-0.5">{cam.location || 'Unknown location'}</p>
                            </div>
                            {cam.active ? (
                                <span className="text-[10px] text-green-400 bg-green-500/10 border border-green-500/10 px-2 py-0.5 rounded-full font-bold uppercase flex items-center gap-1"><Wifi size={10} /> Active</span>
                            ) : (
                                <span className="text-[10px] text-gray-400 bg-white/5 border border-white/5 px-2 py-0.5 rounded-full font-bold uppercase flex items-center gap-1"><WifiOff size={10} /> Stopped</span>
                            )}
                        </div>

                        <div className="text-xs space-y-1 bg-black/20 p-2 rounded border border-[rgba(255,255,255,0.06)] font-mono text-gray-400 truncate">
                            <p><span className="text-gray-600">Type:</span> {cam.src_type}</p>
                            <p className="truncate"><span className="text-gray-600">Path:</span> {cam.source}</p>
                        </div>

                        <div className="flex items-center gap-2 pt-2 border-t border-[rgba(255,255,255,0.06)]">
                            <button
                                onClick={() => toggleActive(cam)}
                                className={`text-xs px-3 py-1.5 rounded font-medium flex items-center gap-1.5 transition-colors ${cam.active ? 'bg-amber-500/10 text-amber-400 hover:bg-amber-500/20' : 'bg-green-500/10 text-green-400 hover:bg-green-500/20'}`}
                            >
                                {cam.active ? <><Square size={12} /> Terminate Pipeline</> : <><Play size={12} /> Initialize Pipeline</>}
                            </button>
                            <div className="flex-1" />
                            <button onClick={() => openEdit(cam)} className="p-1.5 text-gray-400 hover:text-white hover:bg-white/5 rounded transition-colors"><Edit3 size={14} /></button>
                            <button onClick={() => handleDelete(cam.id)} className="p-1.5 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded transition-colors"><Trash2 size={14} /></button>
                        </div>
                    </div>
                ))}
            </div>

            {showModal && (
                <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 backdrop-blur-sm z-50">
                    <div className="bg-neutral-900 border border-[rgba(255,255,255,0.06)] p-6 rounded-xl w-full max-w-md">
                        <h3 className="text-lg font-bold text-white mb-4">{editMode ? 'Edit Node Parameter' : 'Register Video Node'}</h3>
                        <div className="space-y-3">
                            <input
                                placeholder="Device Alias (e.g. Back Alley Exit)"
                                value={form.name}
                                onChange={e => setForm({ ...form, name: e.target.value })}
                                className="w-full bg-[rgba(255,255,255,0.03)] backdrop-blur-[10px] border border-[rgba(255,255,255,0.06)] p-2 rounded text-white"
                            />
                            <select
                                value={form.src_type}
                                onChange={e => setForm({ ...form, src_type: e.target.value })}
                                className="w-full bg-[rgba(255,255,255,0.03)] backdrop-blur-[10px] border border-[rgba(255,255,255,0.06)] rounded p-2 text-white"
                            >
                                <option value="webcam">Integrated USB (Webcam)</option>
                                <option value="mp4">Local File Media (MP4/MKV)</option>
                                <option value="rtsp">Network RTSP Stream Link</option>
                                <option value="hls">HLS</option>
                                <option value="onvif">ONVIF</option>
                            </select>
                            <input
                                placeholder="Source URL/path"
                                value={form.source}
                                onChange={e => setForm({ ...form, source: e.target.value })}
                                className="w-full bg-[rgba(255,255,255,0.03)] backdrop-blur-[10px] border border-[rgba(255,255,255,0.06)] p-2 rounded text-white"
                            />
                            <input
                                placeholder="Location"
                                value={form.location}
                                onChange={e => setForm({ ...form, location: e.target.value })}
                                className="w-full bg-[rgba(255,255,255,0.03)] backdrop-blur-[10px] border border-[rgba(255,255,255,0.06)] p-2 rounded text-white"
                            />
                        </div>
                        <div className="flex justify-end gap-3 mt-6">
                            <button onClick={() => setShowModal(false)} className="text-gray-400">
                                Cancel
                            </button>
                            <button onClick={handleSave} className="bg-blue-500 text-white px-4 py-2 rounded">
                                {editMode ? 'Save Changes' : 'Add Camera'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}