import { Pressable, Text } from 'react-native';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';

type Props = {
  label: string;
  onPress: () => void;
  variant?: Variant;
  disabled?: boolean;
  fullWidth?: boolean;
};

// primary   = navy CTA  (#1B2B4B)
// secondary = mint accent (#4ECDC4)
// ghost     = transparent with mint text
// danger    = destructive red

const containerVariants: Record<Variant, string> = {
  primary:   'bg-[#1B2B4B] active:bg-[#152238]',
  secondary: 'bg-[#4ECDC4] active:bg-[#3ab8b0]',
  ghost:     'bg-transparent active:bg-gray-100 dark:active:bg-gray-800',
  danger:    'bg-red-500 active:bg-red-600',
};

const labelVariants: Record<Variant, string> = {
  primary:   'text-white font-semibold',
  secondary: 'text-[#1B2B4B] font-semibold',
  ghost:     'text-[#4ECDC4] font-semibold',
  danger:    'text-white font-semibold',
};

const containerStyles: Record<Variant, { backgroundColor: string }> = {
  primary:   { backgroundColor: '#1B2B4B' },
  secondary: { backgroundColor: '#4ECDC4' },
  ghost:     { backgroundColor: 'transparent' },
  danger:    { backgroundColor: '#ef4444' },
};

const pressedContainerStyles: Record<Variant, { backgroundColor: string }> = {
  primary:   { backgroundColor: '#152238' },
  secondary: { backgroundColor: '#3ab8b0' },
  ghost:     { backgroundColor: '#f3f4f6' },
  danger:    { backgroundColor: '#dc2626' },
};

const labelStyles: Record<Variant, { color: string }> = {
  primary:   { color: '#ffffff' },
  secondary: { color: '#1B2B4B' },
  ghost:     { color: '#1f7a73' },
  danger:    { color: '#ffffff' },
};

export function Button({ label, onPress, variant = 'primary', disabled, fullWidth }: Props) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => ({
        ...(pressed ? pressedContainerStyles[variant] : containerStyles[variant]),
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 12,
        opacity: disabled ? 0.5 : 1,
        paddingHorizontal: 16,
        paddingVertical: 12,
        width: fullWidth ? '100%' : undefined,
      })}
      className={[
        'rounded-xl px-4 py-3 items-center justify-center',
        containerVariants[variant],
        disabled ? 'opacity-50' : '',
        fullWidth ? 'w-full' : '',
      ].join(' ')}
    >
      <Text
        className={`text-base ${labelVariants[variant]}`}
        style={{
          ...labelStyles[variant],
          fontSize: 16,
          fontWeight: '600',
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}
