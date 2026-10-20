import { Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import type { Bill } from '@clarity/api';

// expo-notifications remote push support was removed from Expo Go in SDK 53+.
// Gate all scheduling behind this check so the service is a no-op in Expo Go.
const isExpoGo = Constants.appOwnership === 'expo';

const CHANNEL_ID = 'bill-reminders';
const IDENTIFIER_PREFIX = 'clarity-bill-reminder';
const DEFAULT_REMINDER_HOUR = 9;
const DEFAULT_REMINDER_MINUTE = 0;

export type ReminderSyncResult = {
  scheduled: number;
  skippedPast: number;
  permissionGranted: boolean;
};

export function configureNotificationHandler() {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

export async function configureNotificationChannel() {
  if (Platform.OS !== 'android') return;

  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: 'Bill reminders',
    importance: Notifications.AndroidImportance.HIGH,
    description: 'Reminders for upcoming NextDollar bills.',
    vibrationPattern: [0, 250, 250, 250],
    lightColor: '#4ECDC4',
  });
}

export async function getNotificationPermissionStatus() {
  const permissions = await Notifications.getPermissionsAsync();
  return permissions.granted || permissions.status === 'granted';
}

export async function requestNotificationPermission() {
  const existing = await Notifications.getPermissionsAsync();
  if (existing.granted || existing.status === 'granted') return true;

  const requested = await Notifications.requestPermissionsAsync({
    ios: {
      allowAlert: true,
      allowBadge: false,
      allowSound: true,
    },
  });

  return requested.granted || requested.status === 'granted';
}

export async function getScheduledBillReminderCount() {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  return scheduled.filter((item) => item.identifier.startsWith(IDENTIFIER_PREFIX)).length;
}

export async function cancelBillReminders() {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    scheduled
      .filter((item) => item.identifier.startsWith(IDENTIFIER_PREFIX))
      .map((item) => Notifications.cancelScheduledNotificationAsync(item.identifier)),
  );
}

export async function syncBillReminders(
  bills: Bill[],
  options: {
    enabled: boolean;
    daysBefore: number[];
    hour?: number;
    minute?: number;
  },
): Promise<ReminderSyncResult> {
  // Notifications are not supported in Expo Go (SDK 53+); skip silently.
  if (isExpoGo) {
    return { scheduled: 0, skippedPast: 0, permissionGranted: false };
  }

  await configureNotificationChannel();
  await cancelBillReminders();

  if (!options.enabled) {
    return { scheduled: 0, skippedPast: 0, permissionGranted: false };
  }

  const permissionGranted = await requestNotificationPermission();
  if (!permissionGranted) {
    return { scheduled: 0, skippedPast: 0, permissionGranted: false };
  }

  const now = new Date();
  let scheduled = 0;
  let skippedPast = 0;

  for (const bill of bills) {
    const dueDate = bill.nextDueDate ?? bill.dueDate;
    for (const daysBefore of options.daysBefore) {
      const triggerDate = buildReminderDate(dueDate, daysBefore, options.hour, options.minute);
      if (triggerDate <= now) {
        skippedPast += 1;
        continue;
      }

      await Notifications.scheduleNotificationAsync({
        identifier: buildReminderIdentifier(bill.id, dueDate, daysBefore),
        content: {
          title: `${bill.name} is due ${daysBefore === 0 ? 'today' : 'soon'}`,
          body: `${bill.currency} ${bill.amount.toFixed(2)} due ${formatReminderDate(dueDate)}.`,
          sound: true,
          data: {
            type: 'bill-reminder',
            billId: bill.id,
            dueDate,
          },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: triggerDate,
          channelId: CHANNEL_ID,
        },
      });

      scheduled += 1;
    }
  }

  return { scheduled, skippedPast, permissionGranted };
}

function buildReminderIdentifier(billId: string, dueDate: string, daysBefore: number) {
  return `${IDENTIFIER_PREFIX}:${billId}:${dueDate}:${daysBefore}`;
}

function buildReminderDate(
  dueDate: string,
  daysBefore: number,
  hour = DEFAULT_REMINDER_HOUR,
  minute = DEFAULT_REMINDER_MINUTE,
) {
  const [year, month, day] = dueDate.split('-').map(Number);
  const date = new Date(year ?? 0, (month ?? 1) - 1, day ?? 1, hour, minute, 0, 0);
  date.setDate(date.getDate() - daysBefore);
  return date;
}

function formatReminderDate(dueDate: string) {
  const [year, month, day] = dueDate.split('-').map(Number);
  return new Date(year ?? 0, (month ?? 1) - 1, day ?? 1).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}
