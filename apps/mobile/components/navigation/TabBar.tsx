import { View, Pressable, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useThemePreference } from '../providers/ThemeProvider';

type IoniconName = React.ComponentProps<typeof Ionicons>['name'];

const TAB_LABELS: Record<string, string> = {
  index:        'Home',
  bills:        'Bills',
  upcoming:     'Upcoming',
  transactions: 'Activity',
  settings:     'Settings',
};

const TAB_ICONS: Record<string, { active: IoniconName; inactive: IoniconName }> = {
  index:        { active: 'home',     inactive: 'home-outline' },
  bills:        { active: 'receipt',  inactive: 'receipt-outline' },
  upcoming:     { active: 'calendar', inactive: 'calendar-outline' },
  transactions: { active: 'time',     inactive: 'time-outline' },
  settings:     { active: 'settings', inactive: 'settings-outline' },
};

const HIDDEN_TABS = new Set(['budgets']);

export function TabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useThemePreference();

  return (
    <View
      style={{
        flexDirection: 'row',
        backgroundColor: colors.surface,
        borderTopWidth: 1,
        borderTopColor: colors.border,
        paddingBottom: insets.bottom,
      }}
    >
      {state.routes
        .filter((route) => !HIDDEN_TABS.has(route.name))
        .map((route) => {
          const globalIndex = state.routes.indexOf(route);
          const { options } = descriptors[route.key];
          const isFocused = state.index === globalIndex;
          const name = route.name;
          const icons = TAB_ICONS[name];

          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });

            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name);
            }
          };

          return (
            <Pressable
              key={route.key}
              onPress={onPress}
              accessibilityRole="button"
              accessibilityState={isFocused ? { selected: true } : {}}
              accessibilityLabel={options.tabBarAccessibilityLabel ?? TAB_LABELS[name] ?? name}
              style={{ flex: 1, alignItems: 'center', paddingTop: 8, paddingBottom: 4 }}
            >
              <Ionicons
                name={icons ? (isFocused ? icons.active : icons.inactive) : 'ellipse-outline'}
                size={22}
                color={isFocused ? colors.section : isDark ? '#94a3b8' : '#6b7280'}
              />
              <Text
                style={{
                  fontSize: 10,
                  marginTop: 3,
                  fontWeight: isFocused ? '700' : '500',
                  color: isFocused ? colors.section : isDark ? '#94a3b8' : '#6b7280',
                }}
              >
                {TAB_LABELS[name] ?? name}
              </Text>
            </Pressable>
          );
        })}
    </View>
  );
}
