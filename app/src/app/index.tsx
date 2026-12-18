import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { color, radius, size, space, type } from '../theme/tokens.ts';
import { BackupError, repo, type State } from '../data';
import { pickBackupText, shareBackup } from '../data/backupFile.ts';
import { gen } from '../engine/outfits.ts';

// Temporary home screen for phase 2: shows the closet loaded from storage, and Backup save and restore.
// Phase 3 replaces it with the tab shell and the component kit.
type Note = { text: string; bad?: boolean } | null;

export default function Home() {
  const [state, setState] = useState<State | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<Note>(null);

  const load = () => {
    setFailed(false);
    repo.load().then((r) => {
      setState(r.state);
      if (!r.photosOk) setNote({ text: 'Photos could not be opened. Your pieces are safe.', bad: true });
    }, () => setFailed(true));
  };
  useEffect(load, []);

  async function restore() {
    setBusy(true); setNote(null);
    try {
      const text = await pickBackupText();
      if (text == null) return;
      const r = await repo.importBackup(text, state ?? undefined);
      setState(r.state);
      if (!r.ok) return setNote({ text: 'Restore not saved. Storage is full.', bad: true });
      const n = r.state.closet.length;
      setNote({
        text: `Restored ${n} piece${n === 1 ? '' : 's'}` + (r.photos ? ` and ${r.photos} photo${r.photos === 1 ? '' : 's'}.` : '.')
          + (r.dropped.length ? ` Skipped ${r.dropped.length} unsafe item${r.dropped.length === 1 ? '' : 's'}.` : ''),
        bad: !r.photosOk,
      });
    } catch (e) {
      setNote({ text: e instanceof BackupError ? e.message : 'That backup could not be opened.', bad: true });
    } finally { setBusy(false); }
  }

  async function backup() {
    if (!state) return;
    setBusy(true); setNote(null);
    try {
      const n = await shareBackup(repo, state);
      setNote({ text: `Backup ready with ${n} photo${n === 1 ? '' : 's'}.` });
    } catch {
      setNote({ text: 'Backup not saved. Try again.', bad: true });
    } finally { setBusy(false); }
  }

  if (failed) return (
    <SafeAreaView style={s.root}>
      <View style={s.head}>
        <Text style={s.headline}>Your closet did not open.</Text>
        <Text style={s.sub}>Nothing was deleted.</Text>
        <Btn label="Try again" onPress={load} primary />
      </View>
    </SafeAreaView>
  );
  if (!state) return (
    <SafeAreaView style={[s.root, s.center]}>
      <ActivityIndicator color={color.mid} accessibilityLabel="Opening your closet" />
    </SafeAreaView>
  );

  const pieces = state.closet.length;
  const outfits = gen(state.closet).length;
  const photos = [...state.closet, ...state.wish].filter((p) => p.img).length;
  return (
    <SafeAreaView style={s.root}>
      <View style={s.head}>
        <Text style={s.kicker}>Wardrobe</Text>
        {pieces ? (
          <>
            <Text style={s.headline}>{outfits} outfit{outfits === 1 ? '' : 's'} from {pieces} piece{pieces === 1 ? '' : 's'}.</Text>
            <Text style={s.sub}>{photos} photo{photos === 1 ? '' : 's'}, {state.fav.length} saved outfit{state.fav.length === 1 ? '' : 's'}.</Text>
          </>
        ) : (
          <>
            <Text style={s.headline}>Your closet is empty.</Text>
            <Text style={s.sub}>Restore the backup from your web app to bring it over.</Text>
          </>
        )}
      </View>
      <View style={s.actions}>
        <Btn label="Restore from a backup" onPress={restore} primary={!pieces} disabled={busy} />
        {pieces > 0 && <Btn label="Save a backup" onPress={backup} disabled={busy} />}
        {note && <Text accessibilityLiveRegion="polite" style={[s.note, note.bad && s.bad]}>{note.text}</Text>}
      </View>
    </SafeAreaView>
  );
}

function Btn({ label, onPress, primary, disabled }: { label: string; onPress: () => void; primary?: boolean; disabled?: boolean }) {
  return (
    <Pressable
      onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityState={{ disabled }}
      style={({ pressed }) => [s.btn, primary && s.btnPrimary, (pressed || disabled) && s.btnDown]}
    >
      <Text style={[s.btnText, primary && s.btnTextPrimary]}>{label}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.bg },
  center: { alignItems: 'center', justifyContent: 'center' },
  head: { padding: space.xl, gap: space.xs },
  kicker: { ...type.label, color: color.mid },
  headline: { ...type.headline, color: color.text, fontWeight: '700' },
  sub: { ...type.headline, color: color.mid, fontWeight: '700', marginBottom: space.lg },
  actions: { paddingHorizontal: space.xl, gap: space.md },
  btn: {
    minHeight: size.tap, borderRadius: radius.pill, paddingHorizontal: space.xl, justifyContent: 'center', alignItems: 'center',
    backgroundColor: color.card, borderWidth: 1, borderColor: color.line2,
  },
  btnPrimary: { backgroundColor: color.sand, borderColor: color.sand },
  btnDown: { opacity: 0.6, transform: [{ scale: 0.97 }] }, // springs arrive with the component kit in phase 3
  btnText: { ...type.body, color: color.text, fontWeight: '600' },
  btnTextPrimary: { color: color.ink },
  note: { ...type.body, color: color.mid },
  bad: { color: color.bad },
});
