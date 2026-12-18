import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useCloset } from '../../data/ClosetContext.tsx';
import { kindOf, pieces, type Piece } from '../../engine/outfits.ts';
import { Screen } from '../../screens/Screen.tsx';
import { space } from '../../theme/tokens.ts';
import { Button, Empty, Header, Sheet, Swatch, T, Tile, toast } from '../../ui';

const plural = (n: number, w: string) => n + ' ' + w + (n === 1 ? '' : 's');

export default function Closet() {
  const { outfits, update } = useCloset();
  const [open, setOpen] = useState<Piece | null>(null);

  function remove(p: Piece) {
    setOpen(null);
    let at = -1;
    update((s) => { at = s.closet.findIndex((x) => x.id === p.id); return { ...s, closet: s.closet.filter((x) => x.id !== p.id) }; });
    toast('Removed ' + (p.n || p.c), {
      undo: () => update((s) => { const c = s.closet.slice(); c.splice(Math.max(0, at), 0, p); return { ...s, closet: c }; }),
    });
  }

  return (
    <Screen>{(s) => {
      if (!s.closet.length) return (
        <>
          <Header kicker="Closet" title="Your closet is empty." />
          <Empty icon="shirt" title="Bring your closet over" body="Restore the backup from your web app. Your pieces, photos and saved outfits come with it."
            action={{ label: 'Restore a backup', onPress: () => router.navigate('/more') }} />
        </>
      );
      const rows: Piece[][] = [];
      s.closet.forEach((p, i) => (i % 2 ? rows[rows.length - 1].push(p) : rows.push([p])));
      const inOutfits = (p: Piece) => outfits.filter((o) => pieces(o).includes(p)).length;
      return (
        <>
          <Header kicker="Closet" title={plural(outfits.length, 'outfit') + ' from ' + plural(s.closet.length, 'piece') + '.'} sub={plural(s.fav.length, 'saved outfit') + '.'} />
          <View style={st.grid}>
            {rows.map((r) => (
              <View key={r[0].id} style={st.row}>
                {r.map((p) => <Tile key={p.id} p={p} sub={kindOf(p)} onPress={() => setOpen(p)} />)}
                {r.length === 1 ? <View style={st.flex} /> : null}
              </View>
            ))}
          </View>
          <Sheet open={!!open} onClose={() => setOpen(null)} title={open?.n || open?.c || ''}>
            {open ? (
              <View style={st.sheet}>
                <View style={st.line}><Swatch c={open.c} hex={open.hex} /><T tone="mid">{open.c}, {kindOf(open).toLowerCase()}</T></View>
                <T>In {plural(inOutfits(open), 'outfit')}. Worn {plural(open.wears?.length ?? 0, 'time')}.</T>
                <Button label="Remove from closet" variant="danger" icon="trash" onPress={() => remove(open)} feedback="warning" />
              </View>
            ) : null}
          </Sheet>
        </>
      );
    }}</Screen>
  );
}

const st = StyleSheet.create({
  grid: { paddingHorizontal: space.xl, gap: space.md },
  row: { flexDirection: 'row', gap: space.md },
  flex: { flex: 1 },
  sheet: { gap: space.lg },
  line: { flexDirection: 'row', alignItems: 'center', gap: space.md },
});
