import { Text as RNText } from 'react-native';
import type { TextProps } from 'react-native';

type Variant = 'h1' | 'h2' | 'h3' | 'body' | 'caption' | 'label';

type Props = TextProps & {
  variant?: Variant;
};

const variantClasses: Record<Variant, string> = {
  h1: 'text-3xl font-bold text-gray-900 dark:text-gray-50',
  h2: 'text-2xl font-bold text-gray-900 dark:text-gray-50',
  h3: 'text-xl font-semibold text-gray-800 dark:text-gray-100',
  body: 'text-base text-gray-700 dark:text-gray-300',
  caption: 'text-xs text-gray-700 dark:text-gray-400',
  label: 'text-sm font-medium text-gray-700 dark:text-gray-300',
};

export function Text({ variant = 'body', className = '', ...props }: Props) {
  return <RNText className={`${variantClasses[variant]} ${className}`} {...props} />;
}
