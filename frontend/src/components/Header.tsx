// frontend/src/components/Header.tsx
import { Search, Bell, Settings } from 'lucide-react';
import { useStore } from '../store';

export default function Header() {
    const stats = useStore(s => s.stats);
    const platformName = useStore(s => s.platformName);

    return (
        <header className="h-14 flex-shrink-0 border-b border-white/5 px-6 flex items-center justify-between bg-[#0b0d13]/70 backdrop-blur-md z-20">
            {/* Search */}
            <div className="flex items-center gap-3 flex-1 max-w-md">
                <Search size={16} className="text-gray-500" />
                <input
                    type="text"
                    placeholder="Search cameras, alerts, people..."
                    className="bg-transparent border-none text-sm text-white placeholder:text-gray-600 w-full outline-none"
                />
            </div>

            {/* Right side */}
            <div className="flex items-center gap-4">
                <button className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/5 transition-colors">
                    <Bell size={18} />
                </button>
                <button className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/5 transition-colors">
                    <Settings size={18} />
                </button>
                <div className="w-8 h-8 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center text-xs font-bold">
                    A
                </div>
            </div>
        </header>
    );
}