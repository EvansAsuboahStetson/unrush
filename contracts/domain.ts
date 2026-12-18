/** Unrush 1.0 reference contracts. No runtime or platform dependencies. */
export type UUID = string;
export type ISOInstant = string; // normalized UTC ISO 8601, milliseconds
export type Mood = 'rushed' | 'overthinking' | 'upset' | 'drained' | 'disconnected' | 'unsure';
export type Experience = 'waiting' | 'perspective' | 'slow' | 'enough';
export type Rating = number; // integer 0..10, validate at boundary
export type RevisitChoice = 'later_today' | 'tomorrow' | 'custom' | 'none';
export type ThoughtStatus = 'open' | 'handled';
export type PerspectiveId = 'friend' | 'observer' | 'future' | 'name';
export type Duration = 60 | 180 | 300 | null;
export interface Thought {
  drawing?: string | null;
  id: UUID; text: string; nextStep: string | null; revisitAt: ISOInstant | null;
  status: ThoughtStatus; createdAt: ISOInstant; updatedAt: ISOInstant;
  handledAt: ISOInstant | null;
}
export interface ThoughtInput { drawing?: string | null; text: string; nextStep?: string | null; revisitAt?: ISOInstant | null; }
export interface RatingPair {
  id: UUID; experience: Experience; before: Rating; after: Rating;
  contentVersion: string; createdAt: ISOInstant;
}
export interface Settings { onboardingAccepted: boolean; reduceMotion: boolean; }
export interface Session { id: UUID; mood: Mood; experience: Experience; before: Rating | null; startedAt: ISOInstant; }
export type TimerState =
  | { status: 'idle'; duration: Duration }
  | { status: 'running'; duration: Duration; elapsedMs: number; startedAtMs: number }
  | { status: 'paused'; duration: Duration; elapsedMs: number }
  | { status: 'finished'; duration: Duration; elapsedMs: number; reason: 'elapsed' | 'early' };
export type TimerAction = { type: 'start' | 'pause' | 'resume' | 'tick' | 'end'; nowMs: number };
export interface Page<T> { items: T[]; nextOffset: number | null; }
export interface Repository {
  init(): Promise<void>;
  listThoughts(input: { status: ThoughtStatus; offset: number; limit: number }): Promise<Page<Thought>>;
  getThought(id: UUID): Promise<Thought | null>;
  insertThought(value: Thought): Promise<void>;
  updateThought(value: Thought): Promise<void>;
  deleteThought(id: UUID): Promise<void>;
  saveRatingPair(value: RatingPair): Promise<void>;
  getSettings(): Promise<Settings>;
  setSettings(value: Settings): Promise<void>;
  wipeAll(): Promise<void>;
}
export interface Clock { nowMs(): number; }
export interface IdGenerator { next(): UUID; }
export const RECOMMENDATION: Readonly<Record<Mood, Experience>> = {
  rushed: 'waiting', overthinking: 'waiting', upset: 'perspective',
  drained: 'enough', disconnected: 'slow', unsure: 'slow'
};
export const DEFAULT_SETTINGS: Settings = { onboardingAccepted: false, reduceMotion: false };
