import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { useRouter } from 'expo-router';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';

import {
  configureNotificationChannel,
  configureNotificationHandler,
} from '../../services/notifications';

// expo-notifications removed remote push support from Expo Go in SDK 53+.
// The package still emits a console.error on import (module-level side effect
// in DevicePushTokenAutoRegistration.fx.js) — that one warning is unavoidable
// without dynamic imports. Everything below is gated so no further errors fire.
const isExpoGo = Constants.appOwnership === 'expo';

export function NotificationProvider({ children }: { children: ReactNode }) {
  const router = useRouter();

  useEffect(() => {
    // Local notification scheduling also requires a development build on SDK 53+;
    // skip all setup in Expo Go to keep the console clean during development.
    if (isExpoGo) return;

    configureNotificationHandler();
    configureNotificationChannel().catch(() => {
      // Notification channel setup is best-effort; permission UI will surface failures.
    });

    const openBillFromResponse = (response: Notifications.NotificationResponse | null) => {
      const billId = response?.notification.request.content.data?.billId;
      if (typeof billId === 'string' && billId.length > 0) {
        router.push(`/bill/${billId}`);
      }
    };

    openBillFromResponse(Notifications.getLastNotificationResponse());

    const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
      openBillFromResponse(response);
    });

    return () => subscription.remove();
  }, [router]);

  return children;
}
