import { ActivityIndicator, Image, Pressable, View, useColorScheme } from 'react-native';
import type { ImageSourcePropType } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '@clarity/ui';

type ScreenStateProps = {
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
  tone?: 'neutral' | 'accent' | 'danger';
  compact?: boolean;
  /** Optional illustration shown above the title. Pass a require() asset. */
  image?: ImageSourcePropType;
  iconName?: React.ComponentProps<typeof Ionicons>['name'];
};

const toneStyles = {
  neutral: {
    badge: '#f3f4f6',
    mark: '#6b7280',
  },
  accent: {
    badge: '#e6fbf9',
    mark: '#1B2B4B',
  },
  danger: {
    badge: '#fef2f2',
    mark: '#ef4444',
  },
};

export function ScreenState({
  title,
  message,
  actionLabel,
  onAction,
  tone = 'neutral',
  compact = false,
  image,
  iconName,
}: ScreenStateProps) {
  const isDark = useColorScheme() === 'dark';
  const colors = toneStyles[tone];
  const badgeColor = tone === 'danger'
    ? isDark ? '#7f1d1d' : colors.badge
    : tone === 'accent'
      ? isDark ? '#145c57' : colors.badge
      : isDark ? '#1f2937' : colors.badge;
  const markColor = tone === 'danger'
    ? isDark ? '#fca5a5' : colors.mark
    : tone === 'accent'
      ? isDark ? '#71d8d1' : colors.mark
      : isDark ? '#d1d5db' : colors.mark;
  const titleColor = isDark ? '#f9fafb' : '#111827';
  const messageColor = isDark ? '#d1d5db' : '#111827';

  return (
    <View className={`items-center ${compact ? 'py-8' : 'py-16'} px-5 gap-3`}>
      {image ? (
        <Image
          source={image}
          style={{ width: '100%', height: compact ? 120 : 180 }}
          resizeMode="contain"
        />
      ) : (
        <View
          className="h-14 w-14 rounded-2xl items-center justify-center"
          style={{ backgroundColor: badgeColor }}
        >
          {iconName ? (
            <Ionicons name={iconName} size={28} color={markColor} />
          ) : (
            <Text style={{ color: markColor, fontSize: 26, fontWeight: '700' }}>
              {tone === 'danger' ? '!' : tone === 'accent' ? '+' : '-'}
            </Text>
          )}
        </View>
      )}
      <Text variant="h3" className="text-center" style={{ color: titleColor }}>
        {title}
      </Text>
      {message && (
        <Text variant="body" className="text-center" style={{ color: messageColor }}>
          {message}
        </Text>
      )}
      {actionLabel && onAction && (
        <Pressable
          onPress={onAction}
          className="mt-2 bg-primary-600 rounded-xl px-5 py-3 active:opacity-80"
        >
          <Text variant="label" style={{ color: '#fff' }}>
            {actionLabel}
          </Text>
        </Pressable>
      )}
    </View>
  );
}

export function LoadingState({ label = 'Loading...' }: { label?: string }) {
  return (
    <View className="flex-1 items-center justify-center gap-3 px-6">
      <ActivityIndicator color="#1B2B4B" />
      <Text
        variant="caption"
        className="text-center"
        style={{ color: useColorScheme() === 'dark' ? '#d1d5db' : '#374151' }}
      >
        {label}
      </Text>
    </View>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message?: string;
  onRetry?: () => void;
}) {
  return (
    <ScreenState
      tone="danger"
      title="Something went wrong"
      message={message ?? 'We could not load this right now.'}
      actionLabel={onRetry ? 'Try again' : undefined}
      onAction={onRetry}
    />
  );
}
