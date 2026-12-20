import { getContent } from '../content/registry';
import { skyPhase } from './sky';
import { season } from './shore';

export function postcardScene(ms: number, item: 'boat' | 'stone' | null, thunder: boolean) {
  const copy = getContent().otherSide.postcard;
  const date = new Date(ms);
  const hour = date.getHours();
  const caption =
    hour < 5 || hour >= 20
      ? copy.night
      : hour < 12
        ? copy.morning
        : hour < 17
          ? copy.afternoon
          : copy.evening;
  // Approximate illuminated shape only. Quantize to eight phases before crossing the bridge.
  const cycles = (ms - Date.UTC(2000, 0, 6, 18, 14)) / (86400000 * 29.53059);
  return {
    caption,
    moon: Math.round((cycles - Math.floor(cycles)) * 8) % 8,
    phase: skyPhase(ms),
    season: season(date.getMonth()),
    stamp: copy.stamp.replace('{month}', date.toLocaleString('en-US', { month: 'long' })),
    symbol: item ?? 'none',
    thunder,
  };
}
