import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useCloset } from '../../data/ClosetContext.tsx';
import { today } from '../../data/model.ts';
import { kindOf, pieces, seasonFilter, type Piece } from '../../engine/outfits.ts';
import { cap, closetStats, pickOfDay, plural, toggleFav, unwear, wear, wearLine } from '../../engine/wardrobe.ts';
import { Screen } from '../../screens/Screen.tsx';
import { space } from '../../theme/tokens.ts';
import { Button, Chip, ChipRow, Header, Note, OutfitCard, Sheet, Stats, Swatch, T, Tile, toast } from '../../ui';

const FILTERS: [string, string][] = [['all', 'All'], ['top', 'Tops'], ['bottom', 'Bottoms'], ['shoe', 'Shoes'], ['layer', 'Layers'], ['belt', 'Belts']];

export default function Closet() {
  const { outfits, update } = useCloset();
  const [open, setOpen] = useState<Piece | null>(null);
  const [filter, setFilter] = useState('all');
  const [shuf, setShuf] = useState(0);

  function remove(p: Piece) {
    setOpen(null);
    let at = -1;
    update((s) => { at = s.closet.findIndex((x) => x.id === p.id); return { ...s, closet: s.closet.filter((x) => x.id !== p.id) }; });
    toast((p.n || p.c) + ' deleted', { undo: () => update((s) => { const c = s.closet.slice(); c.splice(Math.max(0, at), 0, p); return { ...s, closet: c }; }) });
  }

  return (
    <Screen>{(s) => {
      const n = s.closet.length;
      if (!n) return (
        <>
          <Header kicker="Closet" title="Start your closet." sub="Add what you already own." />
          <View style={st.pad}>
            <Note title="How this works">
              Add a top, a bottom and a pair of shoes whose colours agree, and your first outfit appears. Every piece after that multiplies the rest.
              If you used the web app, restore its backup and everything comes over.
            </Note>
            <Button label="Restore a backup" variant="primary" icon="up" onPress={() => router.navigate('/more')} />
          </View>
        </>
      );
      const pick = pickOfDay(seasonFilter(outfits, s.season), today(), shuf);
      const st8 = closetStats(s, outfits.length);
      const list = s.closet.filter((p) => filter === 'all' || p.slot === filter);
      const rows: Piece[][] = [];
      list.forEach((p, i) => (i % 2 ? rows[rows.length - 1].push(p) : rows.push([p])));
      const live = open && s.closet.find((p) => p.id === open.id);
      return (
        <>
          <Header kicker="Closet" title={plural(outfits.length, 'outfit') + '.'} sub={'From ' + plural(n, 'piece') + ' you own.'} />
          <View style={st.pad}>
            {pick ? (
              <OutfitCard o={pick} hero saved={s.fav.includes(pick.key!)}
                onWear={() => {
                  const d = today();
                  update((x) => wear(x, pick, d));
                  toast('Logged. Cost per wear updated.', { undo: () => update((x) => unwear(x, pick, d)) });
                }}
                onFav={() => update((x) => toggleFav(x, pick.key!))}
                onShuffle={() => setShuf((v) => v + 1)} />
            ) : (
              <Note title="No outfits yet">You need a top, a bottom and shoes whose colours work together. Shop shows which single piece unlocks the most.</Note>
            )}
            <Stats items={[
              { label: 'Outfits', value: String(st8.outfits) }, { label: 'Invested', value: '$' + st8.spent },
              { label: 'Wears', value: String(st8.wears) }, { label: 'Idle 60d', value: String(st8.idle), tone: st8.idle ? 'warn' : undefined },
            ]} />
          </View>
          <View style={st.chips}>
            <ChipRow>
              {FILTERS.map(([k, label]) => (
                <Chip key={k} on={filter === k} onPress={() => setFilter(k)}
                  label={label + ' ' + (k === 'all' ? n : s.closet.filter((p) => p.slot === k).length)} />
              ))}
            </ChipRow>
          </View>
          <View style={st.grid}>
            {!list.length ? <T tone="mid">Nothing in this group yet.</T> : rows.map((r) => (
              <View key={r[0].id} style={st.row}>
                {r.map((p) => <Tile key={p.id} p={p} sub={cap(p.c) + ', ' + kindOf(p)} foot={wearLine(p)} onPress={() => setOpen(p)} />)}
                {r.length === 1 ? <View style={st.flex} /> : null}
              </View>
            ))}
          </View>
          <Sheet open={!!live} onClose={() => setOpen(null)} title={live?.n || live?.c || ''}>
            {live ? (
              <View style={st.sheet}>
                <View style={st.line}><Swatch c={live.c} hex={live.hex} /><T tone="mid">{cap(live.c)}, {kindOf(live).toLowerCase()}</T></View>
                <T>In {plural(outfits.filter((o) => pieces(o).some((q) => q.id === live.id)).length, 'outfit')}. {wearLine(live).text}.</T>
                <Button label="See its outfits" icon="layers" onPress={() => { setOpen(null); router.navigate({ pathname: '/outfits', params: { piece: live.id } }); }} />
                <Button label="Delete from closet" variant="danger" icon="trash" onPress={() => remove(live)} feedback="warning" />
                <T v="caption" tone="mid">Editing a piece comes with the new Add sheet in the next phase.</T>
              </View>
            ) : null}
          </Sheet>
        </>
      );
    }}</Screen>
  );
}

const st = StyleSheet.create({
  pad: { paddingHorizontal: space.xl, gap: space.lg },
  chips: { paddingVertical: space.lg },
  grid: { paddingHorizontal: space.xl, gap: space.md },
  row: { flexDirection: 'row', gap: space.md },
  flex: { flex: 1 },
  sheet: { gap: space.md },
  line: { flexDirection: 'row', alignItems: 'center', gap: space.md },
});
