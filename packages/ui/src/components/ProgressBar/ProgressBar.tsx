import { View } from 'react-native';

type Props = {
  value: number;
  max: number;
  color?: string;
  height?: number;
};

export function ProgressBar({ value, max, color = '#7c3aed', height = 8 }: Props) {
  const pct = Math.min((value / Math.max(max, 1)) * 100, 100);
  const isOver = value > max;

  return (
    <View
      className="w-full rounded-full bg-gray-100 dark:bg-gray-700 overflow-hidden"
      style={{ height }}
    >
      <View
        className="rounded-full"
        style={{
          width: `${pct}%`,
          height,
          backgroundColor: isOver ? '#ef4444' : color,
        }}
      />
    </View>
  );
}
