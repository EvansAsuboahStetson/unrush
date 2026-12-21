import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AccessibilityInfo, AppState, Keyboard } from 'react-native';
import {
  DEFAULT_SETTINGS,
  type Experience,
  type Mood,
  type Session,
  type Settings,
} from '../../contracts/domain';
import { AppError } from '../domain/errors';
import { ids, wallClock } from '../platform/runtime';
import { nativePrivacy } from '../platform/privacy-cover.ios';
import { createIOSRepository } from '../storage/sqlite.ios';

type Status = 'loading' | 'fresh' | 'ready' | 'unavailable' | 'wipe';
const store = createIOSRepository();
function useAppModel() {
  const [status, setStatus] = useState<Status>('loading');
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [ephemeral, setEphemeral] = useState(false);
  const [privateUI, setPrivateUI] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [systemMotion, setSystemMotion] = useState(false);
  const [active, setActive] = useState(true);
  const [resumeRequest, setResumeRequest] = useState(0);
  const [suspended, setSuspended] = useState(false);
  const noticeTrace = useRef<number | null>(null);
  const resumed = useRef(0);
  const [backgrounds, setBackgrounds] = useState(0);
  const [lakeRest, setLakeRest] = useState(-1);
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const statusRef = useRef(status);
  const updateStatus = (value: Status) => {
    statusRef.current = value;
    setStatus(value);
  };

  const restore = useCallback(async () => {
    if (pending.current || statusRef.current === 'wipe') return;
    pending.current = true;
    try {
      setBusy(true);
      await nativePrivacy().startCover();
      setPrivateUI(true);
      const fs = await nativePrivacy().inspect();
      if (fs.dbExists || fs.remnants || fs.wipePending) {
        await store.init();
        setSettings(await store.getSettings());
        updateStatus('ready');
      } else {
        setSettings(DEFAULT_SETTINGS);
        updateStatus('fresh');
      }
      setEphemeral(false);
    } catch (error: unknown) {
      if (error instanceof AppError && error.code === 'WIPE_INCOMPLETE') {
        setSettings(DEFAULT_SETTINGS);
        setEphemeral(false);
        setSession(null);
        updateStatus('wipe');
      } else {
        updateStatus('unavailable');
      }
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    const initial = requestAnimationFrame(() => void restore());
    const app = AppState.addEventListener('change', (state) => {
      setActive(state === 'active');
      if (state === 'background') {
        setSuspended(true);
        Keyboard.dismiss();
        setBackgrounds((value) => value + 1);
        void store.suspend().catch(() => undefined);
      }
      if (state === 'background' || (state === 'active' && statusRef.current === 'unavailable'))
        setResumeRequest((value) => value + 1);
    });
    void AccessibilityInfo.isReduceMotionEnabled().then(setSystemMotion);
    const motion = AccessibilityInfo.addEventListener('reduceMotionChanged', setSystemMotion);
    return () => {
      cancelAnimationFrame(initial);
      app.remove();
      motion.remove();
    };
  }, [restore]);

  useEffect(() => {
    if (!active || busy || resumed.current === resumeRequest) return;
    resumed.current = resumeRequest;
    if (!ephemeral && statusRef.current !== 'wipe') void restore();
    setSuspended(false);
  }, [active, busy, ephemeral, restore, resumeRequest]);

  useEffect(() => {
    if (!privateUI || !active) return;
    const frame = requestAnimationFrame(() => {
      void nativePrivacy()
        .reveal()
        .catch(() => undefined);
    });
    return () => cancelAnimationFrame(frame);
  }, [privateUI, active, backgrounds, status]);

  async function setSavedSettings(value: Settings) {
    await store.setSettings(value);
    setSettings(value);
  }
  async function accept() {
    if (pending.current) return;
    if (status === 'unavailable') {
      setEphemeral(true);
      return;
    }
    pending.current = true;
    setBusy(true);
    try {
      await store.init();
      await setSavedSettings({ ...settings, onboardingAccepted: true });
      updateStatus('ready');
    } catch {
      updateStatus('unavailable');
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  async function wipe() {
    noticeTrace.current = null;
    if (pending.current) return false;
    pending.current = true;
    setBusy(true);
    updateStatus('wipe');
    setSession(null);
    setEphemeral(false);
    setSettings(DEFAULT_SETTINGS);
    try {
      await store.wipeAll();
      updateStatus('fresh');
      return true;
    } catch {
      return false;
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  function startSession(mood: Mood, before: number | null, experience: Experience) {
    setSession({
      id: ids.next(),
      mood,
      before,
      experience,
      startedAt: new Date(wallClock.nowMs()).toISOString(),
    });
  }

  const storageReady = status === 'ready' && settings.onboardingAccepted && !busy && !suspended;
  return {
    carryWorld: useCallback((index: number) => {
      noticeTrace.current = index;
    }, []),
    takeWorld: useCallback(() => {
      const value = noticeTrace.current;
      noticeTrace.current = null;
      return value;
    }, []),
    storageReady,
    status,
    settings,
    active,
    backgrounds,
    ephemeral,
    privateUI,
    busy,
    accepted: status !== 'wipe' && (settings.onboardingAccepted || ephemeral),
    canSave: storageReady && active,
    reduceMotion: settings.reduceMotion || systemMotion,
    session,
    startSession,
    endSession: useCallback(() => setSession(null), []),
    /** After one boat is answered, the next returned boat waits until the app has been backgrounded. */
    lakeResting: lakeRest === backgrounds,
    restLake: useCallback(() => setLakeRest(backgrounds), [backgrounds]),
    setSavedSettings,
    accept,
    wipe,
    restore,
    deps: useMemo(() => ({ repository: store, clock: wallClock, ids }), []),
  };
}
const AppContext = createContext<ReturnType<typeof useAppModel> | null>(null);
export function AppProvider({ children }: { children: ReactNode }) {
  return <AppContext.Provider value={useAppModel()}>{children}</AppContext.Provider>;
}
export function useApp() {
  const model = useContext(AppContext);
  if (!model) throw new Error('Unrush app provider unavailable.');
  return model;
}
