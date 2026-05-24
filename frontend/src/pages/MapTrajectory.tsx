// frontend/src/pages/MapTrajectory.tsx
import { MapPin, RefreshCw } from 'lucide-react';

export default function MapTrajectory() {
    return (
        <div className="space-y-4">
            <h2 className="text-2xl font-bold text-white">Map Trajectory</h2>
            <div className="bg-white/5 rounded-xl p-8 border border-white/5 text-center min-h-[500px] flex flex-col items-center justify-center">
                <MapPin size={48} className="text-gray-600 mb-4" />
                <p className="text-gray-400">Drag and drop an image here or click to upload</p>
                <p className="text-gray-500 text-sm mt-2">Generate trajectory map from face/pedestrian captures</p>
                <button className="mt-4 flex items-center gap-2 bg-blue-500 text-white px-4 py-2 rounded">
                    <RefreshCw size={14} /> Reset
                </button>
            </div>
        </div>
    );
}