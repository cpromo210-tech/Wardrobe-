// The Add / Edit / "Should I buy it?" sheet. openAdd() and openEdit() work from any tab, like toast().
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, View, type GestureResponderEvent } from 'react-native';
import { useCloset } from '../data/ClosetContext.tsx';
import { today } from '../data/model.ts';
import { choosePhoto, photoForSaving, readPhoto, type Photo } from '../data/photo.ts';
import { CO } from '../engine/color.ts';
import { BASICS } from '../engine/content.ts';
import * as D from '../engine/draft.ts';
import { BOTTOMS, SHOES, SLOT, type Piece } from '../engine/outfits.ts';
import { addPiece, cap } from '../engine/wardrobe.ts';
import { color, radius, size, space } from '../theme/tokens.ts';
import { Button, Card, Chip, ChipRow, ColorPick, Field, haptic, Icon, Section, Sheet, T, toast } from '../ui';
import { SCAN_SPOT, Scanner } from './Scanner.tsx';

let show: (d: D.Draft) => void = () => {};
export const openAdd = (mode: D.Mode = 'add') => show(D.draftNew(mode));
export const openEdit = (p: Piece) => show(D.draftFromPiece(p));

const TITLE: Record<D.Mode, string> = { add: 'Add a piece', edit: 'Edit piece', check: 'Should I buy it?' };
const FITS: [string, string][] = [['slim', 'Slim'], ['reg', 'Regular'], ['wide', 'Wide']];
const BOX = { w: size.tile * 0.75, h: size.tile };

