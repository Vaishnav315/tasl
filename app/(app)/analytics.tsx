import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  FlatList, Image, Modal, Dimensions, RefreshControl,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useAppStore } from '../../store/appStore';
import { API } from '../../services/api';
import { Colors } from '../../constants/Colors';

const { width } = Dimensions.get('window');
const FEED_W = (width - 32 - 8) / 2;
const FEED_H = FEED_W * 0.6;

const MODULES = [
  { id: 'people_counting',    label: '👥 People Count',  desc: 'Count persons per zone' },
  { id: 'fall_detection',     label: '⚠️ Fall Detection', desc: 'Detect slip & fall events' },
  { id: 'zone_intrusion',     label: '🚧 Zone Intrusion', desc: 'Perimeter breach alerts' },
  { id: 'crowd_analysis',     label: '🔴 Crowd Analysis', desc: 'Crowd density monitoring' },
  { id: 'perimeter_climb',    label: '🧗 Perimeter Climb',desc: 'Fence climbing detection' },
  { id: 'spatial_anomaly',    label: '🔍 Spatial Anomaly',desc: 'Unusual behavior detection' },
  { id: 'gate_counting',      label: '🚪 Gate Counting',  desc: 'Entry/exit line counting' },
];

const CAMERAS = [
  { id: '27', name: 'P2 CAM 1' },
  { id: '33', name: 'P3 A16' },
  { id: '35', name: 'P3 B16' },
  { id: '3',  name: 'GATE CAM 3' },
  { id: '28', name: 'P1 Main' },
];

interface FeedCardProps { cam: any; isRunning: boolean; backendUrl: string; token: string | null; onExpand: () => void }
function FeedCard({ cam, isRunning, backendUrl, token, onExpand }: FeedCardProps) {
  const [frameUri, setFrameUri] = useState<string | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (!isRunning) { setFrameUri(null); if (intervalRef.current) clearInterval(intervalRef.current); return; }
    const tick = () => {
      setFrameUri(`${backendUrl}/video_feed/${cam.id}?detect=true&t=${Date.now()}`);
    };
    tick();
    intervalRef.current = setInterval(tick, 150);
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [isRunning, cam.id, backendUrl]);

  return (
    <View style={styles.feedCard}>
      <View style={styles.feedHeader}>
        <View style={[styles.livePill, { backgroundColor: isRunning ? Colors.successDim : Colors.border }]}>
          <View style={[styles.liveDot, { backgroundColor: isRunning ? Colors.success : Colors.textMuted }]} />
          <Text style={[styles.livePillText, { color: isRunning ? Colors.success : Colors.textMuted }]}>
            {isRunning ? 'LIVE' : 'OFF'}
          </Text>
        </View>
        <Text style={styles.feedName} numberOfLines={1}>{cam.name}</Text>
      </View>
      <TouchableOpacity onPress={onExpand} activeOpacity={0.9}>
        {frameUri && isRunning ? (
          <Image
            source={{ uri: frameUri, headers: token ? { Authorization: `Bearer ${token}` } : {} }}
            style={styles.feedImg}
            resizeMode="cover"
          />
        ) : (
          <View style={[styles.feedImg, styles.feedOff]}>
            <Text style={styles.feedOffIcon}>📷</Text>
            <Text style={styles.feedOffText}>{isRunning ? 'Connecting…' : 'Start AI to view'}</Text>
          </View>
        )}
      </TouchableOpacity>
    </View>
  );
}

