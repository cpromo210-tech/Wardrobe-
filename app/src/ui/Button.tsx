import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { color, radius, size, space } from '../theme/tokens.ts';
import { Icon, type IconName } from './Icon.tsx';
import { Press, type Haptic } from './Press.tsx';
import { T } from './Text.tsx';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
const look = {
  primary: { bg: color.sand, border: color.sand, fg: 'ink' },
  secondary: { bg: color.card, border: color.line2, fg: 'text' },
  ghost: { bg: 'transparent', border: 'transparent', fg: 'mid' },
  danger: { bg: color.card, border: color.line2, fg: 'bad' },
} as const;

export function Button({ label, onPress, variant = 'secondary', icon, disabled, loading, feedback, compact }: {
  label: string; onPress: () => void; variant?: Variant; icon?: IconName; disabled?: boolean; loading?: boolean; feedback?: Haptic; compact?: boolean;
}) {
  const l = look[variant];
  return (
    <Press
      onPress={onPress} disabled={disabled || loading} feedback={feedback ?? (variant === 'primary' ? 'light' : 'select')}
      accessibilityLabel={label} accessibilityState={{ busy: !!loading }}
      style={[s.btn, compact && s.compact, { backgroundColor: l.bg, borderColor: l.border }]}
    >
      <View style={s.row}>
        {loading ? <ActivityIndicator color={color[l.fg]} /> : icon ? <Icon name={icon} px={18} tint={color[l.fg]} /> : null}
        <T v="body" w="semibold" tone={l.fg}>{label}</T>
      </View>
    </Press>
  );
}

const s = StyleSheet.create({
  btn: { minHeight: size.tap + space.xs, borderRadius: radius.pill, borderWidth: size.hairline, paddingHorizontal: space.xl, justifyContent: 'center' },
  compact: { minHeight: size.tap, paddingHorizontal: space.lg },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm },
});
