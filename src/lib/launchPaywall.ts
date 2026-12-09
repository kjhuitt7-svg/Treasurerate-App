import { router } from 'expo-router';

import { BILLING_ENABLED } from './billing';

/**
 * Opens the paywall first, once each time the app starts, for anyone without a plan or day pass.
 * The screen is src/app/welcome.tsx: the RevenueCat Paywall for the current offering ("Back Office Plans")
 * with an app-drawn close button. Edit the paywall's look and copy in the RevenueCat dashboard.
 */
let shownThisLaunch = false;

export function showLaunchPaywall() {
  if (!BILLING_ENABLED || shownThisLaunch) return;
  shownThisLaunch = true;
  router.push('/welcome');
}
