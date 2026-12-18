// Everything tappable goes through Press: spring scale on press, haptic tick, reduced-motion fallback.
import * as Haptics from 'expo-haptics';
import { Platform, Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { motion } from '../theme/tokens.ts';

const APressable = Animated.createAnimatedComponent(Pressable);
export type Haptic = 'select' | 'light' | 'success' | 'warning' | 'none';

export function haptic(kind: Haptic) {
  if (Platform.OS === 'web' || kind === 'none') return;
  if (kind === 'select') Haptics.selectionAsync();
  else if (kind === 'light') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  else Haptics.notificationAsync(kind === 'success' ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Warning);
}

type Props = Omit<PressableProps, 'style'> & { style?: StyleProp<ViewStyle>; feedback?: Haptic; scaleTo?: number };

export function Press({ style, feedback = 'light', scaleTo = motion.pressScale, onPressIn, onPressOut, onPress, disabled, ...rest }: Props) {
  const reduce = useReducedMotion();
  const p = useSharedValue(0); // 0 up, 1 down
  const anim = useAnimatedStyle(() => (reduce
    ? { opacity: 1 - p.value * 0.35 }
    : { transform: [{ scale: 1 - p.value * (1 - scaleTo) }] }));
  const to = (v: number) => (reduce ? withTiming(v, { duration: motion.fade }) : withSpring(v, motion.press));
  return (
    <APressable
      {...rest}
      disabled={disabled}
      accessibilityRole={rest.accessibilityRole ?? 'button'}
      accessibilityState={{ disabled: !!disabled, ...rest.accessibilityState }}
      onPressIn={(e) => { p.value = to(1); onPressIn?.(e); }}
      onPressOut={(e) => { p.value = to(0); onPressOut?.(e); }}
      onPress={(e) => { haptic(feedback); onPress?.(e); }}
      style={[style, anim, disabled && { opacity: 0.45 }]}
    />
  );
}
