// Quantize movement before it reaches the audio adapter. Never pass words or ink.
export function inkNote(x: number, y: number, speed: number) {
  const clamp = (n: number) => Math.max(0, Math.min(1, n));
  return {
    pitch: Math.round((1 - clamp(y)) * 9),
    pan: clamp(x) * 1.4 - 0.7,
    length: 1.8 - clamp(speed / 2) * 1.15,
  };
}
