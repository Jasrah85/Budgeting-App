import { Tabs } from 'expo-router';
import { TabBar } from '../../components/navigation/TabBar';

export default function TabsLayout() {
  return (
    <Tabs tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index"        options={{ title: 'Home' }} />
      <Tabs.Screen name="bills"        options={{ title: 'Bills' }} />
      <Tabs.Screen name="upcoming"     options={{ title: 'Upcoming' }} />
      <Tabs.Screen name="transactions" options={{ title: 'Activity' }} />
      <Tabs.Screen name="settings"     options={{ title: 'Settings' }} />
      {/* Legacy route — kept so old deep links don't 404 */}
      <Tabs.Screen name="budgets" options={{ href: null }} />
    </Tabs>
  );
}
