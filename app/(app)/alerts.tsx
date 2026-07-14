import React, { useEffect, useRef, useState } from 'react';
import {
  View, Text, FlatList, StyleSheet, TouchableOpacity,
  RefreshControl, Modal, Image, Animated, Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useAppStore, Alert } from '../../store/appStore';
import { API } from '../../services/api';
import { Colors } from '../../constants/Colors';

const { width } = Dimensions.get('window');
const FILTERS = ['ALL', 'CRITICAL', 'WARNING', 'INFO', 'PENDING'] as const;

const SEV_META: Record<string, { color: string; bg: string; icon: string }> = {
  CRITICAL: { color: Colors.danger,  bg: Colors.dangerDim,  icon: '🔴' },
  HIGH:     { color: Colors.warning, bg: Colors.warningDim, icon: '🟠' },
  WARNING:  { color: Colors.warning, bg: Colors.warningDim, icon: '⚠' },
  INFO:     { color: Colors.info,    bg: Colors.infoDim,    icon: 'ℹ' },
};

const VLM_META: Record<string, { color: string; label: string }> = {
  PENDING:  { color: Colors.warning, label: '⏳ AI Analysing' },
  VERIFIED: { color: Colors.success, label: '✓ AI Verified' },
  CLEARED:  { color: Colors.textMuted, label: '✓ Cleared' },
};

