import bundled from '../../content/experiences.en.json';
import type { Duration } from '../../contracts/domain';

const { durationsSeconds: _durations, ...content } = bundled;
const durationsSeconds: readonly Duration[] = [60, 180, 300, null];
const registry = { ...content, durationsSeconds };

function freeze<T>(value: T): Readonly<T> {
  if (typeof value === 'object' && value !== null && !Object.isFrozen(value)) {
    Object.values(value).forEach(freeze);
    Object.freeze(value);
  }
  return value;
}
export const getContent = () => freeze(registry);
