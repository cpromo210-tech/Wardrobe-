// Loading, empty and error states. Every screen uses these instead of its own.
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { color, motion, radius, size, space } from '../theme/tokens.ts';
import { Button } from './Button.tsx';
import { Icon, type IconName } from './Icon.tsx';
import { T } from './Text.tsx';

/** Grey placeholder blocks shaped like the content, gently pulsing. */
export function Loading({ rows = 3, label = 'Loading' }: { rows?: number; label?: string }) {
  const reduce = useReducedMotion();
  const o = useSharedValue(0.5);
  useEffect(() => { if (!reduce) o.value = withRepeat(withTiming(1, { duration: motion.pulse }), -1, true); }, [reduce]);
  const a = useAnimatedStyle(() => ({ opacity: o.value }));
  return (
    <View accessibilityRole="progressbar" accessibilityLabel={label} style={s.pad}>
      {Array.from({ length: rows }, (_, i) => <Animated.View key={i} style={[s.block, a]} />)}
    </View>
  );
}

export function Empty({ icon, title, body, action }: { icon: IconName; title: string; body?: string; action?: { label: string; onPress: () => void } }) {
  return (
    <View style={[s.pad, s.center]}>
      <View style={s.badge}><Icon name={icon} tint={color.sand} /></View>
      <T v="title" w="bold" style={s.text}>{title}</T>
      {body ? <T tone="mid" style={s.text}>{body}</T> : null}
      {action ? <Button label={action.label} onPress={action.onPress} variant="primary" /> : null}
    </View>
  );
}

export function ErrorState({ title, body, onRetry }: { title: string; body?: string; onRetry?: () => void }) {
  return (
    <View accessibilityRole="alert" style={[s.pad, s.center]}>
      <View style={s.badge}><Icon name="x" tint={color.bad} /></View>
      <T v="title" w="bold" style={s.text}>{title}</T>
      {body ? <T tone="mid" style={s.text}>{body}</T> : null}
      {onRetry ? <Button label="Try again" onPress={onRetry} /> : null}
    </View>
  );
}

const s = StyleSheet.create({
  pad: { padding: space.xl, gap: space.md },
  center: { alignItems: 'center', paddingVertical: space.xxxl },
  block: { height: size.tile / 2, borderRadius: radius.lg, backgroundColor: color.card },
  badge: { width: size.tap + space.md, height: size.tap + space.md, borderRadius: radius.pill, backgroundColor: color.card, borderColor: color.line2, borderWidth: size.hairline, alignItems: 'center', justifyContent: 'center' },
  text: { textAlign: 'center', maxWidth: size.readable },
});
