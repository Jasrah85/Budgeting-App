import { Stack } from 'expo-router';
import { useThemePreference } from '../../components/providers/ThemeProvider';

export default function AuthLayout() {
  const { colors: c } = useThemePreference();

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: c.page },
      }}
    />
  );
}
