// Floating glass pill. The active tab is a light pill with icon and label; the others are icon only.
import { BlurView } from 'expo-blur';
import { StyleSheet, View } from 'react-native';
import Animated, { LinearTransition } from 'react-native-reanimated';
import { color, motion, radius, size, space } from '../theme/tokens.ts';
import { Icon } from './Icon.tsx';
import { TABS } from './tabs.ts';
export { TABS, TAB_BAR_SPACE } from './tabs.ts';
import { Press } from './Press.tsx';
import { T } from './Text.tsx';

type Props = {
  state: { index: number; routes: { key: string; name: string }[] };
  navigateToTab: (key: string) => void;
  emitter: { emit: (e: { type: 'tabPress'; target: string; canPreventDefault: true }) => { defaultPrevented: boolean } };
  insets: { bottom: number };
};
const spring = LinearTransition.springify().damping(motion.press.damping).stiffness(motion.press.stiffness);

export function TabBar({ state, navigateToTab, emitter, insets }: Props) {
  return (
    <View pointerEvents="box-none" style={[s.wrap, { bottom: Math.max(insets.bottom, space.lg) }]}>
      <BlurView intensity={size.blur} tint="dark" style={s.bar}>
        <View accessibilityRole="tablist" style={s.row}>
          {state.routes.map((r, i) => {
            const t = TABS.find((x) => x.name === r.name);
            if (!t) return null;
            const on = i === state.index;
            return (
              <Animated.View key={r.key} layout={spring}>
                <Press
                  feedback="select" scaleTo={0.92} accessibilityRole="tab" accessibilityLabel={t.label} accessibilityState={{ selected: on }}
                  onPress={() => { const e = emitter.emit({ type: 'tabPress', target: r.key, canPreventDefault: true }); if (!on && !e.defaultPrevented) navigateToTab(r.key); }}
                  style={[s.tab, on && s.tabOn]}
                >
                  <Icon name={t.icon} tint={on ? color.ink : color.mid} />
                  {on ? <T v="label" w="bold" tone="ink">{t.label}</T> : null}
                </Press>
              </Animated.View>
            );
          })}
        </View>
      </BlurView>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  bar: { borderRadius: radius.pill, overflow: 'hidden', borderWidth: size.hairline, borderColor: color.line2, backgroundColor: color.glass },
  row: { flexDirection: 'row', padding: space.sm, gap: space.xs },
  tab: { height: size.tabBar - space.lg, minWidth: size.tabBar - space.lg, borderRadius: radius.pill, paddingHorizontal: space.md, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm },
  tabOn: { backgroundColor: color.pill, paddingHorizontal: space.lg },
});
