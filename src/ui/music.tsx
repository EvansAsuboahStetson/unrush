import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { inkNote } from '../domain/music';

export type AudioAdapter = {
  configureSound: (
    phase: string,
    weather: string,
    music: boolean,
    ink: boolean,
    world: string,
  ) => Promise<string>;
  soundStatus: () => Promise<string>;
  playTone: (scene: string, pitch: number, length: number, pan: number) => Promise<void>;
  softTouch: () => Promise<void>;
  raindrop: (intensity: number) => Promise<void>;
};
const defaults = { music: false, ink: false, haptics: false };
type Options = typeof defaults;
type Controls = Options & {
  setWorld: (name: string) => void;
  playWorld: (name: string, params: ReturnType<typeof inkNote>) => void;
  toggle: (option: keyof Options) => void;
  release: (name: string) => void;
  note: (point: ReturnType<typeof inkNote>) => void;
  touch: () => void;
  /** One light haptic raindrop, 0 to 1. Only when haptics are on. */
  patter: (level: number) => void;
  error: boolean;
  playing: boolean;
  muted: boolean;
};
const Sound = createContext<Controls>({
  ...defaults,
  toggle: () => {},
  setWorld: () => {},
  playWorld: () => {},
  release: () => {},
  note: () => {},
  touch: () => {},
  patter: () => {},
  error: false,
  playing: false,
  muted: false,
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
  const [world, setWorld] = useState('');
  const [status, report] = useState('off');
  const [error, fail] = useState(false);
  const options = state.visit === visit ? state : defaults;
  const { music, ink, haptics } = options;
  useEffect(() => {
    let current = true;
    let poll: ReturnType<typeof setInterval> | undefined;
    const failed = () => {
      if (current) {
        fail(true);
        report('off');
        set((previous) => ({ ...previous, music: false, ink: false }));
      }
    };
    const update = (result: string) => {
      if (!current) return;
      if (active && (music || ink) && (result === 'stopped' || result === 'off')) {
        failed();
        return;
      }
      report(result);
    };
    adapter
      .configureSound(phase, weather, active && music, active && ink, world)
      .then((result) => {
        update(result);
        if (current && active && (music || ink)) {
          poll = setInterval(() => {
            void adapter.soundStatus().then(update).catch(failed);
          }, 2000);
        }
      })
      .catch(failed);
    return () => {
      clearInterval(poll);
      current = false;
    };
  }, [active, music, ink, phase, weather, visit, adapter, world]);
  useEffect(
    () => () => {
      void adapter.configureSound('', '', false, false, '').catch(() => undefined);
    },
    [adapter],
  );
  const touch = useCallback(() => {
    if (active && haptics) void adapter.softTouch().catch(() => undefined);
  }, [active, haptics, adapter]);
  const patter = useCallback(
    (level: number) => {
      const intensity = 0.15 + 0.3 * Math.min(1, Math.max(0, level));
      if (active && haptics) void adapter.raindrop(intensity).catch(() => undefined);
    },
    [active, haptics, adapter],
  );
  function toggle(key: keyof Options) {
    fail(false);
    set((previous) => {
      const next = previous.visit === visit ? previous : defaults;
      return { ...next, visit, [key]: !next[key] };
    });
  }
  function playWorld(name: string, { pitch, length, pan }: ReturnType<typeof inkNote>) {
    if (!active || !music) return;
    if (name === 'quiet') {
      toggle('music');
      return;
    }
    void adapter.playTone('world:' + name, pitch, length, pan).catch(() => fail(true));
  }
  function release(name: string) {
    if (!active) return;
    if (music) void adapter.playTone(name, 0, 0, 0).catch(() => fail(true));
    touch();
  }

  function note({ pitch, length, pan }: ReturnType<typeof inkNote>) {
    if (active && ink) void adapter.playTone('ink', pitch, length, pan).catch(() => fail(true));
  }
  return (
    <Sound.Provider
      value={{
        music,
        ink,
        haptics,
        toggle,
        setWorld,
        playWorld,
        note,
        touch,
        patter,
        release,
        error,
        playing: music && active && status === 'playing',
        muted: active && (music || ink) && status === 'muted',
      }}
    >
      {children}
    </Sound.Provider>
  );
}
