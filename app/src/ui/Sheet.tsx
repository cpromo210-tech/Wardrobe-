// Bottom sheet: drag down or flick to close, springs that can be caught mid-way, fades only with reduced motion.
import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { interpolate, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { color, motion, radius, size, space } from '../theme/tokens.ts';
import { Icon } from './Icon.tsx';
import { Press } from './Press.tsx';
import { T } from './Text.tsx';

/** With scroll, the content scrolls and only the top bar drags the sheet, so the two gestures never fight. */
export function Sheet({ open, onClose, title, children, scroll }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode; scroll?: boolean }) {
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(open);
  const y = useSharedValue(height); // 0 = fully open
  const fade = useSharedValue(0);

  const finish = () => { setShown(false); onClose(); };
  const hide = (v = 0) => {
    'worklet';
    if (reduce) fade.value = withTiming(0, { duration: motion.fade }, (done) => { if (done) scheduleOnRN(finish); });
    else y.value = withSpring(height, { ...motion.sheet, velocity: v }, (done) => { if (done) scheduleOnRN(finish); });
  };

  useEffect(() => {
    if (open) {
      setShown(true);
      if (reduce) { y.value = 0; fade.value = withTiming(1, { duration: motion.fade }); }
      else { fade.value = 1; y.value = height; y.value = withSpring(0, motion.sheet); }
    } else if (shown) hide();
  }, [open]);

  const pan = usePanGesture({
    activeOffsetY: [-10, 10],
    failOffsetX: [-20, 20],
    onUpdate: (e) => {
      // Down follows the finger; up meets growing friction instead of a hard stop.
      y.value = e.translationY > 0 ? e.translationY : -Math.sqrt(-e.translationY) * 4;
    },
    onDeactivate: (e) => {
      if (e.translationY > motion.dragClose || e.velocityY > motion.dismissVelocity) hide(e.velocityY);
      else y.value = withSpring(0, { ...motion.sheet, velocity: e.velocityY });
    },
  });

  const sheetA = useAnimatedStyle(() => ({ opacity: fade.value, transform: [{ translateY: y.value }] }));
  const scrimA = useAnimatedStyle(() => ({ opacity: fade.value * interpolate(y.value, [0, height], [1, 0], 'clamp') }));

  if (!shown) return null;
  const top = (
    <View style={[s.top, !scroll && s.topFlat]}>
      <View style={s.grab} />
      <View style={s.head}>
        <T v="title" w="bold" accessibilityRole="header" style={s.flex}>{title}</T>
        <Press onPress={() => hide()} accessibilityLabel="Close" feedback="select" style={s.close}><Icon name="x" px={18} /></Press>
      </View>
    </View>
  );
  return (
    <Modal transparent visible statusBarTranslucent onRequestClose={() => hide()} animationType="none">
      <Animated.View style={[StyleSheet.absoluteFill, s.scrim, scrimA]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={() => hide()} accessibilityLabel="Close" accessibilityRole="button" />
      </Animated.View>
      {scroll ? (
        <Animated.View accessibilityViewIsModal style={[s.sheet, s.tall, { maxHeight: height - insets.top - space.xl }, sheetA]}>
          <GestureDetector gesture={pan}>{top}</GestureDetector>
          <ScrollView keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets showsVerticalScrollIndicator={false}
            contentContainerStyle={[s.body, { paddingBottom: insets.bottom + space.xl }]}>
            {children}
          </ScrollView>
        </Animated.View>
      ) : (
        <GestureDetector gesture={pan}>
          <Animated.View accessibilityViewIsModal style={[s.sheet, { paddingBottom: insets.bottom + space.lg, maxHeight: height - insets.top - space.xl }, sheetA]}>
            {top}
            {children}
          </Animated.View>
        </GestureDetector>
      )}
    </Modal>
  );
}

const s = StyleSheet.create({
  scrim: { backgroundColor: color.scrim },
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: color.card, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, borderWidth: size.hairline, borderColor: color.line2, paddingHorizontal: space.xl, gap: space.lg },
  tall: { paddingHorizontal: 0, gap: 0 },
  top: { gap: space.lg, paddingHorizontal: space.xl, paddingBottom: space.md },
  topFlat: { paddingHorizontal: 0, paddingBottom: 0 },
  body: { paddingHorizontal: space.xl, gap: space.lg },
  grab: { alignSelf: 'center', width: size.grabber, height: space.xs, borderRadius: radius.pill, backgroundColor: color.line2, marginTop: space.sm },
  head: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  flex: { flex: 1 },
  close: { width: size.tap, height: size.tap, borderRadius: radius.pill, backgroundColor: color.card2, alignItems: 'center', justifyContent: 'center' },
});
