// toast('Saved') from anywhere. Red for problems, optional Undo. Swipe down to dismiss.
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { color, motion, radius, size, space } from '../theme/tokens.ts';
import { haptic, Press } from './Press.tsx';
import { T } from './Text.tsx';

type Msg = { id: number; text: string; bad?: boolean; undo?: () => void };
let show: (m: Msg) => void = () => {};
let next = 1;
export function toast(text: string, opts: { bad?: boolean; undo?: () => void } = {}) {
  show({ id: next++, text, ...opts });
}

export function ToastHost({ above = 0 }: { above?: number }) {
  const [m, setM] = useState<Msg | null>(null);
  const insets = useSafeAreaInsets();
  const reduce = useReducedMotion();
  const y = useSharedValue(0), o = useSharedValue(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const gone = () => setM(null);
  const hide = () => {
    'worklet';
    o.value = withTiming(0, { duration: motion.fade }, (done) => { if (done) scheduleOnRN(gone); });
  };
  useEffect(() => {
    show = (msg) => {
      clearTimeout(timer.current);
      setM(msg);
      haptic(msg.bad ? 'warning' : 'none');
      y.value = reduce ? 0 : motion.toastRise;
      y.value = reduce ? 0 : withSpring(0, motion.pop);
      o.value = withTiming(1, { duration: motion.fade });
      timer.current = setTimeout(hide, msg.bad || msg.undo ? motion.toastMs * 1.5 : motion.toastMs);
    };
    return () => { show = () => {}; clearTimeout(timer.current); };
  }, [reduce]);

  const pan = usePanGesture({
    activeOffsetY: 8,
    onUpdate: (e) => { y.value = Math.max(0, e.translationY); },
    onDeactivate: (e) => { if (e.translationY > motion.toastDrag || e.velocityY > motion.dismissVelocity) hide(); else y.value = withSpring(0, motion.press); },
  });
  const a = useAnimatedStyle(() => ({ opacity: o.value, transform: [{ translateY: y.value }] }));

  if (!m) return null;
  return (
    <GestureDetector gesture={pan}>
      <Animated.View accessibilityLiveRegion="polite" accessibilityRole={m.bad ? 'alert' : 'text'}
        style={[s.toast, m.bad && s.bad, { bottom: insets.bottom + above + space.md }, a]}>
        <T w="semibold" tone={m.bad ? 'text' : 'ink'} style={s.flex}>{m.text}</T>
        {m.undo ? (
          <Press feedback="select" accessibilityLabel="Undo" style={s.undo}
            onPress={() => { const u = m.undo; clearTimeout(timer.current); setM(null); u?.(); }}>
            <T w="bold" tone={m.bad ? 'text' : 'ink'}>Undo</T>
          </Press>
        ) : <View />}
      </Animated.View>
    </GestureDetector>
  );
}

const s = StyleSheet.create({
  toast: { position: 'absolute', left: space.lg, right: space.lg, minHeight: size.tap + space.sm, borderRadius: radius.md, backgroundColor: color.pill, paddingLeft: space.lg, paddingRight: space.xs, flexDirection: 'row', alignItems: 'center', gap: space.sm },
  bad: { backgroundColor: color.bad },
  flex: { flex: 1, paddingVertical: space.md },
  undo: { minHeight: size.tap, minWidth: size.tap, paddingHorizontal: space.md, alignItems: 'center', justifyContent: 'center' },
});
