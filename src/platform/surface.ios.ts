import { requireNativeModule } from 'expo';

/** Gravity readings for The other side. Nothing is stored or sent. */
export interface SurfaceAdapter {
  /** Streams the gravity component along the screen normal until the returned stop is called. */
  watch(listener: (z: number) => void): () => void;
  /** While held, the screen does not auto-lock and the proximity sensor may turn it off. */
  hold(on: boolean): void;
}

interface NativeSurface {
  watchSurface(): Promise<void>;
  holdSurface(on: boolean): Promise<void>;
  stopSurface(): Promise<void>;
  addListener(name: 'onSurface', listener: (event: { z: number }) => void): { remove(): void };
}

export function nativeSurface(): SurfaceAdapter {
  const native = requireNativeModule<NativeSurface>('UnrushPrivacy');
  return {
    watch(listener) {
      const subscription = native.addListener('onSurface', ({ z }) => listener(z));
      void native.watchSurface().catch(() => undefined);
      return () => {
        subscription.remove();
        void native.stopSurface().catch(() => undefined);
      };
    },
    hold(on) {
      void native.holdSurface(on).catch(() => undefined);
    },
  };
}
