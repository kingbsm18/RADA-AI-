import { Routes, Route, useLocation } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import Dashboard from './pages/Dashboard';
import LiveMonitoring from './pages/LiveMonitoring';
import Analytics from './pages/Analytics';
import Detections from './pages/Detections';
import Playback from './pages/Playback';
import Reports from './pages/Reports';
import Devices from './pages/Devices';
import Alerts from './pages/Alerts';
import System from './pages/System';
import Settings from './pages/Settings';
import ZoneEditor from './pages/ZoneEditor';
import Events from './pages/Events';
import Algorithms from './pages/Algorithms';
import { useStore } from './store';
import { useEffect } from 'react';

export default function App() {
    const location = useLocation();
    const fetchAll = useStore(s => s.fetchAll);
    const fetchSettings = useStore(s => s.fetchSettings);

    useEffect(() => {
        fetchAll();
        fetchSettings();
        const interval = setInterval(fetchAll, 2000);
        return () => clearInterval(interval);
    }, []);

    return (
        <div className="flex h-screen bg-[#0b0d13] text-gray-300 overflow-hidden">
            <Sidebar currentPath={location.pathname} />
            <div className="flex-1 flex flex-col min-w-0">
                <Header />
                <main className="flex-1 overflow-y-auto p-6">
                    <Routes>
                        <Route path="/" element={<Dashboard />} />
                        <Route path="/live" element={<LiveMonitoring />} />
                        <Route path="/analytics" element={<Analytics />} />
                        <Route path="/detections" element={<Detections />} />
                        <Route path="/playback" element={<Playback />} />
                        <Route path="/reports" element={<Reports />} />
                        <Route path="/devices" element={<Devices />} />
                        <Route path="/alerts" element={<Alerts />} />
                        <Route path="/system" element={<System />} />
                        <Route path="/settings" element={<Settings />} />
                        <Route path="/zones" element={<ZoneEditor />} />
                        <Route path="/events" element={<Events />} />
                        <Route path="/algorithms" element={<Algorithms />} />
                    </Routes>
                </main>
            </div>
        </div>
    );
}