export default function AnalyticsScreen() {
  const backendUrl = useAppStore((s) => s.backendUrl);
  const token      = useAppStore((s) => s.token);
  const vlmLogs    = useAppStore((s) => s.vlmLogs);
  const setVlmLogs = useAppStore((s) => s.setVlmLogs);

  const [selectedModules, setSelectedModules] = useState<string[]>(['people_counting']);
  const [selectedCams, setSelectedCams]       = useState<string[]>(['27']);
  const [running, setRunning]                 = useState(false);
  const [loading, setLoading]                 = useState(false);
  const [expandedCam, setExpandedCam]         = useState<any>(null);
  const [expandedUri, setExpandedUri]         = useState<string | null>(null);
  const [refreshing, setRefreshing]           = useState(false);
  const expandInterval = useRef<NodeJS.Timeout | null>(null);

  const loadVlm = async () => {
    try { setVlmLogs(await API.vlmLogs()); } catch {}
  };

  useEffect(() => {
    loadVlm();
    const id = setInterval(loadVlm, 6000);
    return () => clearInterval(id);
  }, []);

  const toggleModule = (id: string) =>
    setSelectedModules(prev => prev.includes(id) ? prev.filter(m => m !== id) : [...prev, id]);

  const toggleCam = (id: string) =>
    setSelectedCams(prev => prev.includes(id) ? prev.filter(c => c !== id) : [...prev, id]);

  const handleStart = async () => {
    if (selectedModules.length === 0 || selectedCams.length === 0) return;
    setLoading(true);
    try {
      await API.startAI(selectedModules, selectedCams);
      setRunning(true);
    } catch {}
    setLoading(false);
  };

  const handleStop = async () => {
    setLoading(true);
    try {
      await API.stopAI(selectedCams);
      setRunning(false);
    } catch {}
    setLoading(false);
  };

  const openExpand = (cam: any) => {
    setExpandedCam(cam);
    const tick = () => setExpandedUri(`${backendUrl}/video_feed/${cam.id}?detect=${running}&t=${Date.now()}`);
    tick();
    expandInterval.current = setInterval(tick, 100);
  };

  const closeExpand = () => {
    setExpandedCam(null);
    setExpandedUri(null);
    if (expandInterval.current) clearInterval(expandInterval.current);
  };

  const onRefresh = async () => { setRefreshing(true); await loadVlm(); setRefreshing(false); };

  const SEV_COLOR: Record<string, string> = {
    CRITICAL: Colors.danger, HIGH: Colors.warning, WARNING: Colors.warning, INFO: Colors.info,
  };

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.accent} />}
    >
      {/* Module Selector */}
      <View style={styles.sectionCard}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>AI MODULES</Text>
          <Text style={styles.sectionSub}>{selectedModules.length} active</Text>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          {MODULES.map(m => {
            const active = selectedModules.includes(m.id);
            return (
              <TouchableOpacity
                key={m.id}
                style={[styles.chip, active && styles.chipActive]}
                onPress={() => toggleModule(m.id)}
              >
                <Text style={[styles.chipText, active && { color: '#FFF' }]}>{m.label}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Camera Selector */}
      <View style={styles.sectionCard}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>CAMERAS</Text>
          <Text style={styles.sectionSub}>{selectedCams.length} selected</Text>
        </View>
        <View style={styles.camChipRow}>
          {CAMERAS.map(c => {
            const active = selectedCams.includes(c.id);
            return (
              <TouchableOpacity
                key={c.id}
                style={[styles.camChip, active && styles.camChipActive]}
                onPress={() => toggleCam(c.id)}
              >
                <Text style={[styles.camChipText, active && { color: Colors.accent }]}>{c.name}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Control Button */}
      <TouchableOpacity onPress={running ? handleStop : handleStart} activeOpacity={0.85} disabled={loading}>
        <LinearGradient
          colors={running ? [Colors.danger, '#DC2626'] : [Colors.accent, Colors.accentHover]}
          style={styles.controlBtn}
        >
          <Text style={styles.controlBtnText}>
            {loading ? '⏳ PROCESSING…' : running ? '■  STOP AI' : '▶  START AI ANALYSIS'}
          </Text>
        </LinearGradient>
      </TouchableOpacity>

      {/* Camera Feeds Grid */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>LIVE FEEDS</Text>
        {running && <View style={styles.runningPill}><Text style={styles.runningPillText}>● RUNNING</Text></View>}
      </View>
      <View style={styles.feedGrid}>
        {CAMERAS.map(cam => (
          <FeedCard
            key={cam.id}
            cam={cam}
            isRunning={running && selectedCams.includes(cam.id)}
            backendUrl={backendUrl}
            token={token}
            onExpand={() => openExpand(cam)}
          />
        ))}
      </View>

      {/* VLM Logs */}
      <View style={styles.sectionCard}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>VLM ANALYSIS LOG</Text>
          <Text style={styles.sectionSub}>{vlmLogs.length} entries</Text>
        </View>
        {vlmLogs.length === 0 ? (
          <View style={styles.vlmEmpty}>
            <Text style={styles.vlmEmptyText}>No VLM logs yet. Start AI to begin analysis.</Text>
          </View>
        ) : vlmLogs.slice(0, 10).map((log, i) => (
          <View key={i} style={[styles.vlmRow, { borderLeftColor: SEV_COLOR[log.severity?.toUpperCase()] || Colors.info }]}>
            <View style={styles.vlmRowTop}>
              <Text style={[styles.vlmSev, { color: SEV_COLOR[log.severity?.toUpperCase()] || Colors.info }]}>
                {log.severity}
              </Text>
              <Text style={styles.vlmCam}>{log.camera_name}</Text>
              <Text style={styles.vlmTs}>{log.timestamp?.split(' ')[1]}</Text>
            </View>
            <Text style={styles.vlmDetails}>{log.details}</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );

  // Full-screen feed modal would go here
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.bg },
  content: { padding: 16, gap: 14, paddingBottom: 32 },
  sectionCard: { backgroundColor: Colors.card, borderWidth: 1, borderColor: Colors.cardBorder, overflow: 'hidden' },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: Colors.border },
  sectionTitle: { fontSize: 11, fontWeight: '900', color: Colors.textMuted, letterSpacing: 2 },
  sectionSub: { fontSize: 10, color: Colors.textMuted },
  chipRow: { padding: 12, gap: 8, flexDirection: 'row' },
  chip: { borderWidth: 1, borderColor: Colors.border, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 2, backgroundColor: Colors.surface },
  chipActive: { backgroundColor: Colors.accent, borderColor: Colors.accent },
  chipText: { fontSize: 11, fontWeight: '700', color: Colors.textMuted },
  camChipRow: { flexDirection: 'row', flexWrap: 'wrap', padding: 12, gap: 8 },
  camChip: { borderWidth: 1, borderColor: Colors.border, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 2 },
  camChipActive: { borderColor: Colors.accent, backgroundColor: Colors.accentDim },
  camChipText: { fontSize: 11, fontWeight: '700', color: Colors.textMuted },
  controlBtn: { paddingVertical: 16, alignItems: 'center' },
  controlBtnText: { fontSize: 13, fontWeight: '900', color: '#FFF', letterSpacing: 1.5 },
  feedGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  feedCard: { width: FEED_W, backgroundColor: Colors.card, borderWidth: 1, borderColor: Colors.cardBorder, overflow: 'hidden' },
  feedHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 8, paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: Colors.border },
  livePill: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 2 },
  liveDot: { width: 5, height: 5, borderRadius: 3 },
  livePillText: { fontSize: 9, fontWeight: '800', letterSpacing: 0.5 },
  feedName: { flex: 1, fontSize: 10, fontWeight: '700', color: Colors.textSecondary },
  feedImg: { width: FEED_W, height: FEED_H },
  feedOff: { alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.surface },
  feedOffIcon: { fontSize: 24, marginBottom: 4 },
  feedOffText: { fontSize: 10, color: Colors.textMuted, textAlign: 'center' },
  runningPill: { backgroundColor: Colors.successDim, paddingHorizontal: 10, paddingVertical: 3, borderRadius: 2 },
  runningPillText: { fontSize: 10, fontWeight: '800', color: Colors.success },
  vlmEmpty: { padding: 16 },
  vlmEmptyText: { fontSize: 12, color: Colors.textMuted, textAlign: 'center' },
  vlmRow: { paddingHorizontal: 14, paddingVertical: 10, borderLeftWidth: 3, borderBottomWidth: 1, borderBottomColor: Colors.border },
  vlmRowTop: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  vlmSev: { fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
  vlmCam: { flex: 1, fontSize: 10, color: Colors.textMuted },
  vlmTs: { fontSize: 10, color: Colors.textMuted, fontFamily: 'monospace' },
  vlmDetails: { fontSize: 12, color: Colors.textSecondary, lineHeight: 17 },
});
