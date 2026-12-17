import { RECOMMENDATION, type Mood } from '../../contracts/domain';
export const moods = Object.keys(RECOMMENDATION) as Mood[];
export const recommend = (mood: Mood) => RECOMMENDATION[mood];
