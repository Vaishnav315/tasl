import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Tabs, router } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import { useAppStore } from '../../store/appStore';
import { API } from '../../services/api';
import { Colors } from '../../constants/Colors';

// SSE connection for real-time alerts
function useAlertSSE() {
  const addAlert    = useAppStore((s) => s.addAlert);
  const updateAlert = useAppStore((s) => s.updateAlert);
  const dismissAlert = useAppStore((s) => s.dismissAlert);
  const clearAlerts  = useAppStore((s) => s.clearAlerts);
  const backendUrl   = useAppStore((s) => s.backendUrl);
  const token        = useAppStore((s) => s.token);
  const setToast     = useAppStore((s) => s.setToastAlert);

  useEffect(() => {
    if (!token) return;
    let es: any;
    const connect = () => {
      try {
        const url = `${backendUrl}/api/alerts/stream`;
        // Use XMLHttpRequest-based SSE fallback for React Native
        es = new EventSourcePolyfill(url, token, (data: any) => {
          if (data.type === 'CLEAR_ALL')  { clearAlerts(); return; }
          if (data.type === 'DISMISS')    { dismissAlert(data.id); return; }
          if (data.is_update)             { updateAlert(data); if (data.vlm_status === 'VERIFIED') setToast(data); return; }
          addAlert(data);
        });
      } catch (e) {}
    };
    connect();
    return () => { if (es?.close) es.close(); };
  }, [token, backendUrl]);
}

// Lightweight SSE polyfill using fetch + ReadableStream (no native EventSource in RN)
class EventSourcePolyfill {
  private controller: AbortController;
  constructor(url: string, token: string, onMessage: (d: any) => void) {
    this.controller = new AbortController();
    this.run(url, token, onMessage);
  }
  private async run(url: string, token: string, onMessage: (d: any) => void) {
    try {
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
        signal: this.controller.signal,
      });
      const reader = res.body?.getReader();
      if (!reader) return;
      const dec = new TextDecoder();
      let buf = '';
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const parts = buf.split('\n\n');
        buf = parts.pop() || '';
        for (const part of parts) {
          const line = part.startsWith('data: ') ? part.slice(6) : part;
          try { onMessage(JSON.parse(line.trim())); } catch {}
        }
      }
    } catch {}
  }
  close() { this.controller.abort(); }
}

function TabIcon({ focused, icon, label, badge }: any) {
  return (
    <View style={tabStyles.iconWrap}>
      <Text style={[tabStyles.icon, focused && tabStyles.iconActive]}>{icon}</Text>
      <Text style={[tabStyles.label, focused && tabStyles.labelActive]}>{label}</Text>
      {badge > 0 && (
        <View style={tabStyles.badge}>
          <Text style={tabStyles.badgeText}>{badge > 99 ? '99+' : badge}</Text>
        </View>
      )}
    </View>
  );
}

export default function AppLayout() {
  const token       = useAppStore((s) => s.token);
  const unreadCount = useAppStore((s) => s.unreadCount);
  const toastAlert  = useAppStore((s) => s.toastAlert);
  const setToast    = useAppStore((s) => s.setToastAlert);

  useAlertSSE();

  useEffect(() => {
    (async () => {
      const stored = await SecureStore.getItemAsync('auth_token');
      if (!stored) { router.replace('/(auth)/login'); }
    })();
  }, []);

  return (
    <>
      <Tabs
        screenOptions={{
          headerStyle: { backgroundColor: Colors.card },
          headerTintColor: Colors.textPrimary,
          headerTitleStyle: { fontWeight: '800', letterSpacing: 1, fontSize: 13 },
          headerShadowVisible: false,
          tabBarStyle: { backgroundColor: Colors.card, borderTopColor: Colors.border, height: 64 },
          tabBarShowLabel: false,
        }}
      >
        <Tabs.Screen
          name="dashboard"
          options={{
            title: 'LIVE DASHBOARD',
            tabBarIcon: ({ focused }) => <TabIcon focused={focused} icon="🗺" label="MAP" />,
          }}
        />
        <Tabs.Screen
          name="analytics"
          options={{
            title: 'AI ANALYTICS',
            tabBarIcon: ({ focused }) => <TabIcon focused={focused} icon="📊" label="AI" />,
          }}
        />
        <Tabs.Screen
          name="alerts"
          options={{
            title: 'ALERT CENTER',
            tabBarIcon: ({ focused }) => (
              <TabIcon focused={focused} icon="🔔" label="ALERTS" badge={unreadCount} />
            ),
          }}
        />
        <Tabs.Screen
          name="history"
          options={{
            title: 'EVENT HISTORY',
            tabBarIcon: ({ focused }) => <TabIcon focused={focused} icon="📋" label="HISTORY" />,
          }}
        />
        <Tabs.Screen
          name="settings"
          options={{
            title: 'SETTINGS',
            tabBarIcon: ({ focused }) => <TabIcon focused={focused} icon="⚙" label="SETTINGS" />,
          }}
        />
      </Tabs>

      {/* Toast Notification */}
      {toastAlert && (
        <View style={toastStyles.toast}>
          <View style={toastStyles.toastLeft} />
          <View style={toastStyles.toastContent}>
            <Text style={toastStyles.toastTitle}>🔔 VLM VERIFIED ALERT</Text>
            <Text style={toastStyles.toastType}>{toastAlert.type || 'Security Event'}</Text>
            {toastAlert.vlm_description ? (
              <Text style={toastStyles.toastDesc} numberOfLines={2}>{toastAlert.vlm_description}</Text>
            ) : null}
          </View>
          <TouchableOpacity style={toastStyles.toastClose} onPress={() => setToast(null)}>
            <Text style={toastStyles.toastCloseText}>✕</Text>
          </TouchableOpacity>
        </View>
      )}
    </>
  );
}

const tabStyles = StyleSheet.create({
  iconWrap: { alignItems: 'center', justifyContent: 'center', gap: 2, position: 'relative', paddingTop: 4 },
  icon: { fontSize: 22, opacity: 0.5 },
  iconActive: { opacity: 1 },
  label: { fontSize: 9, fontWeight: '800', color: Colors.textMuted, letterSpacing: 0.5 },
  labelActive: { color: Colors.accent },
  badge: {
    position: 'absolute', top: 0, right: -8,
    backgroundColor: Colors.danger, borderRadius: 8,
    minWidth: 16, height: 16, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3,
  },
  badgeText: { fontSize: 9, fontWeight: '900', color: '#FFF' },
});

const toastStyles = StyleSheet.create({
  toast: {
    position: 'absolute', bottom: 80, left: 12, right: 12,
    backgroundColor: '#0D1526', borderWidth: 1, borderColor: Colors.border,
    flexDirection: 'row', alignItems: 'center', overflow: 'hidden',
    shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.5, shadowRadius: 20,
    elevation: 20,
  },
  toastLeft: { width: 4, alignSelf: 'stretch', backgroundColor: Colors.danger },
  toastContent: { flex: 1, padding: 14, gap: 2 },
  toastTitle: { fontSize: 10, fontWeight: '800', color: Colors.danger, letterSpacing: 1 },
  toastType: { fontSize: 13, fontWeight: '700', color: Colors.textPrimary },
  toastDesc: { fontSize: 11, color: Colors.textSecondary, lineHeight: 15 },
  toastClose: { padding: 14 },
  toastCloseText: { fontSize: 14, color: Colors.textMuted, fontWeight: '700' },
});