function AlertCard({ alert, onDismiss, onVerify, onViewEvidence, backendUrl }: any) {
  const sev = SEV_META[alert.severity?.toUpperCase()] || SEV_META.INFO;
  const vlm = VLM_META[alert.vlm_status?.toUpperCase() || 'PENDING'] || VLM_META.PENDING;
  const slideAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.spring(slideAnim, { toValue: 1, useNativeDriver: true, damping: 20, stiffness: 200 }).start();
  }, []);

  return (
    <Animated.View style={[styles.alertCard, { borderLeftColor: sev.color, transform: [{ scaleY: slideAnim }] }]}>
      {/* Header */}
      <View style={[styles.alertHeader, { backgroundColor: sev.bg }]}>
        <Text style={[styles.sevBadge, { color: sev.color }]}>{sev.icon} {alert.severity?.toUpperCase()}</Text>
        <View style={[styles.vlmBadge, { borderColor: vlm.color }]}>
          <Text style={[styles.vlmBadgeText, { color: vlm.color }]}>{vlm.label}</Text>
        </View>
      </View>

      {/* Body */}
      <View style={styles.alertBody}>
        {/* Evidence thumbnail */}
        {alert.evidence && (
          <TouchableOpacity onPress={() => onViewEvidence(alert)} style={styles.thumbContainer}>
            <Image
              source={{ uri: `${backendUrl}/evidence/${alert.evidence}` }}
              style={styles.thumb}
              resizeMode="cover"
            />
            <View style={styles.thumbOverlay}>
              <Text style={styles.thumbOverlayText}>VIEW</Text>
            </View>
          </TouchableOpacity>
        )}

        <View style={{ flex: 1, gap: 6 }}>
          <Text style={styles.alertType}>{alert.type || 'Security Event'}</Text>
          <Text style={styles.alertDetails} numberOfLines={3}>{alert.details}</Text>

          {alert.vlm_description ? (
            <View style={styles.vlmDesc}>
              <Text style={styles.vlmDescText}>{alert.vlm_description}</Text>
            </View>
          ) : null}

          <View style={styles.alertMeta}>
            <Text style={styles.alertCam}>📷 {alert.camera_name || `CAM-${alert.camera_id}`}</Text>
            <Text style={styles.alertTs}>{alert.timestamp?.split(' ')[1] || alert.timestamp}</Text>
          </View>
        </View>
      </View>

      {/* Actions */}
      <View style={styles.alertActions}>
        {(!alert.vlm_status || alert.vlm_status === 'PENDING') && (
          <TouchableOpacity style={styles.verifyBtn} onPress={() => onVerify(alert.id)}>
            <Text style={styles.verifyBtnText}>✓ Verify</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity style={styles.dismissBtn} onPress={() => onDismiss(alert.id)}>
          <Text style={styles.dismissBtnText}>✕ Dismiss</Text>
        </TouchableOpacity>
      </View>
    </Animated.View>
  );
}

export default function AlertsScreen() {
  const alertLogs    = useAppStore((s) => s.alertLogs);
  const setAlertLogs = useAppStore((s) => s.setAlertLogs);
  const dismissAlert = useAppStore((s) => s.dismissAlert);
  const updateAlert  = useAppStore((s) => s.updateAlert);
  const clearAlerts  = useAppStore((s) => s.clearAlerts);
  const backendUrl   = useAppStore((s) => s.backendUrl);

  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('ALL');
  const [refreshing, setRefreshing] = useState(false);
  const [evidenceAlert, setEvidenceAlert] = useState<Alert | null>(null);

  const filtered = filter === 'ALL'
    ? alertLogs
    : filter === 'PENDING'
      ? alertLogs.filter(a => (a.vlm_status || 'PENDING') === 'PENDING')
      : alertLogs.filter(a => a.severity?.toUpperCase() === filter);

  const stats = {
    critical: alertLogs.filter(a => a.severity?.toUpperCase() === 'CRITICAL').length,
    warnings: alertLogs.filter(a => ['WARNING','HIGH'].includes(a.severity?.toUpperCase() || '')).length,
    pending:  alertLogs.filter(a => (a.vlm_status || 'PENDING') === 'PENDING').length,
  };

  const load = async () => {
    try {
      const data = await API.alertLogs();
      setAlertLogs(data as any);
    } catch {}
  };

  useEffect(() => { load(); }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const handleDismiss = async (id: number) => {
    dismissAlert(id);
    try { await API.dismissAlert(id); } catch {}
  };

  const handleVerify = async (id: number) => {
    updateAlert({ id, vlm_status: 'VERIFIED', vlm_description: 'Manually verified by operator.' });
    try { await API.verifyAlert(id); } catch {}
  };

  const handleClearAll = async () => {
    clearAlerts();
    try { await API.clearAlerts(); } catch {}
  };

  return (
    <View style={styles.root}>
      {/* Stat Strip */}
      <View style={styles.statsStrip}>
        <View style={styles.stripStat}><Text style={[styles.stripNum, { color: Colors.danger }]}>{stats.critical}</Text><Text style={styles.stripLbl}>CRITICAL</Text></View>
        <View style={styles.stripDivider} />
        <View style={styles.stripStat}><Text style={[styles.stripNum, { color: Colors.warning }]}>{stats.warnings}</Text><Text style={styles.stripLbl}>WARNINGS</Text></View>
        <View style={styles.stripDivider} />
        <View style={styles.stripStat}><Text style={[styles.stripNum, { color: Colors.warning }]}>{stats.pending}</Text><Text style={styles.stripLbl}>PENDING AI</Text></View>
        <View style={styles.stripDivider} />
        <View style={styles.stripStat}><Text style={[styles.stripNum, { color: Colors.textPrimary }]}>{alertLogs.length}</Text><Text style={styles.stripLbl}>TOTAL</Text></View>
      </View>

      {/* Filters */}
      <View style={styles.filterRow}>
        <FlatList
          data={FILTERS}
          horizontal
          keyExtractor={f => f}
          showsHorizontalScrollIndicator={false}
          renderItem={({ item: f }) => (
            <TouchableOpacity
              style={[styles.filterChip, filter === f && styles.filterChipActive]}
              onPress={() => setFilter(f)}
            >
              <Text style={[styles.filterChipText, filter === f && { color: '#FFF' }]}>{f}</Text>
            </TouchableOpacity>
          )}
        />
        <TouchableOpacity style={styles.clearAllBtn} onPress={handleClearAll}>
          <Text style={styles.clearAllText}>CLEAR ALL</Text>
        </TouchableOpacity>
      </View>

      {/* Alert List */}
      <FlatList
        data={filtered}
        keyExtractor={a => String(a.id)}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.accent} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>✅</Text>
            <Text style={styles.emptyTitle}>ALL PERIMETERS SECURE</Text>
            <Text style={styles.emptySub}>No active threats detected</Text>
          </View>
        }
        renderItem={({ item }) => (
          <AlertCard
            alert={item}
            onDismiss={handleDismiss}
            onVerify={handleVerify}
            onViewEvidence={setEvidenceAlert}
            backendUrl={backendUrl}
          />
        )}
      />

      {/* Evidence Modal */}
      <Modal visible={!!evidenceAlert} transparent animationType="fade" onRequestClose={() => setEvidenceAlert(null)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>EVIDENCE CAPTURE</Text>
              <TouchableOpacity onPress={() => setEvidenceAlert(null)}>
                <Text style={styles.modalClose}>✕</Text>
              </TouchableOpacity>
            </View>
            {evidenceAlert?.evidence && (
              <Image
                source={{ uri: `${backendUrl}/evidence/${evidenceAlert.evidence}` }}
                style={styles.evidenceImg}
                resizeMode="contain"
              />
            )}
            <View style={styles.modalMeta}>
              <Text style={styles.modalMetaText}>{evidenceAlert?.type} · {evidenceAlert?.camera_name}</Text>
              <Text style={styles.modalMetaTs}>{evidenceAlert?.timestamp}</Text>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.bg },
  statsStrip: {
    flexDirection: 'row', backgroundColor: Colors.card,
    borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  stripStat: { flex: 1, alignItems: 'center', paddingVertical: 12 },
  stripNum: { fontSize: 22, fontWeight: '900', fontFamily: 'monospace' },
  stripLbl: { fontSize: 9, color: Colors.textMuted, fontWeight: '700', letterSpacing: 0.5, marginTop: 2 },
  stripDivider: { width: 1, backgroundColor: Colors.border, marginVertical: 8 },
  filterRow: { flexDirection: 'row', alignItems: 'center', padding: 12, gap: 8, borderBottomWidth: 1, borderBottomColor: Colors.border },
  filterChip: { borderWidth: 1, borderColor: Colors.border, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 2 },
  filterChipActive: { backgroundColor: Colors.accent, borderColor: Colors.accent },
  filterChipText: { fontSize: 10, fontWeight: '800', color: Colors.textMuted, letterSpacing: 0.5 },
  clearAllBtn: { marginLeft: 'auto', borderWidth: 1, borderColor: Colors.danger, paddingHorizontal: 10, paddingVertical: 6 },
  clearAllText: { fontSize: 10, fontWeight: '800', color: Colors.danger },
  listContent: { padding: 12, gap: 10, paddingBottom: 32 },
  alertCard: {
    backgroundColor: Colors.card, borderWidth: 1, borderColor: Colors.cardBorder,
    borderLeftWidth: 4, overflow: 'hidden',
  },
  alertHeader: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 14, paddingVertical: 10,
    borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  sevBadge: { fontSize: 11, fontWeight: '800', letterSpacing: 0.5 },
  vlmBadge: { borderWidth: 1, borderRadius: 2, paddingHorizontal: 8, paddingVertical: 2 },
  vlmBadgeText: { fontSize: 10, fontWeight: '700' },
  alertBody: { flexDirection: 'row', padding: 12, gap: 12 },
  thumbContainer: { width: 72, height: 56, position: 'relative' },
  thumb: { width: 72, height: 56, backgroundColor: Colors.surface },
  thumbOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.4)', alignItems: 'center', justifyContent: 'center',
  },
  thumbOverlayText: { color: '#FFF', fontSize: 9, fontWeight: '800', letterSpacing: 1 },
  alertType: { fontSize: 11, fontWeight: '800', color: Colors.textPrimary, letterSpacing: 0.5 },
  alertDetails: { fontSize: 12, color: Colors.textSecondary, lineHeight: 18 },
  vlmDesc: { borderLeftWidth: 2, borderLeftColor: Colors.accent, paddingLeft: 8 },
  vlmDescText: { fontSize: 11, color: Colors.textMuted, fontStyle: 'italic' },
  alertMeta: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 },
  alertCam: { fontSize: 10, color: Colors.textMuted, fontWeight: '600' },
  alertTs: { fontSize: 10, color: Colors.textMuted, fontFamily: 'monospace' },
  alertActions: {
    flexDirection: 'row', borderTopWidth: 1, borderTopColor: Colors.border,
  },
  verifyBtn: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRightWidth: 1, borderRightColor: Colors.border },
  verifyBtnText: { fontSize: 11, fontWeight: '800', color: Colors.success },
  dismissBtn: { flex: 1, paddingVertical: 10, alignItems: 'center' },
  dismissBtnText: { fontSize: 11, fontWeight: '800', color: Colors.danger },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 80 },
  emptyIcon: { fontSize: 48, marginBottom: 16 },
  emptyTitle: { fontSize: 16, fontWeight: '900', color: Colors.textPrimary, letterSpacing: 1 },
  emptySub: { fontSize: 12, color: Colors.textMuted, marginTop: 6 },
  modalOverlay: { flex: 1, backgroundColor: Colors.overlay, justifyContent: 'center', alignItems: 'center' },
  modalCard: { backgroundColor: Colors.card, width: width - 32, borderWidth: 1, borderColor: Colors.border, overflow: 'hidden' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: Colors.border },
  modalTitle: { fontSize: 12, fontWeight: '800', color: Colors.textMuted, letterSpacing: 2 },
  modalClose: { fontSize: 16, color: Colors.textMuted, fontWeight: '700' },
  evidenceImg: { width: '100%', height: 240, backgroundColor: Colors.surface },
  modalMeta: { padding: 12, gap: 4 },
  modalMetaText: { fontSize: 12, color: Colors.textPrimary, fontWeight: '600' },
  modalMetaTs: { fontSize: 11, color: Colors.textMuted, fontFamily: 'monospace' },
});
