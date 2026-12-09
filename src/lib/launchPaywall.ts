import { router } from 'expo-router';
import RevenueCatUI, { PAYWALL_RESULT } from 'react-native-purchases-ui';

import { BILLING_ENABLED, ENTITLEMENT } from './billing';

/**
 * The paywall people see first, every time the app starts, until they have a plan or a day pass.
 *
 * It is the RevenueCat Paywall set up in the RevenueCat dashboard for the current offering
 * ("Back Office Plans"). Edit its look, copy and buttons there; no new build is needed for that.
 * If RevenueCat can't show it (offline, no offering), the app's own plans screen opens instead.
 *
 * It closes with the paywall's close button, so people without a plan can still use their
 * free daily credits. A V2 paywall only has a close button if one is added in the RevenueCat editor.
 */
let shownThisLaunch = false;

export async function showLaunchPaywall() {
  if (!BILLING_ENABLED || shownThisLaunch) return;
  shownThisLaunch = true;
  try {
    const result = await RevenueCatUI.presentPaywallIfNeeded({
      requiredEntitlementIdentifier: ENTITLEMENT,
      displayCloseButton: true,
    });
    if (result === PAYWALL_RESULT.ERROR) router.push('/paywall');
  } catch {
    router.push('/paywall');
  }
}
