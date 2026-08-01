import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';

import { QueryProvider }      from '../components/providers/QueryProvider';
import { AuthProvider }       from '../components/providers/AuthProvider';
import { HouseholdProvider }  from '../components/providers/HouseholdProvider';
import { NotificationProvider } from '../components/providers/NotificationProvider';
import { ThemeProvider, useThemePreference } from '../components/providers/ThemeProvider';

import '../global.css';

SplashScreen.setOptions({
  duration: 400,
  fade: true,
});

export default function RootLayout() {
  return (
    <ThemeProvider>
      <QueryProvider>
        <AuthProvider>
          <HouseholdProvider>
            <NotificationProvider>
              <AppShell />
            </NotificationProvider>
          </HouseholdProvider>
        </AuthProvider>
      </QueryProvider>
    </ThemeProvider>
  );
}

function AppShell() {
  const { isDark } = useThemePreference();

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'light'} backgroundColor="#1B2B4B" />
      <Stack screenOptions={{ headerShown: false }} />
    </>
  );
}
