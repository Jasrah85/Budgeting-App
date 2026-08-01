import { View, Text } from 'react-native';

type Props = {
  name: string;
  color: string;
  icon?: string;
};

export function CategoryBadge({ name, color, icon }: Props) {
  return (
    <View
      className="flex-row items-center gap-1 px-2 py-1 rounded-full"
      style={{ backgroundColor: `${color}22` }}
    >
      {icon && <Text style={{ fontSize: 12 }}>{icon}</Text>}
      <Text
        className="text-xs font-medium"
        style={{ color }}
      >
        {name}
      </Text>
    </View>
  );
}
