// Deprecated — use BillCard instead. Kept to avoid import errors in legacy code.
import { View, useColorScheme } from 'react-native';
import { Text } from '../Text/Text';

/** @deprecated Use BillCard from @clarity/ui instead. */
export function TransactionItem(_props: Record<string, unknown>) {
  const isDark = useColorScheme() === 'dark';
  return (
    <View>
      <Text variant="caption" style={{ color: isDark ? '#d1d5db' : '#374151' }}>
        TransactionItem is deprecated — use BillCard.
      </Text>
    </View>
  );
}
