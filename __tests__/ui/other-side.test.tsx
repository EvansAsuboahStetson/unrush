import { act, fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { OtherSideView } from '../../src/features/other-side';
import type { SurfaceAdapter } from '../../src/platform/surface.ios';
import { ReduceMotion } from '../../src/ui/motion';
import { MusicProvider, useMusic } from '../../src/ui/music';
import { Button } from '../../src/ui/primitives';

function fakeSurface() {
  let listener: ((z: number) => void) | undefined;
  const stop = jest.fn(() => {
    listener = undefined;
  });
  const surface = {
    watch: jest.fn((next: (z: number) => void) => {
      listener = next;
      return stop;
    }),
    hold: jest.fn(),
  } satisfies SurfaceAdapter;
  const tilt = async (z: number, samples = 3) => {
    for (let i = 0; i < samples; i += 1) await act(async () => listener?.(z));
  };
  return { surface, stop, tilt, watching: () => !!listener };
}

function adapter() {
  return {
    configureSound: jest.fn().mockResolvedValue('playing'),
    soundStatus: jest.fn().mockResolvedValue('playing'),
    playTone: jest.fn().mockResolvedValue(undefined),
    softTouch: jest.fn().mockResolvedValue(undefined),
    raindrop: jest.fn().mockResolvedValue(undefined),
  };
}

function Toggles() {
  const audio = useMusic();
  return (
    <>
      <Button label="music" onPress={() => audio.toggle('music')} />
      <Button label="haptics" onPress={() => audio.toggle('haptics')} />
    </>
  );
}

function wrap(audio: ReturnType<typeof adapter>, children: ReactNode, active = true, still = true) {
  return (
    <ReduceMotion.Provider value={still}>
      <MusicProvider adapter={audio} phase="night" weather="Clear" active={active} visit={0}>
        <Toggles />
        {children}
      </MusicProvider>
    </ReduceMotion.Provider>
  );
}

const button = (name: string) => screen.getByRole('button', { name });
const advance = (ms: number) => act(async () => void jest.advanceTimersByTime(ms));

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

test('turning over starts rain, takes the thought with it, and lifting clears the lake', async () => {
  const { surface, stop, tilt } = fakeSurface();
  const audio = adapter();
  const exit = jest.fn();
  let time = 0;
  const view = (
    <OtherSideView active now={() => time} surface={surface} exit={exit} help={jest.fn()} />
  );
  await render(wrap(audio, view, true, false));
  await fireEvent.press(button('music'));
  await fireEvent.press(button('haptics'));
  await fireEvent.press(screen.getByRole('checkbox', { name: 'Set something down first' }));
  await fireEvent.press(screen.getByRole('radio', { name: 'Stone' }));
  await fireEvent.changeText(screen.getByTestId('other-side-text'), 'the email I keep rewriting');

  await tilt(0.95, 2);
  expect(screen.queryByText("It's raining on the lake.")).toBeNull();
  await tilt(0.95, 1);
  expect(screen.getByText("It's raining on the lake.")).toBeVisible();
  expect(screen.queryByTestId('other-side-text')).toBeNull();
  expect(audio.playTone).toHaveBeenCalledWith('stone', 0, 0, 0);
  expect(surface.hold).toHaveBeenLastCalledWith(true);
  expect(audio.configureSound).toHaveBeenLastCalledWith(
    'night',
    'Clear',
    true,
    false,
    'other-side',
  );

  time = 4000;
  await advance(4000);
  expect(audio.raindrop.mock.calls.length).toBeGreaterThan(2);
  expect(screen.getByTestId('rain', { includeHiddenElements: true })).toBeTruthy();

  time = 30_000;
  await tilt(0.1, 1);
  expect(screen.getByText('The rain has stopped here.')).toBeVisible();
  expect(screen.getByText('The stone is resting under the water.')).toBeVisible();
  expect(screen.getByText('Nothing was saved.')).toBeVisible();
  expect(screen.queryByText('the email I keep rewriting')).toBeNull();
  expect(screen.getByTestId('wet-glass', { includeHiddenElements: true })).toBeTruthy();
  expect(surface.hold).toHaveBeenLastCalledWith(false);
  expect(stop).toHaveBeenCalled();
  // Lifting early is an ending, not an interruption: no chime and no pulses.
  expect(audio.playTone).not.toHaveBeenCalledWith('clearing', 0, 0, 0);
  const drops = audio.raindrop.mock.calls.length;
  await advance(5000);
  expect(audio.raindrop).toHaveBeenCalledTimes(drops);
  expect(audio.configureSound).toHaveBeenLastCalledWith(
    'night',
    'Clear',
    true,
    false,
    'after-rain',
  );

  await fireEvent.press(button('Done'));
  expect(exit).toHaveBeenCalledTimes(1);
});

test('a timed rain ends face down with one chime and two pulses, then clears on lift', async () => {
  const { surface, tilt } = fakeSurface();
  const audio = adapter();
  let time = 0;
  await render(
    wrap(audio, <OtherSideView active now={() => time} surface={surface} exit={jest.fn()} />),
  );
  await fireEvent.press(button('music'));
  await fireEvent.press(button('haptics'));
  await fireEvent.press(screen.getByRole('radio', { name: '1 minute' }));
  await tilt(0.95);
  time = 60_000;
  await advance(400);
  expect(
    screen.getByText("The rain has stopped. Lift your phone when you're ready."),
  ).toBeVisible();
  expect(audio.playTone).toHaveBeenCalledWith('clearing', 0, 0, 0);
  await advance(700);
  expect(audio.softTouch).toHaveBeenCalledTimes(2);
  expect(surface.hold).toHaveBeenLastCalledWith(true);
  await advance(10_000);
  expect(audio.softTouch).toHaveBeenCalledTimes(2);
  // Left face down after the signal, the phone may auto-lock again.
  await advance(50_000);
  expect(surface.hold).toHaveBeenLastCalledWith(false);
  expect(
    screen.getByText("The rain has stopped. Lift your phone when you're ready."),
  ).toBeVisible();

  await tilt(0.2, 1);
  expect(screen.getByText('The rain has stopped here.')).toBeVisible();
  expect(screen.queryByText('Nothing was saved.')).toBeNull();
  expect(audio.playTone.mock.calls.filter(([name]) => name === 'clearing')).toHaveLength(1);

  await fireEvent.press(button('Another rain'));
  expect(screen.getByRole('radio', { name: '1 minute' })).toBeChecked();
});

test('everything works without turning over, and nothing plays unless chosen', async () => {
  const audio = adapter();
  let time = 0;
  await render(wrap(audio, <OtherSideView active now={() => time} exit={jest.fn()} />));
  expect(screen.getByRole('radio', { name: '3 minutes' })).toBeChecked();
  expect(button('Exit')).toBeVisible();
  expect(screen.getByText(/Do not use the app while driving/)).toBeVisible();
  await fireEvent.press(button('Begin without turning over'));
  expect(screen.getByText("It's raining on the lake.")).toBeVisible();
  expect(button('Exit')).toBeVisible();
  // Reduce Motion keeps a still lake with no falling rain.
  expect(screen.queryByTestId('rain', { includeHiddenElements: true })).toBeNull();
  time = 5000;
  await advance(5000);
  expect(audio.raindrop).not.toHaveBeenCalled();
  expect(audio.configureSound).not.toHaveBeenCalledWith(
    expect.anything(),
    expect.anything(),
    true,
    expect.anything(),
    expect.anything(),
  );
  await fireEvent.press(button('Let the rain stop'));
  expect(screen.getByText('The rain has stopped here.')).toBeVisible();
  expect(screen.queryByTestId('wet-glass', { includeHiddenElements: true })).toBeNull();
  expect(audio.softTouch).not.toHaveBeenCalled();
});

test('the button path finishes a timed rain and signals it on screen', async () => {
  const audio = adapter();
  let time = 0;
  await render(wrap(audio, <OtherSideView active now={() => time} exit={jest.fn()} />));
  await fireEvent.press(button('haptics'));
  await fireEvent.press(screen.getByRole('radio', { name: '1 minute' }));
  await fireEvent.press(button('Begin without turning over'));
  time = 60_000;
  await advance(400);
  expect(screen.getByText('The rain has stopped here.')).toBeVisible();
  await advance(700);
  expect(audio.softTouch).toHaveBeenCalledTimes(2);
});

test('leaving the app discards the words and stops reading the sensor', async () => {
  const { surface, stop, watching } = fakeSurface();
  const audio = adapter();
  const view = (active: boolean) =>
    wrap(
      audio,
      <OtherSideView active={active} now={() => 0} surface={surface} exit={jest.fn()} />,
      active,
    );
  const { rerender } = await render(view(true));
  expect(watching()).toBe(true);
  await fireEvent.press(screen.getByRole('checkbox', { name: 'Set something down first' }));
  await fireEvent.changeText(screen.getByTestId('other-side-text'), 'private words');
  await rerender(view(false));
  expect(stop).toHaveBeenCalled();
  expect(watching()).toBe(false);
  await rerender(view(true));
  expect(screen.getByTestId('other-side-text').props.value).toBe('');
  expect(watching()).toBe(true);
});
