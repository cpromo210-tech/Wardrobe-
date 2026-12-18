// Frame for every tab: safe area, scrolling, room for the tab bar, and the loading and error states.
import { ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useCloset } from '../data/ClosetContext.tsx';
import type { State } from '../data/model.ts';
import { color, space } from '../theme/tokens.ts';
import { ErrorState, Loading, TAB_BAR_SPACE } from '../ui';

/** fab: a floating button that stays put while the page scrolls. */
export function Screen({ children, fab }: { children: (s: State) => React.ReactNode; fab?: (s: State) => React.ReactNode }) {
  const { status, state, retry } = useCloset();
  return (
    <SafeAreaView edges={['top']} style={s.root}>
      {status === 'loading' ? <Loading label="Opening your closet" /> : status === 'error' ? (
        <ErrorState title="Your closet did not open." body="Nothing was deleted." onRetry={retry} />
      ) : (
        <>
          <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>{children(state)}</ScrollView>
          {fab?.(state)}
        </>
      )}
    </SafeAreaView>
  );
}
const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.bg },
  scroll: { paddingBottom: TAB_BAR_SPACE + space.xxl },
});
