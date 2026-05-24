// frontend/src/store.ts
import { create } from 'zustand';
import { fetchStats, fetchAlerts, fetchCameras, Stats } from './api';

interface AppState {
  stats: Stats | null;
  alerts: string[];
  cameraIds: number[];
  loading: boolean;
  platformName: string;
  logoUrl: string;
  fetchAll: () => Promise<void>;
  fetchSettings: () => Promise<void>;
  setPlatformName: (name: string) => void;
  setLogoUrl: (url: string) => void;
}

export const useStore = create<AppState>((set) => ({
  stats: null,
  alerts: [],
  cameraIds: [],
  loading: false,
  platformName: 'RADA AI',
  logoUrl: '',

  fetchAll: async () => {
    try {
      const [stats, alerts, cameras] = await Promise.all([
        fetchStats(),
        fetchAlerts(),
        fetchCameras()
      ]);
      set({ stats, alerts, cameraIds: cameras, loading: false });
    } catch (e) {
      set({ loading: false });
    }
  },

  fetchSettings: async () => {
    try {
      const res = await fetch('/api/settings');
      const data = await res.json();
      set({
        platformName: data.general?.platform_name || 'RADA AI',
        logoUrl: data.general?.logo_url || '',
      });
    } catch (e) {
      console.error('Failed to load settings', e);
    }
  },

  setPlatformName: (name) => set({ platformName: name }),
  setLogoUrl: (url) => set({ logoUrl: url }),
}));