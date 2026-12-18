// One shared closet for every screen. update() saves on every change and warns loudly if a save fails.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { gen, type Outfit } from '../engine/outfits.ts';
import { toast } from '../ui/Toast.tsx';
import { repo } from './index.ts';
import type { State } from './model.ts';

type Ctx = {
  status: 'loading' | 'ready' | 'error';
  state: State;
  outfits: Outfit[];
  update: (change: (s: State) => State) => void;
  replace: (s: State) => void;
  retry: () => void;
};
const C = createContext<Ctx | null>(null);

export function ClosetProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<Ctx['status']>('loading');
  const [state, setState] = useState<State | null>(null);
  const latest = useRef<State | null>(null);

  const load = useCallback(() => {
    setStatus('loading');
    repo.load().then((r) => {
      latest.current = r.state; setState(r.state); setStatus('ready');
      if (!r.photosOk) toast('Photos could not be opened. Your pieces are safe.', { bad: true });
    }, () => setStatus('error'));
  }, []);
  useEffect(load, [load]);

  const persist = (s: State) => {
    repo.save(s).then((r) => {
      if (!r.ok) toast('Not saved. Storage is full. Back up, then remove some photos.', { bad: true });
      else if (!r.photosOk) toast('Photo not saved. Storage is full. Back up, then remove some photos.', { bad: true });
    });
  };
  const update = useCallback((change: (s: State) => State) => {
    if (!latest.current) return;
    const s = change(latest.current);
    latest.current = s; setState(s); persist(s);
  }, []);
  const replace = useCallback((s: State) => { latest.current = s; setState(s); }, []);

  const outfits = useMemo(() => (state ? gen(state.closet) : []), [state?.closet]);
  const value = useMemo<Ctx | null>(() => (state || status !== 'ready'
    ? { status, state: state ?? (null as unknown as State), outfits, update, replace, retry: load } : null), [status, state, outfits]);
  return <C.Provider value={value}>{children}</C.Provider>;
}

export function useCloset() {
  const c = useContext(C);
  if (!c) throw new Error('useCloset outside ClosetProvider');
  return c;
}
