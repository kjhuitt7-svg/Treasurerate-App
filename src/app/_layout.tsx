import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { C } from '@/constants/theme';
import { showLaunchPaywall } from '@/lib/launchPaywall';
import { StoreProvider, useStore } from '@/lib/store';
import { WalletProvider, useWallet } from '@/lib/wallet';

SplashScreen.preventAutoHideAsync();

const theme = {
  ...DarkTheme,
  colors: { ...DarkTheme.colors, background: C.bg, card: C.bg, text: C.text, border: C.border, primary: C.gold },
};

function Root() {
  const { ready } = useStore();
  const wallet = useWallet();
  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);
  // Paywall first: once the app and billing have loaded, anyone without a plan or day pass sees it.
  useEffect(() => {
    if (ready && wallet.ready && !wallet.unlimited) showLaunchPaywall();
  }, [ready, wallet.ready, wallet.unlimited]);
  if (!ready) return null;
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: C.bg },
        headerTintColor: C.text,
        headerTitleStyle: { fontWeight: '700' },
        contentStyle: { backgroundColor: C.bg },
      }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false, title: 'Agents' }} />
      <Stack.Screen name="agent/[id]" options={{ title: '', headerBackTitle: 'Agents', headerBackButtonDisplayMode: 'minimal' }} />
      <Stack.Screen name="paywall" options={{ presentation: 'modal', title: 'Unlock every agent' }} />
      <Stack.Screen name="consent" options={{ presentation: 'modal', title: 'Before your first run' }} />
      <Stack.Screen name="legal/[doc]" options={{ title: '', headerBackTitle: 'Back', headerBackButtonDisplayMode: 'minimal' }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <ThemeProvider value={theme}>
      <StoreProvider>
        <WalletProvider>
          <StatusBar style="light" />
          <Root />
        </WalletProvider>
      </StoreProvider>
    </ThemeProvider>
  );
}
