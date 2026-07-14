import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  FlatList, ActivityIndicator, RefreshControl, Animated, Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Text as SvgText, Line, Rect, Image as SvgImage } from 'react-native-svg';
import { useAppStore } from '../../store/appStore';
import { API } from '../../services/api';
import { Colors } from '../../constants/Colors';
import * as SecureStore from 'expo-secure-store';

const { width } = Dimensions.get('window');

// Camera layout with blueprint coordinates (percent of 1152x768 blueprint)
const CAMERAS = [
  { id: '27', name: 'P2 C1',       bx: 386, by: 849, area: 'Plant 2' },
  { id: '33', name: 'P3 A16',      bx: 804, by: 346, area: 'Plant 3' },
  { id: '35', name: 'P3 B16',      bx: 898, by: 352, area: 'Plant 3' },
  { id: '3',  name: 'SECURITY IN', bx: 589, by: 955, area: 'Perimeter' },
  { id: '28', name: 'P1 Main',     bx: 250, by: 450, area: 'Plant 1' },
];

const BP_W = 1152;
const BP_H = 768;

function StatCard({ label, value, color, icon }: any) {
  const scale = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    const pulse = Animated.loop(Animated.sequence([
      Animated.timing(scale, { toValue: 1.04, duration: 1500, useNativeDriver: true }),
      Animated.timing(scale, { toValue: 1, duration: 1500, useNativeDriver: true }),
    ]));
    if (color === Colors.danger) pulse.start();
    return () => pulse.stop();
  }, [color]);

  return (
    <View style={[styles.statCard, { borderTopColor: color, borderTopWidth: 3 }]}>
      <Text style={styles.statIcon}>{icon}</Text>
      <Animated.Text style={[styles.statValue, { color, transform: [{ scale }] }]}>{value}</Animated.Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function BlueprintMap({ cameras, trackingMap }: any) {
  const mapW = width - 32;
  const mapH = mapW * (BP_H / BP_W);
  const scaleX = mapW / BP_W;
  const scaleY = mapH / BP_H;

  return (
    <View style={[styles.mapContainer, { height: mapH }]}>
      <View style={styles.mapHeader}>
        <View style={styles.liveDot} />
        <Text style={styles.mapHeaderText}>FACILITY BLUEPRINT</Text>
      </View>
      <View style={{ flex: 1, backgroundColor: '#060E1A' }}>
        <Svg width={mapW} height={mapH - 40}>
          {/* Grid lines */}
          {Array.from({ length: 8 }).map((_, i) => (
            <Line
              key={`v${i}`}
              x1={(mapW / 8) * i} y1={0}
              x2={(mapW / 8) * i} y2={mapH - 40}
              stroke={Colors.cardBorder} strokeWidth={0.5}
            />
          ))}
          {Array.from({ length: 6 }).map((_, i) => (
            <Line
              key={`h${i}`}
              x1={0} y1={((mapH - 40) / 6) * i}
              x2={mapW} y2={((mapH - 40) / 6) * i}
              stroke={Colors.cardBorder} strokeWidth={0.5}
            />
          ))}

          {/* Camera markers */}
          {cameras.map((cam: any) => {
            const cx = cam.bx * scaleX;
            const cy = cam.by * scaleY;
            const isTracking = trackingMap[cam.id];
            const camStat = cam.liveStats;
            const hasAlert = camStat?.is_alert;
            const color = hasAlert ? Colors.danger : isTracking ? Colors.success : Colors.accent;

            return (
              <React.Fragment key={cam.id}>
                {/* Outer pulse ring */}
                <Circle cx={cx} cy={cy} r={16} fill={`${color}22`} />
                {/* Inner dot */}
                <Circle cx={cx} cy={cy} r={8} fill={color} opacity={0.9} />
                {/* Center dot */}
                <Circle cx={cx} cy={cy} r={3} fill="#FFF" />
                {/* Label */}
                <SvgText
                  x={cx} y={cy + 24}
                  fill={Colors.textSecondary} fontSize={8} textAnchor="middle"
                  fontWeight="bold"
                >
                  {cam.name}
                </SvgText>
              </React.Fragment>
            );
          })}
        </Svg>
      </View>
      <View style={styles.mapLegend}>
        {[
          { color: Colors.success, label: 'Tracking' },
          { color: Colors.accent,  label: 'Active' },
          { color: Colors.danger,  label: 'Alert' },
        ].map(({ color, label }) => (
          <View key={label} style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: color }]} />
            <Text style={styles.legendLabel}>{label}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function CameraRow({ cam, isTracking, onToggle }: any) {
  return (
    <View style={[styles.camRow, isTracking && styles.camRowActive]}>
      <View style={[styles.camIcon, { backgroundColor: isTracking ? Colors.accentDim : Colors.surface }]}>
        <Text style={{ fontSize: 14 }}>📷</Text>
      </View>
      <View style={styles.camInfo}>
        <Text style={styles.camName}>{cam.name}</Text>
        <Text style={styles.camArea}>{cam.area}</Text>
      </View>
      {cam.liveStats?.person_count > 0 && (
        <View style={styles.personBadge}>
          <Text style={styles.personBadgeText}>{cam.liveStats.person_count}</Text>
        </View>
      )}
      <TouchableOpacity
        style={[styles.trackBtn, isTracking && styles.trackBtnActive]}
        onPress={() => onToggle(cam.id)}
      >
        <Text style={[styles.trackBtnText, isTracking && { color: Colors.accent }]}>
          {isTracking ? '● LIVE' : 'TRACK'}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

export default function DashboardScreen() {
  const stats = useAppStore((s) => s.stats);
  const setStats = useAppStore((s) => s.setStats);
  const isOffline = useAppStore((s) => s.isBackendOffline);
  const setOffline = useAppStore((s) => s.setIsBackendOffline);
  const backendUrl = useAppStore((s) => s.backendUrl);

  const [trackingMap, setTrackingMap] = useState<Record<string, boolean>>({});
  const [refreshing, setRefreshing] = useState(false);
  const [cameras, setCameras] = useState(CAMERAS.map(c => ({ ...c, liveStats: null as any })));

  const poll = useCallback(async () => {
    try {
      const s = await API.stats();
      setStats(s as any);
      setOffline(false);
      // Merge live stats
      setCameras(prev => prev.map(cam => {
        const live = s.cameras?.find((c: any) => String(c.id) === String(cam.id));
        return { ...cam, liveStats: live || cam.liveStats };
      }));
    } catch {
      setOffline(true);
    }
  }, []);

  useEffect(() => {
    poll();
    const id = setInterval(poll, 3000);
    return () => clearInterval(id);
  }, [poll]);

  const handleToggle = async (id: string) => {
    const was = trackingMap[id];
    setTrackingMap(prev => ({ ...prev, [id]: !was }));
    try {
      was ? await API.trackOff(id) : await API.trackOn(id);
    } catch {
      setTrackingMap(prev => ({ ...prev, [id]: was })); // revert
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await poll();
    setRefreshing(false);
  };

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.accent} />}
    >
      {/* Offline Banner */}
      {isOffline && (
        <View style={styles.offlineBanner}>
          <Text style={styles.offlineText}>⚠  Backend Offline — Check Connection</Text>
        </View>
      )}

      {/* Stat Cards */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.statsScroll}>
        <StatCard label="Gate IN"  value={stats.global_gate_in}  color={Colors.success} icon="↓" />
        <StatCard label="Gate OUT" value={stats.global_gate_out} color={Colors.danger}  icon="↑" />
        <StatCard label="People"   value={stats.person_count}    color={Colors.accent}  icon="👥" />
        <StatCard label="Alerts"   value={stats.active_alerts}   color={stats.active_alerts > 0 ? Colors.warning : Colors.success} icon="🔔" />
      </ScrollView>

      {/* Blueprint Map */}
      <BlueprintMap cameras={cameras} trackingMap={trackingMap} />

      {/* Camera List */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>CAMERAS</Text>
        <Text style={styles.sectionSub}>{cameras.length} total</Text>
      </View>
      {cameras.map(cam => (
        <CameraRow
          key={cam.id}
          cam={cam}
          isTracking={!!trackingMap[cam.id]}
          onToggle={handleToggle}
        />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.bg },
  content: { padding: 16, gap: 16, paddingBottom: 32 },
  offlineBanner: {
    backgroundColor: Colors.dangerDim, borderLeftWidth: 3, borderLeftColor: Colors.danger,
    padding: 12, marginBottom: 4,
  },
  offlineText: { color: Colors.danger, fontSize: 12, fontWeight: '700' },
  statsScroll: { marginHorizontal: -4 },
  statCard: {
    backgroundColor: Colors.card, borderWidth: 1, borderColor: Colors.cardBorder,
    borderRadius: 2, padding: 16, minWidth: 110, marginHorizontal: 4,
    alignItems: 'center',
  },
  statIcon: { fontSize: 20, marginBottom: 4 },
  statValue: { fontSize: 28, fontWeight: '900', fontFamily: 'monospace' },
  statLabel: { fontSize: 10, fontWeight: '700', color: Colors.textMuted, letterSpacing: 1, marginTop: 4 },
  mapContainer: {
    backgroundColor: Colors.card, borderWidth: 1, borderColor: Colors.cardBorder,
    borderRadius: 2, overflow: 'hidden',
  },
  mapHeader: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    paddingHorizontal: 14, paddingVertical: 10,
    borderBottomWidth: 1, borderBottomColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: Colors.success },
  mapHeaderText: { fontSize: 11, fontWeight: '800', color: Colors.textMuted, letterSpacing: 2 },
  mapLegend: {
    flexDirection: 'row', gap: 16, paddingHorizontal: 14, paddingVertical: 8,
    borderTopWidth: 1, borderTopColor: Colors.border, backgroundColor: Colors.surface,
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 7, height: 7, borderRadius: 4 },
  legendLabel: { fontSize: 10, color: Colors.textMuted, fontWeight: '600' },
  sectionHeader: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    marginTop: 8,
  },
  sectionTitle: { fontSize: 11, fontWeight: '900', color: Colors.textMuted, letterSpacing: 2 },
  sectionSub: { fontSize: 10, color: Colors.textMuted },
  camRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: Colors.card, borderWidth: 1, borderColor: Colors.cardBorder,
    padding: 12, marginBottom: 6,
  },
  camRowActive: { borderColor: Colors.accent, borderLeftWidth: 3 },
  camIcon: { width: 36, height: 36, borderRadius: 4, alignItems: 'center', justifyContent: 'center' },
  camInfo: { flex: 1 },
  camName: { fontSize: 12, fontWeight: '700', color: Colors.textPrimary },
  camArea: { fontSize: 10, color: Colors.textMuted, marginTop: 2 },
  personBadge: { backgroundColor: Colors.cyanDim, borderWidth: 1, borderColor: Colors.cyan, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 2 },
  personBadgeText: { fontSize: 11, fontWeight: '800', color: Colors.cyan },
  trackBtn: { borderWidth: 1, borderColor: Colors.border, paddingHorizontal: 10, paddingVertical: 6 },
  trackBtnActive: { borderColor: Colors.accent, backgroundColor: Colors.accentDim },
  trackBtnText: { fontSize: 10, fontWeight: '800', color: Colors.textMuted, letterSpacing: 0.5 },
});
