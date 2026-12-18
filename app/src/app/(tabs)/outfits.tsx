import { StyleSheet, View } from 'react-native';
import { useCloset } from '../../data/ClosetContext.tsx';
import type { Season } from '../../data/model.ts';
import { seasonFilter } from '../../engine/outfits.ts';
import { Screen } from '../../screens/Screen.tsx';
import { space } from '../../theme/tokens.ts';
import { Card, Empty, Header, Segmented, T } from '../../ui';

export default function Outfits() {
  const { outfits, update } = useCloset();
  return (
    <Screen>{(s) => {
      const shown = seasonFilter(outfits, s.season);
      return (
        <>
          <Header kicker="Outfits" title={shown.length + ' outfit' + (shown.length === 1 ? '' : 's') + ' to wear.'} />
          <View style={st.pad}>
            <Segmented<Season> label="Season" value={s.season} onChange={(season) => update((x) => ({ ...x, season }))}
              options={[['all', 'All year'], ['hot', 'Hot'], ['cool', 'Cool']]} />
            {shown.length ? (
              <Card><T tone="mid">The outfit cards arrive in the next phase.</T></Card>
            ) : (
              <Empty icon="layers" title="No outfits yet" body="Add a top, a bottom and shoes that go together." />
            )}
          </View>
        </>
      );
    }}</Screen>
  );
}
const st = StyleSheet.create({ pad: { paddingHorizontal: space.xl, gap: space.lg } });