export function AddSheetHost() {
  const { state, update } = useCloset();
  const [d, setD] = useState<D.Draft | null>(null);
  const [open, setOpen] = useState(false);
  const [scan, setScan] = useState(false);
  const [busy, setBusy] = useState(false);
  const [dims, setDims] = useState<{ w: number; h: number } | null>(null);
  useEffect(() => { show = (x) => { setD(x); setDims(null); setOpen(true); }; return () => { show = () => {}; }; }, []);
  useEffect(() => { if (d?.img && !dims) Image.getSize(d.img, (w, h) => setDims({ w, h }), () => {}); }, [d?.img]);
  if (!d || !state) return null;

  const set = (x: D.Draft) => setD(x);
  const close = () => setOpen(false);
  const said = (r: { color: string; balanced?: boolean } | null, light = false) => r && toast('Read ' + cap(r.color) + (light && r.balanced ? ', light corrected' : ''));

  async function usePhoto(p: Photo, spot: [number, number] | null) {
    setBusy(true);
    try {
      const r = await readPhoto(p.uri, spot);
      if (r) { const img = await photoForSaving(p); setDims({ w: p.width, h: p.height }); setD((x) => x && D.applyRead(x, r, img, spot)); }
      said(r, !spot);
    } catch { toast('Could not read that photo.', { bad: true }); } finally { setBusy(false); }
  }
  async function choose() { const p = await choosePhoto().catch(() => null); if (p) usePhoto(p, null); }
  async function spot(e: GestureResponderEvent) {
    if (!d?.img || !dims || busy) return;
    // Phones give locationX; the web build gives a plain click with offsetX.
    const ne = e.nativeEvent as GestureResponderEvent['nativeEvent'] & { offsetX?: number; offsetY?: number };
    const x = ne.locationX ?? ne.offsetX, y = ne.locationY ?? ne.offsetY;
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    setBusy(true);
    try {
      const r = await readPhoto(d.img, D.tapToPhoto(x, y, BOX.w, BOX.h, dims.w, dims.h));
      setD((v) => v && D.applyRead(v, r, null, [x / BOX.w, y / BOX.h]));
      said(r);
    } catch { toast('Could not read that spot.', { bad: true }); } finally { setBusy(false); }
  }

  function add(dest: 'closet' | 'wish') {
    const r = D.finishNew(d!);
    if ('error' in r) return toast(r.error, { bad: true });
    let msg = '';
    update((s) => { const a = addPiece(s, r.piece, dest, today()); msg = a.message; return a.state; });
    haptic('success'); close(); toast(msg);
  }
  function save() {
    let err = '';
    update((s) => { const r = D.saveEdit(s, d!); if ('error' in r) { err = r.error; return s; } return r.state; });
    if (err) return toast(err, { bad: true });
    close(); toast('Saved');
  }
  function remove() {
    const p = state!.closet.find((x) => x.id === d!.id);
    if (!p) return;
    let at = -1;
    update((s) => { at = s.closet.findIndex((x) => x.id === p.id); return { ...s, closet: s.closet.filter((x) => x.id !== p.id) }; });
    close();
    toast((p.n || p.c) + ' deleted', { undo: () => update((s) => { const c = s.closet.slice(); c.splice(Math.max(0, at), 0, p); return { ...s, closet: c }; }) });
  }

  const ed = d.mode === 'edit', chk = d.mode === 'check';
  const v = D.verdict(d, state.closet);
  return (
    <>
      <Sheet open={open && !scan} onClose={() => { if (!scan) setD(null); }} title={TITLE[d.mode]} scroll>
        <Card>
          <View style={s.shot}>
            <Pressable onPress={spot} disabled={!d.img} accessibilityRole={d.img ? 'button' : undefined}
              accessibilityLabel={d.img ? 'Photo. Tap a spot to read its colour.' : 'No photo yet'} style={[s.ph, !d.img && s.phEmpty]}>
              {d.img ? <Image source={{ uri: d.img }} style={s.img} /> : <Icon name="cam" px={26} tint={color.mid} />}
              {d.img && d.spot ? <View pointerEvents="none" style={[s.spot, { left: `${d.spot[0] * 100}%`, top: `${d.spot[1] * 100}%` }]} /> : null}
            </Pressable>
            <View style={s.col}>
              <Button label="Scan with camera" icon="scan" compact onPress={() => setScan(true)} disabled={busy} />
              <Button label="Choose a photo" icon="img" variant="secondary" compact onPress={choose} loading={busy} disabled={busy} />
              <T v="caption" tone="mid">{d.img ? 'Tap the photo to read a different spot.' : 'The colour is read for you.'}</T>
            </View>
          </View>
          <View style={s.det}>
            <View style={[s.big, { backgroundColor: d.hex || CO[d.c].h }]} />
            <View style={s.flex}>
              <T w="semibold">{cap(d.c)}</T>
              <T v="label" tone="mid">{d.manual ? 'Set by hand' : d.ranked ? 'Read from the photo' + (d.share ? ', ' + d.share + '% of the fabric' : '') : 'Pick below, or scan it'}</T>
            </View>
          </View>
          {d.ranked && !d.manual ? (
            <View style={s.wrap}>{d.ranked.map((g) => <Chip key={g.c} label={cap(g.c) + ' ' + g.pct + '%'} on={g.c === d.c} onPress={() => set(D.pickColour(d, g.c, true))} />)}</View>
          ) : null}
        </Card>

        {!ed && !chk ? (
          <View style={s.bleed}>
            <View style={s.pad}><Section title="Start from a basic" /></View>
            <ChipRow>{BASICS.map((b) => <Chip key={b.id} label={b.n} on={d.base === b.id} onPress={() => set(D.quick(d, b.id))} />)}</ChipRow>
          </View>
        ) : null}

        <Card>
          {!chk ? <Field label="Name" placeholder="Ribbed henley" value={d.n} onChangeText={(n) => set({ ...d, n })} autoCorrect={false} maxLength={80} /> : null}
          <T v="label" tone="mid">What is it</T>
          <View style={s.wrap}>{Object.keys(SLOT).map((k) => <Chip key={k} label={SLOT[k]} on={d.slot === k} onPress={() => set(D.setField(d, 'slot', k))} />)}</View>
          {d.slot === 'shoe' ? (
            <>
              <T v="label" tone="mid">Kind of shoe</T>
              <View style={s.wrap}>{Object.keys(SHOES).map((k) => <Chip key={k} label={SHOES[k].n} on={d.stype === k} onPress={() => set(D.setField(d, 'stype', k))} />)}</View>
              {d.stype ? <T v="label" tone="mid">{D.shoeNote(d.stype)}</T> : null}
            </>
          ) : null}
          {d.slot === 'bottom' ? (
            <>
              <T v="label" tone="mid">Kind of bottom</T>
              <View style={s.wrap}>{(Object.keys(BOTTOMS) as (keyof typeof BOTTOMS)[]).map((k) => <Chip key={k} label={BOTTOMS[k]} on={d.bk === k} onPress={() => set(D.setField(d, 'bk', k))} />)}</View>
            </>
          ) : null}
          {d.slot !== 'shoe' && d.slot !== 'belt' ? (
            <>
              <T v="label" tone="mid">Fit</T>
              <View style={s.wrap}>{FITS.map(([k, label]) => <Chip key={k} label={label} on={d.fit === k} onPress={() => set(D.setField(d, 'fit', k))} />)}</View>
            </>
          ) : null}
          <T v="label" tone="mid">Colour</T>
          <ColorPick label="Colour" value={d.c} onPick={(c) => set(D.pickColour(d, c))} />
          <Field label="Price" placeholder="0" keyboardType="decimal-pad" value={d.price} onChangeText={(price) => set({ ...d, price: price.replace(/[^0-9.]/g, '') })} maxLength={7} />
          <View style={s.verdict} accessible accessibilityLiveRegion="polite" accessibilityLabel={v.title + '. ' + v.body}>
            <T v="headline" w="bold" tone="sand">+{v.gain}</T>
            <View style={s.flex}><T w="semibold">{v.title}</T><T v="label" tone="mid">{v.body}</T></View>
          </View>
        </Card>

        {ed ? (
          <>
            <Button label="Save changes" variant="primary" onPress={save} feedback="success" />
            <View style={s.row}>
              <View style={s.flex}><Button label="See its outfits" icon="layers" compact onPress={() => { close(); router.navigate({ pathname: '/outfits', params: { piece: d.id } }); }} /></View>
              <View style={s.flex}><Button label="Delete" icon="trash" variant="danger" compact onPress={remove} feedback="warning" /></View>
            </View>
          </>
        ) : (
          <>
            <Button label={chk ? 'I bought it' : 'Add to closet'} variant="primary" icon="plus" onPress={() => add('closet')} disabled={busy} />
            <Button label={chk ? 'Save to wishlist' : 'Add to wishlist instead'} variant="secondary" onPress={() => add('wish')} disabled={busy} />
          </>
        )}
      </Sheet>
      <Scanner open={scan} onClose={() => setScan(false)} onShot={(p) => { setScan(false); usePhoto(p, SCAN_SPOT); }} />
    </>
  );
}

