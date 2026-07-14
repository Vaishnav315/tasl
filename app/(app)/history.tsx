import React, { useEffect, useState } from 'react';
import {
  View, Text, FlatList, StyleSheet, TouchableOpacity,
  RefreshControl, ScrollView,
} from 'react-native';
import { useAppStore } from '../../store/appStore';
import { API } from '../../services/api';
import { Colors } from '../../constants/Colors';

const TABS = ['SYSTEM', 'VLM LOGS', 'GATE EVENTS'] as const;
type Tab = typeof TABS[number];

const SEV_COLOR: Record<string, string> = {
  CRITICAL: Colors.danger,
  HIGH:     Colors.warning,
  WARNING:  Colors.warning,
  INFO:     Colors.info,
  ERROR:    Colors.danger,
};

function LogRow({ item, type }: { item: any; type: Tab }) {
  const color = SEV_COLOR[item.severity?.toUpperCase()] || Colors.textMuted;
  const isGate = type === 'GATE EVENTS';
  const isIN = item.event_type === 'IN';

  if (isGate) {
    return (
      <View style={styles.gateRow}>
        <View style={[styles.gateDir, { backgroundColor: isIN ? Colors.successDim : Colors.dangerDim }]}>
          <Text style={[styles.gateDirText, { color: isIN ? Colors.success : Colors.danger }]}>
            {isIN ? '↓ IN' : '↑ OUT'}
          </Text>
        </View>
        <View style={styles.rowInfo}>
          <Text style={styles.rowDetails}>{item.details}</Text>
          <Text style={styles.rowTs}>{item.timestamp}</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.logRow, { borderLeftColor: color }]}>
      <View style={[styles.sevDot, { backgroundColor: color }]} />
      <View style={styles.rowInfo}>
        <View style={styles.rowTopLine}>
          <Text style={[styles.sevLabel, { color }]}>{item.severity || item.type || 'INFO'}</Text>
          <Text style={styles.camLabel}>{item.camera_name || `CAM-${item.camera_id}`}</Text>
        </View>
        <Text style={styles.rowDetails} numberOfLines={2}>{item.details}</Text>
        <Text style={styles.rowTs}>{item.timestamp}</Text>
      </View>
    </View>
  );
}

export default function HistoryScreen() {
  const systemLogs  = useAppStore((s) => s.systemLogs);
  const vlmLogs     = useAppStore((s) => s.vlmLogs);
  const gateEvents  = useAppStore((s) => s.gateEvents);
  const setSystemLogs = useAppStore((s) => s.setSystemLogs);
  const setVlmLogs    = useAppStore((s) => s.setVlmLogs);
  const setGateEvents = useAppStore((s) => s.setGateEvents);

  const [tab, setTab] = useState<Tab>('SYSTEM');
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const [sys, vlm, gate] = await Promise.all([
        API.systemLogs(),
        API.vlmLogs(),
        API.gateEvents(),
      ]);
      setSystemLogs(sys);
      setVlmLogs(vlm);
      setGateEvents(gate);
    } catch {}
  };

  useEffect(() => { load(); }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const handleClear = async () => {
    if (tab === 'SYSTEM')     { setSystemLogs([]);  await API.clearSystemLogs();  }
    if (tab === 'VLM LOGS')   { setVlmLogs([]);     await API.clearVlmLogs();     }
    if (tab === 'GATE EVENTS'){ setGateEvents([]);  await API.clearGateEvents();  }
  };

  const data = tab === 'SYSTEM' ? systemLogs : tab === 'VLM LOGS' ? vlmLogs : gateEvents;

  return (
    <View style={styles.root}>
      {/* Tab Bar */}
      <View style={styles.tabBar}>
        {TABS.map(t => (
          <TouchableOpacity
            key={t}
            style={[styles.tab, tab === t && styles.tabActive]}
            onPress={() => setTab(t)}
          >
            <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>{t}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Actions Bar */}
      <View style={styles.actBar}>
        <Text style={styles.countLabel}>{data.length} records</Text>
        <TouchableOpacity style={styles.clearBtn} onPress={handleClear}>
          <Text style={styles.clearBtnText}>CLEAR</Text>
        </TouchableOpacity>
      </View>

      {/* List */}
      <FlatList
        data={data}
        keyExtractor={(_, i) => String(i)}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.accent} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>📋</Text>
            <Text style={styles.emptyTitle}>NO RECORDS</Text>
            <Text style={styles.emptySub}>Pull down to refresh</Text>
          </View>
        }
        renderItem={({ item }) => <LogRow item={item} type={tab} />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.bg },
  tabBar: { flexDirection: 'row', backgroundColor: Colors.card, borderBottomWidth: 1, borderBottomColor: Colors.border },
  tab: { flex: 1, paddingVertical: 14, alignItems: 'center', borderBottomWidth: 2, borderBottomColor: 'transparent' },
  tabActive: { borderBottomColor: Colors.accent },
  tabText: { fontSize: 10, fontWeight: '800', color: Colors.textMuted, letterSpacing: 1 },
  tabTextActive: { color: Colors.accent },
  actBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingVertical: 10,
    borderBottomWidth: 1, borderBottomColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  countLabel: { fontSize: 11, color: Colors.textMuted, fontFamily: 'monospace' },
  clearBtn: { borderWidth: 1, borderColor: Colors.danger, paddingHorizontal: 12, paddingVertical: 5 },
  clearBtnText: { fontSize: 10, fontWeight: '800', color: Colors.danger },
  listContent: { padding: 12, gap: 6, paddingBottom: 32 },
  logRow: {
    flexDirection: 'row', gap: 12, paddingHorizontal: 12, paddingVertical: 10,
    backgroundColor: Colors.card, borderWidth: 1, borderColor: Colors.cardBorder,
    borderLeftWidth: 3,
  },
  sevDot: { width: 7, height: 7, borderRadius: 4, marginTop: 3, flexShrink: 0 },
  rowInfo: { flex: 1 },
  rowTopLine: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  sevLabel: { fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
  camLabel: { fontSize: 10, color: Colors.textMuted },
  rowDetails: { fontSize: 12, color: Colors.textSecondary, lineHeight: 17 },
  rowTs: { fontSize: 10, color: Colors.textMuted, fontFamily: 'monospace', marginTop: 4 },
  gateRow: {
    flexDirection: 'row', gap: 12, alignItems: 'center',
    backgroundColor: Colors.card, borderWidth: 1, borderColor: Colors.cardBorder,
    padding: 12,
  },
  gateDir: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 2 },
  gateDirText: { fontSize: 12, fontWeight: '800', letterSpacing: 0.5 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 80 },
  emptyIcon: { fontSize: 40, marginBottom: 12 },
  emptyTitle: { fontSize: 15, fontWeight: '900', color: Colors.textPrimary },
  emptySub: { fontSize: 12, color: Colors.textMuted, marginTop: 6 },
});
