import { View, useColorScheme } from 'react-native';
import type { ViewProps } from 'react-native';

type Props = ViewProps & {
  padding?: 'sm' | 'md' | 'lg';
};

const paddingMap = {
  sm: 'p-3',
  md: 'p-4',
  lg: 'p-6',
};

export function Card({ children, className = '', padding = 'md', ...props }: Props) {
  const isDark = useColorScheme() === 'dark';

  return (
    <View
      className={`bg-white dark:bg-gray-800 rounded-2xl shadow-sm ${paddingMap[padding]} ${className}`}
      style={{
        backgroundColor: isDark ? '#111827' : '#ffffff',
        borderColor: isDark ? '#334155' : '#e5e7eb',
        borderWidth: 1,
      }}
      {...props}
    >
      {children}
    </View>
  );
}
