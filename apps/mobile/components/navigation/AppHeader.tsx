import { View, Image } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '@clarity/ui';

const LOGO = require('../../assets/icon.png') as number;

export function AppHeader() {
  const insets = useSafeAreaInsets();

  return (
    <View
      style={{
        backgroundColor: '#1B2B4B',
        paddingTop: insets.top + 10,
        paddingBottom: 14,
        paddingHorizontal: 20,
        flexDirection: 'row',
        alignItems: 'center',
      }}
    >
      <Image
        source={LOGO}
        style={{ width: 30, height: 30, borderRadius: 8, marginRight: 10 }}
        resizeMode="contain"
        accessibilityIgnoresInvertColors
      />
      <Text
        style={{
          color: '#ffffff',
          fontSize: 18,
          fontWeight: '700',
          letterSpacing: 0.3,
        }}
      >
        NextDollar
      </Text>
    </View>
  );
}
