import type { Experience, Mood } from '../../contracts/domain';

export const wellness =
  "Unrush is a general wellness app, not medical care or a crisis service. It cannot diagnose, monitor, or respond to emergencies. If an activity doesn't feel right, stop or choose another.";
export const storageNotice = 'Saved on this device. No reminder will be sent.';
export const unavailable =
  'Your local storage is unavailable. You can try again after unlocking your device.';
export const unsaved = 'Your change could not be saved. You can try again or cancel.';
export const experienceNames: Record<Experience, string> = {
  waiting: 'Set something down',
  perspective: 'See it differently',
  slow: 'Notice the moment',
  enough: 'Close my day',
};
export const moodNames: Record<Mood, string> = {
  rushed: "I'm rushed",
  overthinking: "I'm overthinking",
  upset: "I'm upset",
  drained: "I'm drained",
  disconnected: 'I feel disconnected',
  unsure: "I'm not sure",
};
