// frontend/src/pages/Settings.tsx
import { useState } from 'react';
import {
    Settings2, Brain, Camera, Bell, HardDrive, Users, Webhook, CreditCard, Shield, Monitor, MapPin
} from 'lucide-react';
import { useStore } from '../store';

const TABS = [
    { id: 'general', label: 'General', icon: Settings2 },
    { id: 'ai', label: 'AI / Detection', icon: Brain },
    { id: 'camera', label: 'Camera', icon: Camera },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'storage', label: 'Storage', icon: HardDrive },
    { id: 'users', label: 'Users & Roles', icon: Users },
    { id: 'api', label: 'API / Integrations', icon: Webhook },
    { id: 'billing', label: 'Billing / License', icon: CreditCard },
    { id: 'security', label: 'Security', icon: Shield },
    { id: 'system', label: 'System', icon: Monitor },
    { id: 'zones', label: 'Zone Editor Settings', icon: MapPin },
];

export default function Settings() {
    const setPlatformName = useStore(s => s.setPlatformName);
    const setLogoUrl = useStore(s => s.setLogoUrl);

    const [activeTab, setActiveTab] = useState('general');

    // ---------- General ----------
    const [general, setGeneral] = useState({
        platform_name: 'RADA AI',
        company_name: '',
        timezone: 'UTC',
        date_format: 'YYYY-MM-DD',
        language: 'en',
        theme: 'dark',
        region: 'auto',
        logo_url: '',
    });

    // ---------- AI / Detection ----------
    const [ai, setAi] = useState({
        confidence_threshold: 0.4,
        iou_threshold: 0.5,
        model: 'yolov8m.pt',
        custom_model_path: '',
        fps_limit: 30,
        tracking: true,
        reid: false,
        classes: {
            person: true, vehicle: true, face: false, crowd: false,
            intrusion: false, loitering: false, fire_smoke: false,
            ppe: false, weapon: false, plate: false,
        },
    });

    // ---------- Camera defaults ----------
    const [cameraDefaults, setCameraDefaults] = useState({
        resolution: '1280x720',
        fps: 15,
        auto_reconnect: true,
        recording: false,
        storage_days: 7,
        snapshot_interval: 300,
    });

    // ---------- Notifications ----------
    const [notifications, setNotifications] = useState({
        email: false, sms: false, whatsapp: false, webhook_url: '',
        slack_webhook: '', sound: false, desktop_push: false,
        severity_filter: ['high', 'critical'],
    });

    // ---------- Storage ----------
    const [storage, setStorage] = useState({
        provider: 'local',
        max_usage_gb: 100,
        auto_delete_days: 30,
        backup: false,
    });

    // ---------- Users & Roles ----------
    const [users, setUsers] = useState([
        { id: 1, name: 'Admin User', role: 'super_admin' },
    ]);

    // ---------- API / Integrations ----------
    const [api, setApi] = useState({
        api_key: '••••••••••••••••', webhook_enabled: false, erp_integration: false,
        crm_integration: false, mqtt_enabled: false, onvif_discovery: false,
    });

    // ---------- Billing / License ----------
    const [billing] = useState({
        plan: 'Enterprise',
        cameras_allowed: 16,
        ai_models: 5,
        usage_cameras: 4,
    });

    // ---------- Security ----------
    const [security, setSecurity] = useState({
        two_factor: false,
        session_timeout_minutes: 30,
        ip_whitelist: '',
    });

    // ---------- System ----------
    const [system] = useState({
        cpu: '23%',
        ram: '65%',
        gpu: '2.1 GB / 8 GB',
        disk: '45%',
        uptime: '4h 23m',
        active_streams: 2,
        inference_latency: '48 ms',
    });

    // ---------- Zone Editor Settings ----------
    const [zoneSettings, setZoneSettings] = useState({
        draw_polygons: true, intrusion_zones: true, line_crossing: false,
        loitering_zones: true, counting_line: true,
    });

    // ---------- Logo upload ----------
    const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const formData = new FormData();
        formData.append('file', file);
        try {
            const res = await fetch('/api/settings/upload-logo', { method: 'POST', body: formData });
            const data = await res.json();
            setGeneral({ ...general, logo_url: data.logo_url });
            setLogoUrl(data.logo_url);
        } catch (err) {
            console.error('Logo upload failed', err);
        }
    };

    // ---------- SAVE ----------
    const handleSave = async () => {
        const allSettings = {
            general,
            ai,
            camera_defaults: cameraDefaults,
            notifications,
            storage,
            users,
            api,
            billing,
            security,
            zone_settings: zoneSettings,
        };
        try {
            await fetch('/api/settings', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(allSettings),
            });
            setPlatformName(general.platform_name);
            alert('Settings saved');
        } catch {
            alert('Save failed');
        }
    };

    // ---------- UI Helpers ----------
    const SectionHeader = ({ title }: { title: string }) => (
        <h3 className="text-lg font-semibold text-white border-b border-white/5 pb-2 mb-4">{title}</h3>
    );

    const InputField = ({ label, value, onChange, type = 'text', readOnly = false }: any) => (
        <div>
            <label className="block text-sm text-gray-400 mb-1">{label}</label>
            <input
                type={type}
                value={value}
                onChange={onChange}
                readOnly={readOnly}
                className={`w-full bg-[rgba(255,255,255,0.06)] backdrop-blur-[10px] border border-[rgba(255,255,255,0.06)] rounded px-3 py-2 text-white focus:outline-none focus:border-blue-500 ${readOnly ? 'opacity-60 cursor-not-allowed' : ''}`}
            />
        </div>
    );

    const SelectField = ({ label, value, options, onChange }: any) => (
        <div>
            <label className="block text-sm text-gray-400 mb-1">{label}</label>
            <select
                value={value}
                onChange={onChange}
                className="w-full bg-[rgba(255,255,255,0.06)] backdrop-blur-[10px] border border-[rgba(255,255,255,0.06)] rounded px-3 py-2 text-white focus:outline-none"
            >
                {options.map((opt: string) => (
                    <option key={opt} value={opt} className="bg-gray-900">{opt}</option>
                ))}
            </select>
        </div>
    );

    const SliderField = ({ label, value, min, max, step, onChange }: any) => (
        <div>
            <label className="block text-sm text-gray-400 mb-1">{label}: {value}</label>
            <input
                type="range"
                min={min}
                max={max}
                step={step}
                value={value}
                onChange={e => onChange(parseFloat(e.target.value))}
                className="w-full h-2 bg-[rgba(255,255,255,0.06)] backdrop-blur-[10px] rounded-lg appearance-none cursor-pointer accent-blue-500"
            />
        </div>
    );

    const ToggleField = ({ label, enabled, onChange }: any) => (
        <label className="flex items-center justify-between py-1 cursor-pointer">
            <span className="text-sm text-gray-300">{label}</span>
            <input
                type="checkbox"
                checked={enabled}
                onChange={e => onChange(e.target.checked)}
                className="w-5 h-5 rounded bg-[rgba(255,255,255,0.06)] backdrop-blur-[10px] border-[rgba(255,255,255,0.06)] accent-blue-500"
            />
        </label>
    );

    const StatusItem = ({ label, value }: any) => (
        <div className="bg-[rgba(255,255,255,0.03)] backdrop-blur-[10px] border border-[rgba(255,255,255,0.06)] p-3 rounded flex justify-between">
            <span className="text-gray-400 text-sm">{label}</span>
            <span className="text-white font-mono">{value}</span>
        </div>
    );

    return (
        <div className="space-y-6">
            <h2 className="text-2xl font-bold text-white">Settings</h2>

            {/* Tab bar */}
            <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
                {TABS.map(tab => {
                    const Icon = tab.icon;
                    return (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${activeTab === tab.id
                                    ? 'bg-blue-500 text-white'
                                    : 'bg-[rgba(255,255,255,0.03)] backdrop-blur-[10px] border border-[rgba(255,255,255,0.06)] text-gray-400 hover:bg-white/10 hover:text-white'
                                }`}
                        >
                            <Icon size={16} />
                            {tab.label}
                        </button>
                    );
                })}
            </div>

            {/* Content area */}
            <div className="bg-[rgba(255,255,255,0.03)] backdrop-blur-[10px] border border-[rgba(255,255,255,0.06)] rounded-xl p-6 max-w-4xl">
                {/* GENERAL */}
                {activeTab === 'general' && (
                    <div className="space-y-6">
                        <SectionHeader title="Platform Configuration" />
                        <InputField label="Platform Name" value={general.platform_name} onChange={e => setGeneral({ ...general, platform_name: e.target.value })} />
                        <InputField label="Company Name" value={general.company_name} onChange={e => setGeneral({ ...general, company_name: e.target.value })} />
                        <InputField label="Timezone" value={general.timezone} onChange={e => setGeneral({ ...general, timezone: e.target.value })} />
                        <SelectField label="Date Format" value={general.date_format} options={['YYYY-MM-DD', 'MM/DD/YYYY', 'DD/MM/YYYY']} onChange={e => setGeneral({ ...general, date_format: e.target.value })} />
                        <SelectField label="Language" value={general.language} options={['en', 'fr', 'es', 'de']} onChange={e => setGeneral({ ...general, language: e.target.value })} />
                        <SelectField label="Theme Mode" value={general.theme} options={['dark', 'light']} onChange={e => setGeneral({ ...general, theme: e.target.value })} />
                        <InputField label="Region / Server Location" value={general.region} onChange={e => setGeneral({ ...general, region: e.target.value })} />
                        <div>
                            <label className="block text-sm text-gray-400 mb-1">Logo</label>
                            <input type="file" onChange={handleLogoUpload} className="text-sm text-gray-300 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:bg-blue-500 file:text-white hover:file:bg-blue-600" />
                            {general.logo_url && <img src={general.logo_url} alt="Logo preview" className="mt-2 h-10 rounded" />}
                        </div>
                    </div>
                )}

                {/* AI / DETECTION */}
                {activeTab === 'ai' && (
                    <div className="space-y-6">
                        <SectionHeader title="AI Configuration" />
                        <SliderField label="Confidence Threshold" value={ai.confidence_threshold} min={0.1} max={0.95} step={0.05} onChange={v => setAi({ ...ai, confidence_threshold: v })} />
                        <SliderField label="IOU Threshold" value={ai.iou_threshold} min={0.1} max={0.95} step={0.05} onChange={v => setAi({ ...ai, iou_threshold: v })} />
                        <SelectField label="Model" value={ai.model} options={['yolov8n.pt', 'yolov8s.pt', 'yolov8m.pt', 'yolov8l.pt', 'yolov8x.pt', 'custom']} onChange={e => setAi({ ...ai, model: e.target.value })} />
                        {ai.model === 'custom' && <InputField label="Custom Model Path" value={ai.custom_model_path} onChange={e => setAi({ ...ai, custom_model_path: e.target.value })} />}
                        <SliderField label="Detection FPS Limit" value={ai.fps_limit} min={1} max={60} step={1} onChange={v => setAi({ ...ai, fps_limit: v })} />
                        <ToggleField label="Tracking" enabled={ai.tracking} onChange={v => setAi({ ...ai, tracking: v })} />
                        <ToggleField label="Re-identification (ReID)" enabled={ai.reid} onChange={v => setAi({ ...ai, reid: v })} />
                        <h4 className="text-sm font-semibold text-white mt-2">Detection Classes</h4>
                        <div className="grid grid-cols-2 gap-2">
                            {Object.entries(ai.classes).map(([key, val]) => (
                                <ToggleField key={key} label={key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())} enabled={val} onChange={v => setAi({ ...ai, classes: { ...ai.classes, [key]: v } })} />
                            ))}
                        </div>
                    </div>
                )}

                {/* CAMERA */}
                {activeTab === 'camera' && (
                    <div className="space-y-6">
                        <SectionHeader title="Global Camera Defaults" />
                        <SelectField label="Default Resolution" value={cameraDefaults.resolution} options={['640x480', '1280x720', '1920x1080']} onChange={e => setCameraDefaults({ ...cameraDefaults, resolution: e.target.value })} />
                        <SliderField label="Default FPS" value={cameraDefaults.fps} min={1} max={30} step={1} onChange={v => setCameraDefaults({ ...cameraDefaults, fps: v })} />
                        <ToggleField label="Auto Reconnect" enabled={cameraDefaults.auto_reconnect} onChange={v => setCameraDefaults({ ...cameraDefaults, auto_reconnect: v })} />
                        <ToggleField label="Recording (by default)" enabled={cameraDefaults.recording} onChange={v => setCameraDefaults({ ...cameraDefaults, recording: v })} />
                        <InputField label="Storage Duration (days)" type="number" value={cameraDefaults.storage_days} onChange={e => setCameraDefaults({ ...cameraDefaults, storage_days: parseInt(e.target.value) })} />
                        <InputField label="Snapshot Interval (seconds)" type="number" value={cameraDefaults.snapshot_interval} onChange={e => setCameraDefaults({ ...cameraDefaults, snapshot_interval: parseInt(e.target.value) })} />
                    </div>
                )}

                {/* NOTIFICATIONS */}
                {activeTab === 'notifications' && (
                    <div className="space-y-6">
                        <SectionHeader title="Alert Notifications" />
                        <ToggleField label="Email Notifications" enabled={notifications.email} onChange={v => setNotifications({ ...notifications, email: v })} />
                        <ToggleField label="SMS Notifications" enabled={notifications.sms} onChange={v => setNotifications({ ...notifications, sms: v })} />
                        <ToggleField label="WhatsApp Notifications" enabled={notifications.whatsapp} onChange={v => setNotifications({ ...notifications, whatsapp: v })} />
                        <InputField label="Webhook URL" value={notifications.webhook_url} onChange={e => setNotifications({ ...notifications, webhook_url: e.target.value })} />
                        <InputField label="Slack / Discord Webhook" value={notifications.slack_webhook} onChange={e => setNotifications({ ...notifications, slack_webhook: e.target.value })} />
                        <ToggleField label="Sound Alerts" enabled={notifications.sound} onChange={v => setNotifications({ ...notifications, sound: v })} />
                        <ToggleField label="Desktop Push Notifications" enabled={notifications.desktop_push} onChange={v => setNotifications({ ...notifications, desktop_push: v })} />
                        <h4 className="text-sm font-semibold text-white mt-2">Severity Filters</h4>
                        <div className="flex flex-wrap gap-2">
                            {['low', 'medium', 'high', 'critical'].map(s => (
                                <button
                                    key={s}
                                    onClick={() => {
                                        const current = notifications.severity_filter.includes(s)
                                            ? notifications.severity_filter.filter(x => x !== s)
                                            : [...notifications.severity_filter, s];
                                        setNotifications({ ...notifications, severity_filter: current });
                                    }}
                                    className={`px-3 py-1 rounded-full text-xs font-medium ${notifications.severity_filter.includes(s)
                                            ? 'bg-blue-500 text-white'
                                            : 'bg-[rgba(255,255,255,0.06)] backdrop-blur-[10px] text-gray-400'
                                        }`}
                                >
                                    {s.toUpperCase()}
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                {/* STORAGE */}
                {activeTab === 'storage' && (
                    <div className="space-y-6">
                        <SectionHeader title="Recording Storage" />
                        <SelectField label="Storage Provider" value={storage.provider} options={['local', 's3', 'gcs', 'azure']} onChange={e => setStorage({ ...storage, provider: e.target.value })} />
                        <InputField label="Max Storage (GB)" type="number" value={storage.max_usage_gb} onChange={e => setStorage({ ...storage, max_usage_gb: parseInt(e.target.value) })} />
                        <InputField label="Auto Delete After (days)" type="number" value={storage.auto_delete_days} onChange={e => setStorage({ ...storage, auto_delete_days: parseInt(e.target.value) })} />
                        <ToggleField label="Backup Recordings" enabled={storage.backup} onChange={v => setStorage({ ...storage, backup: v })} />
                    </div>
                )}

                {/* USERS & ROLES */}
                {activeTab === 'users' && (
                    <div className="space-y-6">
                        <SectionHeader title="User Management" />
                        <ul className="space-y-2">
                            {users.map(u => (
                                <li key={u.id} className="flex justify-between items-center p-3 bg-[rgba(255,255,255,0.03)] backdrop-blur-[10px] border border-[rgba(255,255,255,0.06)] rounded">
                                    <span className="text-white">{u.name}</span>
                                    <span className="text-xs bg-blue-500/20 text-blue-400 px-2 py-0.5 rounded">{u.role}</span>
                                    <button className="text-red-400 text-sm" onClick={() => setUsers(users.filter(x => x.id !== u.id))}>Remove</button>
                                </li>
                            ))}
                        </ul>
                        <button onClick={() => setUsers([...users, { id: Date.now(), name: 'New User', role: 'viewer' }])} className="bg-green-500 text-white px-4 py-2 rounded">Add User</button>
                    </div>
                )}

                {/* API / INTEGRATIONS */}
                {activeTab === 'api' && (
                    <div className="space-y-6">
                        <SectionHeader title="Integrations" />
                        <InputField label="API Key" value={api.api_key} readOnly />
                        <ToggleField label="Webhooks" enabled={api.webhook_enabled} onChange={v => setApi({ ...api, webhook_enabled: v })} />
                        <ToggleField label="ERP Integration" enabled={api.erp_integration} onChange={v => setApi({ ...api, erp_integration: v })} />
                        <ToggleField label="CRM Integration" enabled={api.crm_integration} onChange={v => setApi({ ...api, crm_integration: v })} />
                        <ToggleField label="MQTT / IoT" enabled={api.mqtt_enabled} onChange={v => setApi({ ...api, mqtt_enabled: v })} />
                        <ToggleField label="ONVIF Discovery" enabled={api.onvif_discovery} onChange={v => setApi({ ...api, onvif_discovery: v })} />
                    </div>
                )}

                {/* BILLING / LICENSE */}
                {activeTab === 'billing' && (
                    <div className="space-y-6">
                        <SectionHeader title="License & Usage" />
                        <div className="grid grid-cols-2 gap-4">
                            <div className="bg-[rgba(255,255,255,0.03)] backdrop-blur-[10px] border border-[rgba(255,255,255,0.06)] p-3 rounded">
                                <p className="text-gray-400 text-sm">Current Plan</p>
                                <p className="text-white font-bold">{billing.plan}</p>
                            </div>
                            <div className="bg-[rgba(255,255,255,0.03)] backdrop-blur-[10px] border border-[rgba(255,255,255,0.06)] p-3 rounded">
                                <p className="text-gray-400 text-sm">Cameras</p>
                                <p className="text-white font-bold">{billing.usage_cameras} / {billing.cameras_allowed}</p>
                            </div>
                            <div className="bg-[rgba(255,255,255,0.03)] backdrop-blur-[10px] border border-[rgba(255,255,255,0.06)] p-3 rounded">
                                <p className="text-gray-400 text-sm">AI Models</p>
                                <p className="text-white font-bold">{billing.ai_models} allowed</p>
                            </div>
                        </div>
                        <button className="bg-blue-500 text-white px-4 py-2 rounded">Upgrade Plan</button>
                    </div>
                )}

                {/* SECURITY */}
                {activeTab === 'security' && (
                    <div className="space-y-6">
                        <SectionHeader title="Security" />
                        <ToggleField label="Two-Factor Authentication (2FA)" enabled={security.two_factor} onChange={v => setSecurity({ ...security, two_factor: v })} />
                        <InputField label="Session Timeout (minutes)" type="number" value={security.session_timeout_minutes} onChange={e => setSecurity({ ...security, session_timeout_minutes: parseInt(e.target.value) })} />
                        <InputField label="IP Whitelist (comma separated)" value={security.ip_whitelist} onChange={e => setSecurity({ ...security, ip_whitelist: e.target.value })} />
                        <button className="text-blue-400 underline text-sm">View Login History</button>
                    </div>
                )}

                {/* SYSTEM */}
                {activeTab === 'system' && (
                    <div className="space-y-6">
                        <SectionHeader title="System Status" />
                        <div className="grid grid-cols-2 gap-4">
                            <StatusItem label="CPU" value={system.cpu} />
                            <StatusItem label="RAM" value={system.ram} />
                            <StatusItem label="GPU Memory" value={system.gpu} />
                            <StatusItem label="Disk Usage" value={system.disk} />
                            <StatusItem label="Uptime" value={system.uptime} />
                            <StatusItem label="Active Streams" value={system.active_streams} />
                            <StatusItem label="Inference Latency" value={system.inference_latency} />
                        </div>
                    </div>
                )}

                {/* ZONE EDITOR SETTINGS */}
                {activeTab === 'zones' && (
                    <div className="space-y-6">
                        <SectionHeader title="Zone Editor Defaults" />
                        <ToggleField label="Allow Polygon Drawing" enabled={zoneSettings.draw_polygons} onChange={v => setZoneSettings({ ...zoneSettings, draw_polygons: v })} />
                        <ToggleField label="Intrusion Zones" enabled={zoneSettings.intrusion_zones} onChange={v => setZoneSettings({ ...zoneSettings, intrusion_zones: v })} />
                        <ToggleField label="Line Crossing" enabled={zoneSettings.line_crossing} onChange={v => setZoneSettings({ ...zoneSettings, line_crossing: v })} />
                        <ToggleField label="Loitering Zones" enabled={zoneSettings.loitering_zones} onChange={v => setZoneSettings({ ...zoneSettings, loitering_zones: v })} />
                        <ToggleField label="Counting Line" enabled={zoneSettings.counting_line} onChange={v => setZoneSettings({ ...zoneSettings, counting_line: v })} />
                    </div>
                )}

                {/* Save button */}
                <div className="mt-8 pt-6 border-t border-white/5">
                    <button onClick={handleSave} className="bg-blue-500 hover:bg-blue-600 text-white px-6 py-2 rounded-lg font-semibold">
                        Save All Settings
                    </button>
                </div>
            </div>
        </div>
    );
}