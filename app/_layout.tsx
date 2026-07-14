import { useEffect } from 'react';
import { Stack } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import { StatusBar } from 'expo-status-bar';
import { useAppStore } from '../store/appStore';
import { Colors } from '../constants/Colors';

export default function RootLayout() {
  const setToken    = useAppStore((s) => s.setToken);
  const setUsername = useAppStore((s) => s.setUsername);
  const setBackendUrl = useAppStore((s) => s.setBackendUrl);
  const token       = useAppStore((s) => s.token);

  useEffect(() => {
    (async () => {
      const stored = await SecureStore.getItemAsync('auth_token');
      const storedUrl = await SecureStore.getItemAsync('backend_url');
      if (stored) setToken(stored);
      if (storedUrl) setBackendUrl(storedUrl);
    })();
  }, []);

  return (
    <>
      <StatusBar style="light" backgroundColor={Colors.bg} />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(app)" />
        <Stack.Screen name="+not-found" />
      </Stack>
    </>
  );
}
