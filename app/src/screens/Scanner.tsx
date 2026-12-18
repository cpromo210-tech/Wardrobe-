// Live camera scanner: shows the colour under the circle as you move, the shutter keeps the photo.
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useEffect, useRef, useState } from 'react';
import { Modal, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { ColorRead } from '../engine/color.ts';
import { cap } from '../engine/wardrobe.ts';
import { readPhoto, type Photo } from '../data/photo.ts';
import { color, radius, size, space } from '../theme/tokens.ts';
import { Icon, Press, T, toast } from '../ui';

export const SCAN_SPOT: [number, number] = [0.5, 0.44]; // the circle, as a share of the frame
const LIVE_MS = 700; // how often the live read-out refreshes

export function Scanner({ open, onClose, onShot }: { open: boolean; onClose: () => void; onShot: (p: Photo) => void }) {
  const [perm, ask] = useCameraPermissions();
  const cam = useRef<CameraView>(null);
  const busy = useRef(false);
  const [ready, setReady] = useState(false);
  const [live, setLive] = useState<ColorRead | null>(null);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (!open) { setReady(false); setLive(null); return; }
    if (perm && !perm.granted) {
      if (perm.canAskAgain) ask().then((p) => { if (!p.granted) { toast('Camera is blocked. Choose a photo instead.', { bad: true }); onClose(); } });
      else { toast('Camera is blocked. Choose a photo instead.', { bad: true }); onClose(); }
    }
  }, [open, perm?.granted]);

  useEffect(() => {
    if (!open || !ready) return;
    const t = setInterval(async () => {
      if (busy.current || !cam.current) return;
      busy.current = true;
      try {
        const pic = await cam.current.takePictureAsync({ quality: 0.1, shutterSound: false, skipProcessing: true });
        const r = await readPhoto(pic.uri, SCAN_SPOT);
        if (r) setLive(r);
      } catch { /* a missed frame; the next one tries again */ } finally { busy.current = false; }
    }, LIVE_MS);
    return () => clearInterval(t);
  }, [open, ready]);

  async function shoot() {
    if (!cam.current) return;
    busy.current = true;
    try {
      const pic = await cam.current.takePictureAsync({ quality: 0.8, shutterSound: false });
      onShot({ uri: pic.uri, width: pic.width, height: pic.height });
    } catch { toast('Could not take the photo. Try again.', { bad: true }); }
    finally { busy.current = false; }
  }

  return (
    <Modal visible={open && !!perm?.granted} animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={s.root}>
        <CameraView ref={cam} style={StyleSheet.absoluteFill} facing="back" onCameraReady={() => setReady(true)} />
        <View pointerEvents="none" style={[s.ring, { left: `${SCAN_SPOT[0] * 100}%`, top: `${SCAN_SPOT[1] * 100}%` }]} />
        <View style={[s.panel, { paddingBottom: insets.bottom + space.lg }]}>
          <View style={s.read} accessibilityLiveRegion="polite" accessible accessibilityLabel={live ? 'Reading ' + live.color : 'Hold steady'}>
            <View style={[s.sw, { backgroundColor: live?.hex ?? color.card2 }]} />
            <View style={s.flex}>
              <T w="semibold">{live ? cap(live.color) : 'Point at the fabric'}</T>
              <T v="label" tone="mid">{live ? live.ranked.slice(1).map((x) => cap(x.c) + ' ' + x.pct + '%').join(', ') || 'Hold steady' : 'Hold steady'}</T>
            </View>
          </View>
          <View style={s.row}>
            <Press onPress={onClose} accessibilityLabel="Close camera" feedback="select" style={s.small}><Icon name="x" px={20} /></Press>
            <Press onPress={shoot} accessibilityLabel="Take the photo" feedback="success" style={s.shutter} disabled={!ready}><View style={s.dot} /></Press>
            <View style={s.small} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const RING = size.tap + space.lg;
const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.bg },
  ring: { position: 'absolute', width: RING, height: RING, marginLeft: -RING / 2, marginTop: -RING / 2, borderRadius: radius.pill, borderWidth: space.xs / 2, borderColor: color.white },
  panel: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: space.lg, gap: space.lg, backgroundColor: color.glass },
  read: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  sw: { width: size.swatchLg, height: size.swatchLg, borderRadius: radius.sm, borderWidth: size.hairline, borderColor: color.line2 },
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  small: { width: size.tap, height: size.tap, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: color.card2 },
  shutter: { width: size.tile / 2, height: size.tile / 2, borderRadius: radius.pill, borderWidth: space.xs, borderColor: color.white, alignItems: 'center', justifyContent: 'center' },
  dot: { width: size.thumb, height: size.thumb, borderRadius: radius.pill, backgroundColor: color.white },
});
