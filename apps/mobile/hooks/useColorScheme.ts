import { useColorScheme as useRNColorScheme } from 'react-native';

export const useColorScheme = () => {
  const scheme = useRNColorScheme();
  return { colorScheme: scheme ?? 'light', isDark: scheme === 'dark' };
};
