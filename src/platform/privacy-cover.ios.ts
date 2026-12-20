import { requireNativeModule } from 'expo';

interface NativePrivacy {
  exportThoughts(json: string): Promise<boolean>;
  startCover(): Promise<void>;
  reveal(): Promise<void>;
  inspect(): Promise<{ dbExists: boolean; remnants: boolean; wipePending: boolean }>;
  directory(): Promise<string>;
  protect(): Promise<void>;
  markWipe(): Promise<void>;
  removeFiles(): Promise<void>;
  clearWipe(): Promise<void>;
}

export function nativePrivacy(): NativePrivacy {
  return requireNativeModule<NativePrivacy>('UnrushPrivacy');
}
