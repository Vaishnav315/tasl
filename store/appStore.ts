import { create } from 'zustand';

export interface Alert {
  id: number;
  timestamp: string;
  camera_id: string;
  camera_name: string;
  type: string;
  severity: string;
  details: string;
  evidence?: string;
  vlm_status?: string;
  vlm_description?: string;
  is_update?: boolean;
}

export interface Stats {
  person_count: number;
  global_gate_in: number;
  global_gate_out: number;
  active_alerts: number;
  unread_alerts: number;
  cameras: any[];
}

interface AppState {
  // Auth
  token: string | null;
  username: string | null;
  backendUrl: string;

  // Data
  stats: Stats;
  alertLogs: Alert[];
  systemLogs: any[];
  vlmLogs: any[];
  gateEvents: any[];
  unreadCount: number;

  // UI
  isBackendOffline: boolean;
  toastAlert: Alert | null;

  // Actions
  setToken: (token: string | null) => void;
  setUsername: (u: string | null) => void;
  setBackendUrl: (url: string) => void;
  setStats: (s: Stats) => void;
  setAlertLogs: (logs: Alert[]) => void;
  setSystemLogs: (logs: any[]) => void;
  setVlmLogs: (logs: any[]) => void;
  setGateEvents: (events: any[]) => void;
  setUnreadCount: (n: number) => void;
  setIsBackendOffline: (v: boolean) => void;
  setToastAlert: (a: Alert | null) => void;

  // SSE Alert Actions
  addAlert: (a: Alert) => void;
  dismissAlert: (id: number) => void;
  updateAlert: (a: Partial<Alert> & { id: number }) => void;
  clearAlerts: () => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  token: null,
  username: null,
  backendUrl: 'http://10.0.2.2:5000',

  stats: {
    person_count: 0,
    global_gate_in: 0,
    global_gate_out: 0,
    active_alerts: 0,
    unread_alerts: 0,
    cameras: [],
  },
  alertLogs: [],
  systemLogs: [],
  vlmLogs: [],
  gateEvents: [],
  unreadCount: 0,
  isBackendOffline: false,
  toastAlert: null,

  setToken: (token) => set({ token }),
  setUsername: (username) => set({ username }),
  setBackendUrl: (backendUrl) => set({ backendUrl }),
  setStats: (stats) => set({ stats }),
  setAlertLogs: (alertLogs) => set({ alertLogs }),
  setSystemLogs: (systemLogs) => set({ systemLogs }),
  setVlmLogs: (vlmLogs) => set({ vlmLogs }),
  setGateEvents: (gateEvents) => set({ gateEvents }),
  setUnreadCount: (unreadCount) => set({ unreadCount }),
  setIsBackendOffline: (isBackendOffline) => set({ isBackendOffline }),
  setToastAlert: (toastAlert) => set({ toastAlert }),

  addAlert: (a) =>
    set((s) => ({
      alertLogs: [a, ...s.alertLogs].slice(0, 200),
      unreadCount: s.unreadCount + 1,
    })),

  dismissAlert: (id) =>
    set((s) => ({ alertLogs: s.alertLogs.filter((l) => l.id !== id) })),

  updateAlert: (partial) =>
    set((s) => ({
      alertLogs: s.alertLogs.map((l) =>
        l.id === partial.id ? { ...l, ...partial } : l
      ),
    })),

  clearAlerts: () => set({ alertLogs: [], unreadCount: 0 }),
}));
