import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import Purchases, { type CustomerInfo } from 'react-native-purchases';
import RevenueCatUI from 'react-native-purchases-ui';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { C } from '@/constants/theme';
import { ENTITLEMENT } from '@/lib/billing';

/**
 * The paywall shown first on every launch to anyone without a plan or day pass.
 *
 * The paywall itself is the one designed in the RevenueCat dashboard for the current offering.
 * The close button is drawn by the app, so it is always there whatever the RevenueCat design has:
 * people without a plan can always close it and use their free daily credits.
 */
export default function WelcomePaywall() {
  const insets = useSafeAreaInsets();
  const [ok, setOk] = useState(false);

  // If RevenueCat has no offering to show (offline, not set up), open the app's own plans screen instead.
  useEffect(() => {
    Purchases.getOfferings()
      .then((o) => (o.current ? setOk(true) : router.replace('/paywall')))
      .catch(() => router.replace('/paywall'));
  }, []);

  const close = () => {
    if (router.canGoBack()) router.back();
  };
  const closeIfUnlocked = ({ customerInfo }: { customerInfo: CustomerInfo }) => {
    if (customerInfo.entitlements.active[ENTITLEMENT]) close();
  };

  return (
    <View style={st.wrap}>
      {ok ? (
        <RevenueCatUI.Paywall
          style={st.fill}
          options={{ displayCloseButton: false }}
          onDismiss={close}
          onPurchaseCompleted={closeIfUnlocked}
          onRestoreCompleted={closeIfUnlocked}
        />
      ) : (
        <ActivityIndicator color={C.gold} style={st.fill} />
      )}
      <Pressable
        testID="welcome-paywall-close"
        accessibilityRole="button"
        accessibilityLabel="Close"
        accessibilityHint="Closes the plans and opens the app with your free daily credits"
        hitSlop={12}
        onPress={close}
        style={({ pressed }) => [st.close, { top: insets.top + 8 }, pressed && { opacity: 0.7 }]}>
        <Ionicons name="close" size={22} color={C.text} />
      </Pressable>
    </View>
  );
}

const st = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: C.bg },
  fill: { flex: 1 },
  close: {
    position: 'absolute',
    right: 16,
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
});
