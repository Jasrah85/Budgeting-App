import { View, TextInput, Text, useColorScheme } from 'react-native';
import type { TextInputProps } from 'react-native';

type Props = TextInputProps & {
  label?: string;
  error?: string;
};

export function Input({ label, error, className = '', ...props }: Props) {
  const isDark = useColorScheme() === 'dark';
  const colors = {
    label: isDark ? '#f9fafb' : '#111827',
    inputText: isDark ? '#f9fafb' : '#111827',
    inputBackground: isDark ? '#111827' : '#ffffff',
    border: isDark ? '#334155' : '#d1d5db',
    placeholder: isDark ? '#94a3b8' : '#6b7280',
  };

  return (
    <View className="gap-1">
      {label && (
        <Text
          className="text-sm font-semibold dark:text-gray-300"
          style={{ color: colors.label }}
        >
          {label}
        </Text>
      )}
      <TextInput
        className={[
          'border rounded-xl px-4 py-3 text-base text-gray-900 dark:text-gray-100',
          'bg-white dark:bg-gray-800',
          error
            ? 'border-red-400'
            : 'border-gray-300 dark:border-gray-600 focus:border-[#4ECDC4]',
          className,
        ].join(' ')}
        style={{
          backgroundColor: colors.inputBackground,
          borderColor: error ? '#f87171' : colors.border,
          color: colors.inputText,
        }}
        placeholderTextColor={colors.placeholder}
        {...props}
      />
      {error && <Text className="text-xs text-red-500">{error}</Text>}
    </View>
  );
}
