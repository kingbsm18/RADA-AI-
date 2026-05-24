export interface Stats {
  total_visitors: number;
  total_transactions: number;
  conversion_rate: number;
  cameras: Record<string, any>;
  alerts: string[];
  hourly_visitors: number[];
  cpu_percent: number;
}

export async function fetchStats(): Promise<Stats> {
  const res = await fetch('/api/stats');
  return res.json();
}
export async function fetchAlerts(): Promise<string[]> {
  const res = await fetch('/api/alerts');
  return res.json();
}
export async function fetchHourly(): Promise<any> {
  const res = await fetch('/api/hourly');
  return res.json();
}
export async function fetchCameras(): Promise<number[]> {
  const res = await fetch('/api/cameras');
  const data = await res.json();
  return data.cameras;
}
export async function fetchCameraConfigs(): Promise<any[]> {
  const res = await fetch('/api/cameras/config');
  return res.json();
}
export async function addCamera(cam: any) {
  const res = await fetch('/api/cameras/config', {
    method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify(cam)
  });
  return res.json();
}
export async function deleteCamera(id: number) {
  await fetch(`/api/cameras/config/${id}`, { method: 'DELETE' });
}
export async function fetchSettings() {
  const res = await fetch('/api/settings');
  return res.json();
}
export async function updateSettings(settings: any) {
  await fetch('/api/settings', { method: 'PUT', headers: {'Content-Type':'application/json'}, body: JSON.stringify(settings) });
}