const s = StyleSheet.create({
  shot: { flexDirection: 'row', gap: space.lg },
  ph: { width: BOX.w, height: BOX.h, borderRadius: radius.md, overflow: 'hidden', backgroundColor: color.card2, alignItems: 'center', justifyContent: 'center' },
  phEmpty: { borderWidth: size.hairline + 1, borderStyle: 'dashed', borderColor: color.line2 },
  img: { width: '100%', height: '100%' },
  spot: { position: 'absolute', width: size.swatchMd + 2, height: size.swatchMd + 2, marginLeft: -(size.swatchMd + 2) / 2, marginTop: -(size.swatchMd + 2) / 2, borderRadius: radius.pill, borderWidth: space.xs / 2, borderColor: color.white },
  col: { flex: 1, gap: space.sm, justifyContent: 'center' },
  det: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  big: { width: size.swatchLg, height: size.swatchLg, borderRadius: radius.sm, borderWidth: size.hairline, borderColor: color.line2 },
  flex: { flex: 1, gap: space.xs / 2 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  bleed: { marginHorizontal: -space.xl, gap: space.sm },
  verdict: { flexDirection: 'row', alignItems: 'center', gap: space.md, backgroundColor: color.card2, borderRadius: radius.md, padding: space.lg },
  row: { flexDirection: 'row', gap: space.sm },
  pad: { paddingHorizontal: space.xl },
});
