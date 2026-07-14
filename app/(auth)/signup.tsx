import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, StatusBar,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Colors } from '../../constants/Colors';
import { API } from '../../services/api';

export default function SignupScreen() {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSignup = async () => {
    if (!username.trim() || !email.trim() || !password.trim()) {
      setError('All fields are required.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await API.signup(username.trim(), email.trim(), password);
      setSuccess('Access granted. You may now log in.');
      setTimeout(() => router.replace('/(auth)/login'), 2000);
    } catch (e: any) {
      setError(e.message?.includes('400') ? 'Username or email already exists.' : 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.bg} />
      <LinearGradient colors={['#060B14', '#0D1526', '#060B14']} style={StyleSheet.absoluteFillObject} />

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.container}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingVertical: 40 }}>

          <View style={styles.logoSection}>
            <LinearGradient colors={[Colors.accent, Colors.cyan]} style={styles.logoGrad}>
              <Text style={styles.logoIcon}>⬡</Text>
            </LinearGradient>
            <Text style={styles.logoTitle}>REQUEST ACCESS</Text>
            <Text style={styles.logoSub}>NEW OPERATOR REGISTRATION</Text>
          </View>

          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: Colors.warning }} />
              <Text style={styles.cardHeaderText}>OPERATOR REGISTRATION</Text>
            </View>

            {error ? <View style={styles.errorBanner}><Text style={styles.errorText}>⚠  {error}</Text></View> : null}
            {success ? <View style={styles.successBanner}><Text style={styles.successText}>✓  {success}</Text></View> : null}

            {[
              { label: 'OPERATOR ID', value: username, set: setUsername, placeholder: 'john_doe', caps: 'none' as const },
              { label: 'EMAIL ADDRESS', value: email, set: setEmail, placeholder: 'john@tasl.com', caps: 'none' as const },
              { label: 'PASSWORD', value: password, set: setPassword, placeholder: '••••••••', caps: 'none' as const, secure: true },
            ].map(({ label, value, set, placeholder, caps, secure }) => (
              <View style={styles.field} key={label}>
                <Text style={styles.fieldLabel}>{label}</Text>
                <TextInput
                  style={styles.input}
                  placeholder={placeholder}
                  placeholderTextColor={Colors.textMuted}
                  value={value}
                  onChangeText={set}
                  autoCapitalize={caps}
                  autoCorrect={false}
                  secureTextEntry={!!secure}
                  keyboardType={label.includes('EMAIL') ? 'email-address' : 'default'}
                />
              </View>
            ))}

            <TouchableOpacity style={styles.btn} onPress={handleSignup} disabled={loading} activeOpacity={0.85}>
              <LinearGradient colors={[Colors.accent, Colors.accentHover]} style={styles.btnGrad}>
                {loading ? <ActivityIndicator color="#FFF" size="small" /> : <Text style={styles.btnText}>REGISTER OPERATOR</Text>}
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity style={styles.backLink} onPress={() => router.back()}>
              <Text style={styles.backLinkText}>← Back to Login</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.bg },
  container: { flex: 1, paddingHorizontal: 24 },
  logoSection: { alignItems: 'center', marginBottom: 32 },
  logoGrad: { width: 64, height: 64, borderRadius: 18, alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  logoIcon: { fontSize: 32, color: '#FFF' },
  logoTitle: { fontSize: 20, fontWeight: '900', color: Colors.textPrimary, letterSpacing: 3 },
  logoSub: { fontSize: 10, color: Colors.textMuted, letterSpacing: 2, marginTop: 4 },
  card: { backgroundColor: Colors.card, borderWidth: 1, borderColor: Colors.cardBorder, borderRadius: 2, overflow: 'hidden' },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 20, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: Colors.border, backgroundColor: Colors.surface },
  cardHeaderText: { fontSize: 11, fontWeight: '800', color: Colors.textMuted, letterSpacing: 2 },
  errorBanner: { margin: 16, padding: 12, backgroundColor: Colors.dangerDim, borderLeftWidth: 3, borderLeftColor: Colors.danger },
  errorText: { fontSize: 12, color: Colors.danger, fontWeight: '600' },
  successBanner: { margin: 16, padding: 12, backgroundColor: Colors.successDim, borderLeftWidth: 3, borderLeftColor: Colors.success },
  successText: { fontSize: 12, color: Colors.success, fontWeight: '600' },
  field: { paddingHorizontal: 20, paddingTop: 16 },
  fieldLabel: { fontSize: 10, fontWeight: '800', color: Colors.textMuted, letterSpacing: 1.5, marginBottom: 6 },
  input: { backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, color: Colors.textPrimary, fontSize: 14, paddingHorizontal: 14, paddingVertical: 12 },
  btn: { margin: 20, marginTop: 24 },
  btnGrad: { paddingVertical: 15, alignItems: 'center' },
  btnText: { fontSize: 13, fontWeight: '800', color: '#FFF', letterSpacing: 1.5 },
  backLink: { alignItems: 'center', paddingBottom: 20 },
  backLinkText: { fontSize: 12, color: Colors.accent, fontWeight: '700' },
});
