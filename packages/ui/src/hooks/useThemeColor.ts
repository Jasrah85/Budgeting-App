import { useColorScheme } from 'react-native';

import { colors } from '../theme/colors';

type ThemeColors = {
  background: string;
  surface: string;
  text: string;
  textMuted: string;
  border: string;
  primary: string;
};

const lightTheme: ThemeColors = {
  background: colors.gray[50],
  surface: '#ffffff',
  text: colors.gray[900],
  textMuted: colors.gray[500],
  border: colors.gray[200],
  primary: colors.primary[600],
};

const darkTheme: ThemeColors = {
  background: colors.gray[900],
  surface: colors.gray[800],
  text: colors.gray[50],
  textMuted: colors.gray[400],
  border: colors.gray[700],
  primary: colors.primary[400],
};

export const useThemeColor = () => {
  const scheme = useColorScheme();
  return scheme === 'dark' ? darkTheme : lightTheme;
};
