import * as SecureStore from 'expo-secure-store';

export const DEFAULT_BACKEND = 'http://10.0.2.2:5000'; // Android emulator localhost

async function getToken(): Promise<string | null> {
  return SecureStore.getItemAsync('auth_token');
}

async function request<T>(
  path: string,
  method: 'GET' | 'POST' | 'DELETE' | 'PUT' = 'GET',
  body?: object,
  backendUrl?: string
): Promise<T> {
  const base = backendUrl || (await SecureStore.getItemAsync('backend_url')) || DEFAULT_BACKEND;
  const token = await getToken();
  const headers: HeadersInit = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${base}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(err || `HTTP ${res.status}`);
  }

  const ct = res.headers.get('content-type') || '';
  if (ct.includes('application/json')) return res.json();
  return res.text() as any;
}

// ── Auth ──────────────────────────────────────────────────────────
export const API = {
  login: (username: string, password: string) =>
    request<{ access_token: string; token_type: string }>(
      '/api/login',
      'POST',
      { username, password }
    ),

  signup: (username: string, email: string, password: string) =>
    request<{ message: string }>('/api/signup', 'POST', { username, email, password }),

  me: () => request<{ username: string; email: string }>('/api/me'),

  // ── Stats ────────────────────────────────────────────────────────
  stats: () =>
    request<{
      person_count: number;
      global_gate_in: number;
      global_gate_out: number;
      active_alerts: number;
      unread_alerts: number;
      cameras: any[];
    }>('/api/stats'),

  // ── Logs ─────────────────────────────────────────────────────────
  alertLogs: () => request<any[]>('/api/alert_logs'),
  vlmLogs: () => request<any[]>('/api/vlm_logs'),
  systemLogs: () => request<any[]>('/api/logs'),
  gateEvents: () => request<any[]>('/api/gate_events'),

  // ── Alert Actions ────────────────────────────────────────────────
  dismissAlert: (id: number) => request(`/api/alert_logs/${id}`, 'DELETE'),
  verifyAlert: (id: number) => request(`/api/alert_logs/${id}/verify`, 'POST'),
  clearAlerts: () => request('/api/alert_logs/clear', 'POST'),
  clearVlmLogs: () => request('/api/vlm_logs/clear', 'POST'),
  clearSystemLogs: () => request('/api/logs/clear', 'POST'),
  clearGateEvents: () => request('/api/gate_events/clear', 'POST'),
  unreadCount: () => request<{ count: number }>('/api/alerts/unread'),

  // ── AI Analytics ─────────────────────────────────────────────────
  startAI: (modules: string[], cameras: string[]) =>
    request('/api/ai_analytics/start', 'POST', { modules, cameras }),
  stopAI: (cameras: string[]) =>
    request('/api/ai_analytics/stop', 'POST', { cameras }),

  // ── Tracking ─────────────────────────────────────────────────────
  trackOn: (id: string) => request(`/api/map_tracking/${id}/on`, 'POST'),
  trackOff: (id: string) => request(`/api/map_tracking/${id}/off`, 'POST'),

  // ── Config ───────────────────────────────────────────────────────
  cameraConfig: () => request<any>('/api/cameras'),

  // ── Camera feed URL builder ──────────────────────────────────────
  feedUrl: async (cameraId: string, detect: boolean, backendUrl?: string) => {
    const base = backendUrl || (await SecureStore.getItemAsync('backend_url')) || DEFAULT_BACKEND;
    const token = await getToken();
    return `${base}/video_feed/${cameraId}?detect=${detect}&token=${token || ''}`;
  },
};
