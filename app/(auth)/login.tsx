import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ActivityIndicator, KeyboardAvoidingView, Platform, Animated,
  StatusBar, Dimensions, Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import { Colors } from '../../constants/Colors';
import { API } from '../../services/api';
import { useAppStore } from '../../store/appStore';

const { width, height } = Dimensions.get('window');

export default function LoginScreen() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const setToken = useAppStore((s) => s.setToken);
  const setUsername_ = useAppStore((s) => s.setUsername);

  // Animations
  const fadeAnim  = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(40)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 900, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 900, useNativeDriver: true }),
    ]).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.08, duration: 1800, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 1800, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  const handleLogin = async () => {
    if (!username.trim() || !password.trim()) {
      setError('Username and password are required.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const data = await API.login(username.trim(), password);
      await SecureStore.setItemAsync('auth_token', data.access_token);
      setToken(data.access_token);
      setUsername_(username.trim());
      router.replace('/(app)/dashboard');
    } catch (e: any) {
      setError(e.message?.includes('401') ? 'Invalid username or password.' : 'Connection failed. Check server URL.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.bg} />

      {/* Animated gradient background */}
      <LinearGradient
        colors={['#060B14', '#0D1526', '#060B14']}
        style={StyleSheet.absoluteFillObject}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      />

      {/* Decorative grid lines */}
      <View style={styles.gridOverlay} pointerEvents="none" />

      {/* Glowing accent blobs */}
      <View style={[styles.blob, { top: -80, right: -80, backgroundColor: Colors.accentGlow }]} />
      <View style={[styles.blob, { bottom: 40, left: -60, backgroundColor: 'rgba(14,165,233,0.18)' }]} />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.container}
      >
        <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>

          {/* Logo */}
          <View style={styles.logoSection}>
            <Animated.View style={[styles.logoRing, { transform: [{ scale: pulseAnim }] }]}>
              <LinearGradient
                colors={[Colors.accent, Colors.cyan]}
                style={styles.logoGradient}
                start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
              >
                <Text style={styles.logoIcon}>⬡</Text>
              </LinearGradient>
            </Animated.View>
            <Text style={styles.logoTitle}>TASL SENTINEL</Text>
            <Text style={styles.logoSub}>SECURITY INTELLIGENCE PLATFORM</Text>
          </View>

          {/* Card */}
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <View style={styles.liveDot} />
              <Text style={styles.cardHeaderText}>OPERATOR LOGIN</Text>
            </View>

            {error ? (
              <View style={styles.errorBanner}>
                <Text style={styles.errorText}>⚠  {error}</Text>
              </View>
            ) : null}

            <View style={styles.field}>
              <Text style={styles.fieldLabel}>USERNAME</Text>
              <TextInput
                style={styles.input}
                placeholder="operator_id"
                placeholderTextColor={Colors.textMuted}
                value={username}
                onChangeText={setUsername}
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.fieldLabel}>PASSWORD</Text>
              <View style={styles.passRow}>
                <TextInput
                  style={[styles.input, { flex: 1, borderRightWidth: 0 }]}
                  placeholder="••••••••"
                  placeholderTextColor={Colors.textMuted}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPass}
                  autoCorrect={false}
                />
                <TouchableOpacity
                  style={styles.passToggle}
                  onPress={() => setShowPass(!showPass)}
                >
                  <Text style={styles.passToggleText}>{showPass ? '🙈' : '👁'}</Text>
                </TouchableOpacity>
              </View>
            </View>

            <TouchableOpacity
              style={[styles.loginBtn, loading && styles.loginBtnDisabled]}
              onPress={handleLogin}
              disabled={loading}
              activeOpacity={0.85}
            >
              <LinearGradient
                colors={loading ? ['#1E40AF', '#1E40AF'] : [Colors.accent, Colors.accentHover]}
                style={styles.loginBtnGrad}
                start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
              >
                {loading ? (
                  <ActivityIndicator color="#FFF" size="small" />
                ) : (
                  <Text style={styles.loginBtnText}>ACCESS SYSTEM</Text>
                )}
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.signupLink}
              onPress={() => router.push('/(auth)/signup')}
            >
              <Text style={styles.signupLinkText}>
                New operator? <Text style={{ color: Colors.accent, fontWeight: '700' }}>Request Access</Text>
              </Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.footer}>TASL SECURITY OPERATIONS · RESTRICTED ACCESS</Text>
        </Animated.View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.bg },
  container: { flex: 1, justifyContent: 'center', paddingHorizontal: 24 },
  gridOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundImage: undefined,
    opacity: 0.04,
  },
  blob: {
    position: 'absolute', width: 200, height: 200,
    borderRadius: 100, opacity: 0.6,
    // React Native doesn't do CSS blur natively — use opacity gradient trick
  },
  logoSection: { alignItems: 'center', marginBottom: 36 },
  logoRing: { marginBottom: 16 },
  logoGradient: {
    width: 72, height: 72, borderRadius: 20,
    alignItems: 'center', justifyContent: 'center',
    shadowColor: Colors.accent, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.5, shadowRadius: 16,
    elevation: 12,
  },
  logoIcon: { fontSize: 36, color: '#FFF' },
  logoTitle: {
    fontSize: 24, fontWeight: '900', color: Colors.textPrimary,
    letterSpacing: 3, marginBottom: 4,
  },
  logoSub: {
    fontSize: 10, fontWeight: '700', color: Colors.textMuted,
    letterSpacing: 2, textTransform: 'uppercase',
  },
  card: {
    backgroundColor: Colors.card,
    borderWidth: 1, borderColor: Colors.cardBorder,
    borderRadius: 2,
    overflow: 'hidden',
    shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.4, shadowRadius: 24,
    elevation: 16,
  },
  cardHeader: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    paddingHorizontal: 20, paddingVertical: 14,
    borderBottomWidth: 1, borderBottomColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: Colors.success },
  cardHeaderText: { fontSize: 11, fontWeight: '800', color: Colors.textMuted, letterSpacing: 2 },
  errorBanner: {
    margin: 16, padding: 12, backgroundColor: Colors.dangerDim,
    borderLeftWidth: 3, borderLeftColor: Colors.danger,
  },
  errorText: { fontSize: 12, color: Colors.danger, fontWeight: '600' },
  field: { paddingHorizontal: 20, paddingTop: 16 },
  fieldLabel: { fontSize: 10, fontWeight: '800', color: Colors.textMuted, letterSpacing: 1.5, marginBottom: 6 },
  input: {
    backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border,
    color: Colors.textPrimary, fontSize: 14, paddingHorizontal: 14, paddingVertical: 12,
    fontFamily: Platform.OS === 'android' ? 'monospace' : 'Courier New',
  },
  passRow: { flexDirection: 'row' },
  passToggle: {
    backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border,
    paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center', borderLeftWidth: 0,
  },
  passToggleText: { fontSize: 16 },
  loginBtn: { margin: 20, marginTop: 24 },
  loginBtnDisabled: { opacity: 0.7 },
  loginBtnGrad: { paddingVertical: 15, alignItems: 'center', justifyContent: 'center' },
  loginBtnText: { fontSize: 13, fontWeight: '800', color: '#FFF', letterSpacing: 1.5 },
  signupLink: { alignItems: 'center', paddingBottom: 20 },
  signupLinkText: { fontSize: 12, color: Colors.textMuted },
  footer: { textAlign: 'center', marginTop: 24, fontSize: 10, color: Colors.textMuted, letterSpacing: 1 },
});
