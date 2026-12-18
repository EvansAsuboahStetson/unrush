import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { inkNote } from '../domain/music';

export type AudioAdapter = {
  configureSound: (phase: string, weather: string, music: boolean, ink: boolean) => Promise<void>;
  playTone: (scene: string, pitch: number, length: number, pan: number) => Promise<void>;
  softTouch: () => Promise<void>;
};
const defaults = { music: false, ink: false, haptics: false };
type Options = typeof defaults;
type Controls = Options & {
  toggle: (option: keyof Options) => void;
  release: (name: string) => void;
  note: (point: ReturnType<typeof inkNote>) => void;
  error: boolean;
};
const Sound = createContext<Controls>({
  ...defaults,
  toggle: () => {},
  release: () => {},
  note: () => {},
  error: false,
});
export const useMusic = () => useContext(Sound);

export function MusicProvider({
  adapter,
  phase,
  weather,
  active,
  visit,
  children,
}: {
  adapter: AudioAdapter;
  phase: string;
  weather: string;
  active: boolean;
  visit: number;
  children: ReactNode;
}) {
  const [state, set] = useState({ visit, ...defaults });
  const [error, fail] = useState(false);
  const options = state.visit === visit ? state : defaults;
  const { music, ink, haptics } = options;
  useEffect(() => {
    let current = true;
    adapter.configureSound(phase, weather, active && music, active && ink).catch(() => {
      if (current) {
        fail(true);
        set({ visit, ...defaults });
      }
    });
    return () => {
      current = false;
    };
  }, [active, music, ink, phase, weather, visit, adapter]);
  useEffect(
    () => () => {
      void adapter.configureSound('', '', false, false).catch(() => undefined);
    },
    [adapter],
  );
  function toggle(key: keyof Options) {
    fail(false);
    set((previous) => {
      const next = previous.visit === visit ? previous : defaults;
      return { ...next, visit, [key]: !next[key] };
    });
  }
  function release(name: string) {
    if (!active) return;
    if (music) void adapter.playTone(name, 0, 0, 0).catch(() => fail(true));
    if (haptics) void adapter.softTouch().catch(() => undefined);
  }
  function note({ pitch, length, pan }: ReturnType<typeof inkNote>) {
    if (active && ink) void adapter.playTone('ink', pitch, length, pan).catch(() => fail(true));
  }
  return (
    <Sound.Provider value={{ music, ink, haptics, toggle, note, release, error }}>
      {children}
    </Sound.Provider>
  );
}
