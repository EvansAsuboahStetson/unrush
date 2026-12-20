import { requireNativeModule } from 'expo';
export const lakeTools = () =>
  requireNativeModule<{
    shore: (action: 'read' | 'enable' | 'clear' | 'drop') => Promise<number[]>;
    lakeRipple: () => Promise<void>;
    postcard: (payload: string) => Promise<void>;
    boatBell: (id: string, at: number, message: string) => Promise<boolean>;
    cancelBoat: (id: string) => Promise<void>;
  }>('UnrushPrivacy');
