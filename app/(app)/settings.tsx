import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  ScrollView, Alert, Switch,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import { useAppStore } from '../../store/appStore';
import { API } from '../../services/api';
import { Colors } from '../../constants/Colors';

export default function SettingsScreen() {
  const { token, username, backendUrl, setToken, setUsername, setBackendUrl, stats, isBackendOffline } = useAppStore();
  const [urlInput, setUrlInput] = useState(backendUrl);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<'ok' | 'fail' | null>(null);

  const handleSaveUrl = async () => {
    const clean = urlInput.trim().replace(/\/$/, '');
    setBackendUrl(clean);
    await SecureStore.setItemAsync('backend_url', clean);
    setTestResult(null);
  };

  const handleTestConnection = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const url = urlInput.trim().replace(/\/$/, '');
      const res = await fetch(`${url}/api/stats`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      setTestResult(res.ok ? 'ok' : 'fail');
    } catch { setTestResult('fail'); }
    setTesting(false);
  };

  const handleLogout = async () => {
    Alert.alert('Logout', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout', style: 'destructive',
        onPress: async () => {
          await SecureStore.deleteItemAsync('auth_token');
          setToken(null);
          setUsername(null);
          router.replace('/(auth)/login');
        },
      },
    ]);
  };

  const Section = ({ title, children }: any) => (
    <View style={styles.section}>
      <Text style={styles.sectionLabel}>{title}</Text>
      <View style={styles.sectionCard}>{children}</View>
    </View>
  );

  const Row = ({ label, value, accent }: any) => (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={[styles.rowValue, accent && { color: Colors.accent }]}>{value}</Text>
    </View>
  );

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>

      {/* User Info */}
      <Section title="OPERATOR">
        <View style={styles.userCard}>
          <View style={styles.userAvatar}>
            <Text style={styles.userAvatarText}>{username?.[0]?.toUpperCase() || '?'}</Text>
          </View>
          <View>
            <Text style={styles.userName}>{username || 'Unknown Operator'}</Text>
            <Text style={styles.userRole}>SECURITY OPERATOR</Text>
          </View>
          <View style={[styles.statusPill, { backgroundColor: isBackendOffline ? Colors.dangerDim : Colors.successDim }]}>
            <View style={[styles.statusDot, { backgroundColor: isBackendOffline ? Colors.danger : Colors.success }]} />
            <Text style={[styles.statusPillText, { color: isBackendOffline ? Colors.danger : Colors.success }]}>
              {isBackendOffline ? 'OFFLINE' : 'ONLINE'}
            </Text>
          </View>
        </View>
      </Section>

      {/* System Stats */}
      <Section title="SYSTEM STATUS">
        <Row label="Active Cameras"  value={stats.cameras?.length || 0} />
        <Row label="Gate IN (24h)"   value={stats.global_gate_in} accent />
        <Row label="Gate OUT (24h)"  value={stats.global_gate_out} accent />
        <Row label="Active People"   value={stats.person_count} accent />
        <Row label="Unread Alerts"   value={stats.unread_alerts} />
      </Section>

      {/* Server URL */}
      <Section title="SERVER CONFIGURATION">
        <View style={styles.urlSection}>
          <Text style={styles.fieldLabel}>BACKEND URL</Text>
          <TextInput
            style={styles.urlInput}
            value={urlInput}
            onChangeText={setUrlInput}
            placeholder="http://192.168.1.x:5000"
            placeholderTextColor={Colors.textMuted}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
          />
          {testResult && (
            <View style={[styles.testResult, { backgroundColor: testResult === 'ok' ? Colors.successDim : Colors.dangerDim }]}>
              <Text style={[styles.testResultText, { color: testResult === 'ok' ? Colors.success : Colors.danger }]}>
                {testResult === 'ok' ? '✓ Connection successful!' : '✕ Connection failed. Check URL and network.'}
              </Text>
            </View>
          )}
          <View style={styles.urlActions}>
            <TouchableOpacity style={styles.testBtn} onPress={handleTestConnection} disabled={testing}>
              <Text style={styles.testBtnText}>{testing ? 'TESTING…' : 'TEST'}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.saveBtn} onPress={handleSaveUrl}>
              <LinearGradient colors={[Colors.accent, Colors.accentHover]} style={styles.saveBtnGrad}>
                <Text style={styles.saveBtnText}>SAVE</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
          <Text style={styles.urlHint}>
            💡 For Android emulator, use http://10.0.2.2:5000{'\n'}
            For physical device, use your computer's local IP.
          </Text>
        </View>
      </Section>

      {/* About */}
      <Section title="ABOUT">
        <Row label="App Version"     value="1.0.0" />
        <Row label="Framework"       value="Expo SDK 52" />
        <Row label="Backend"         value="FastAPI + YOLOv8" />
        <Row label="VLM"             value="LLaVA + Qwen" />
      </Section>

      {/* Logout */}
      <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
        <Text style={styles.logoutBtnText}>LOG OUT</Text>
      </TouchableOpacity>

      <Text style={styles.footer}>TASL SENTINEL v1.0 · RESTRICTED USE ONLY</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.bg },
  content: { padding: 16, gap: 20, paddingBottom: 40 },
  section: { gap: 8 },
  sectionLabel: { fontSize: 10, fontWeight: '800', color: Colors.textMuted, letterSpacing: 2, marginLeft: 4 },
  sectionCard: { backgroundColor: Colors.card, borderWidth: 1, borderColor: Colors.cardBorder, overflow: 'hidden' },
  userCard: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16 },
  userAvatar: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: Colors.accent, alignItems: 'center', justifyContent: 'center',
  },
  userAvatarText: { fontSize: 20, fontWeight: '900', color: '#FFF' },
  userName: { fontSize: 15, fontWeight: '800', color: Colors.textPrimary },
  userRole: { fontSize: 10, color: Colors.textMuted, fontWeight: '700', letterSpacing: 1, marginTop: 2 },
  statusPill: { marginLeft: 'auto', flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 2 },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusPillText: { fontSize: 10, fontWeight: '800' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14, borderBottomWidth: 1, borderBottomColor: Colors.border },
  rowLabel: { fontSize: 12, color: Colors.textSecondary, fontWeight: '600' },
  rowValue: { fontSize: 12, fontWeight: '800', color: Colors.textPrimary, fontFamily: 'monospace' },
  urlSection: { padding: 16, gap: 12 },
  fieldLabel: { fontSize: 10, fontWeight: '800', color: Colors.textMuted, letterSpacing: 1.5 },
  urlInput: { backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, color: Colors.textPrimary, fontSize: 13, paddingHorizontal: 14, paddingVertical: 12, fontFamily: 'monospace' },
  testResult: { padding: 10, borderRadius: 2 },
  testResultText: { fontSize: 12, fontWeight: '600' },
  urlActions: { flexDirection: 'row', gap: 10 },
  testBtn: { flex: 1, borderWidth: 1, borderColor: Colors.border, paddingVertical: 12, alignItems: 'center' },
  testBtnText: { fontSize: 11, fontWeight: '800', color: Colors.textMuted, letterSpacing: 1 },
  saveBtn: { flex: 1 },
  saveBtnGrad: { paddingVertical: 12, alignItems: 'center' },
  saveBtnText: { fontSize: 11, fontWeight: '800', color: '#FFF', letterSpacing: 1 },
  urlHint: { fontSize: 11, color: Colors.textMuted, lineHeight: 17 },
  logoutBtn: {
    borderWidth: 1, borderColor: Colors.danger, paddingVertical: 16,
    alignItems: 'center', marginTop: 8,
  },
  logoutBtnText: { fontSize: 13, fontWeight: '900', color: Colors.danger, letterSpacing: 1.5 },
  footer: { textAlign: 'center', fontSize: 10, color: Colors.textMuted, letterSpacing: 1, paddingBottom: 8 },
});
