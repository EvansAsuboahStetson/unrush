import { AccessibilityInfo } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { SlowView } from '../../src/features/slow';
import { MusicProvider, useMusic } from '../../src/ui/music';
import { Button } from '../../src/ui/primitives';

jest.mock('../../src/ui/passage-art', () => ({ PassageArt: () => null }));
test('T07: untimed default, optional minute, safe choices and gentle foreground completion', async () => {
  let time = 0;
  const finish = jest.fn();
  const now = () => time;
  const { rerender } = await render(<SlowView active now={now} finish={finish} />);
  await fireEvent.press(screen.getByRole('button', { name: 'Timer' }));
  expect(screen.getByRole('radio', { name: 'Untimed' })).toBeChecked();
  expect(screen.getByText(/Do not use the app while driving/)).toBeVisible();
  expect(screen.getAllByRole('radio')).toHaveLength(10);
  await fireEvent.press(screen.getByRole('radio', { name: '1 minute' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Start' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Pause' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Resume' }));
  await rerender(<SlowView active={false} now={now} finish={finish} />);
  time = 180000;
  await rerender(<SlowView active now={now} finish={finish} />);
  expect(screen.getByText('Your moment is complete.')).toBeVisible();
  expect(finish).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('button', { name: 'Skip' }));
  expect(finish).toHaveBeenCalledTimes(1);
});

test('world selection, optional countdown, pause and exit work with no swiping', async () => {
  const back = jest.fn();
  await render(<SlowView active now={() => 0} back={back} finish={jest.fn()} />);
  await fireEvent.press(screen.getByRole('radio', { name: 'Follow the light' }));
  expect(screen.getByText('Catching sunlight')).toBeVisible();
  await fireEvent.press(screen.getByRole('button', { name: 'Timer' }));
  await fireEvent.press(screen.getByRole('radio', { name: '1 minute' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Start' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Hide countdown' }));
  expect(screen.queryByText('1:00')).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Pause' }));
  expect(screen.getByRole('button', { name: 'Resume' })).toBeVisible();
  await fireEvent.press(screen.getByRole('button', { name: 'Exit' }));
  expect(back).toHaveBeenCalledTimes(1);
});

test.each([
  ['warm-drink', 'Stir the stars'],
  ['sky', 'Part the clouds'],
  ['texture', 'Brush the garden'],
  ['sounds', 'Play the next orb'],
  ['light', 'Focus the light'],
  ['unoccupied', 'Send a ripple'],
])('untimed %s has a no-gesture path with optional reflection', async (id, action) => {
  const finish = jest.fn();
  await render(<SlowView active invitation={id} now={() => 1} back={jest.fn()} finish={finish} />);
  await fireEvent.press(screen.getByRole('button', { name: 'Timer' }));
  await fireEvent.press(screen.getByRole('radio', { name: 'Untimed' }));
  const button = (name: string) => screen.getByRole('button', { name });
  await fireEvent.press(button('Start'));
  expect(screen.queryByRole('progressbar')).toBeNull();
  await fireEvent.press(button(action));
  await fireEvent.press(button('Reflect'));
  expect(button('Exit')).toBeVisible();
  await fireEvent.press(button('Back to moment'));
  await fireEvent.press(button('Done'));
  expect(screen.getByText('What did you notice?')).toBeVisible();
  await fireEvent.press(button('Skip'));
  expect(finish).toHaveBeenCalledTimes(1);
});

test.each([
  [false, 0],
  [true, 1],
])('haptics %s: %i completion pulses even after an interruption', async (haptics, touches) => {
  let time = 0;
  const now = () => time;
  const adapter = {
    soundStatus: jest.fn().mockResolvedValue('off'),
    configureSound: jest.fn().mockResolvedValue('off'),
    playTone: jest.fn().mockResolvedValue(undefined),
    softTouch: jest.fn().mockResolvedValue(undefined),
  };
  function Moment({ awake }: { awake: boolean }) {
    const audio = useMusic();
    return (
      <>
        <Button label="haptics" onPress={() => audio.toggle('haptics')} />
        <SlowView active={awake} now={now} finish={jest.fn()} />
      </>
    );
  }
  const view = (awake = true) => (
    <MusicProvider adapter={adapter} phase="day" weather="Clear" active={awake} visit={0}>
      <Moment awake={awake} />
    </MusicProvider>
  );
  const { rerender } = await render(view());
  if (haptics) await fireEvent.press(screen.getByRole('button', { name: 'haptics' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Timer' }));
  await fireEvent.press(screen.getByRole('radio', { name: '1 minute' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Start' }));
  await rerender(view(false));
  time = 60000;
  await rerender(view());
  expect(screen.getByText('Your moment is complete.')).toBeVisible();
  expect(adapter.softTouch).toHaveBeenCalledTimes(touches);

  // A brief interruption changes active without starting a new visit.
  await rerender(view(false));
  await rerender(view());
  expect(adapter.softTouch).toHaveBeenCalledTimes(touches);

  // Changing the preference later must not replay an old completion.
  await fireEvent.press(screen.getByRole('button', { name: 'haptics' }));
  expect(adapter.softTouch).toHaveBeenCalledTimes(touches);
});

describe('quiet controls', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });
  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
  });
  const wait = (ms: number) =>
    act(async () => {
      jest.advanceTimersByTime(ms);
    });
  const button = (name: string) => screen.getByRole('button', { name });
  test.each([true, false])(
    'controls follow touch without interrupting the world, timed %s',
    async (timed) => {
      jest.spyOn(AccessibilityInfo, 'isScreenReaderEnabled').mockResolvedValue(false);
      await render(<SlowView active now={Date.now} finish={jest.fn()} back={jest.fn()} />);
      if (timed) await fireEvent.press(button('Timer'));
      if (timed) await fireEvent.press(screen.getByRole('radio', { name: '1 minute' }));
      await fireEvent.press(button('Start'));
      await wait(3000);
      await fireEvent(screen.getByTestId('world-art'), 'touchStart');
      await wait(5000);
      expect(button('Pause')).toBeVisible();
      await fireEvent(screen.getByTestId('world-art'), 'touchEnd');
      await wait(4500);
      for (const name of ['Pause', 'Reflect', 'Hide countdown'])
        expect(screen.queryByRole('button', { name })).toBeNull();
      expect(screen.queryByRole('progressbar')).toBeNull();
      expect(button('Exit')).toBeVisible();
      expect(button('Done')).toBeVisible();
      await fireEvent(screen.getByTestId('world-art'), 'touchStart');
      await fireEvent(screen.getByTestId('world-art'), 'touchEnd');
      if (timed) expect(button('Hide countdown')).toBeVisible();
      await fireEvent.press(button('Pause'));
      await wait(5000);
      await fireEvent.press(button('Resume'));
      await fireEvent.press(button('Reflect'));
      await wait(5000);
      expect(button('Back to moment')).toBeVisible();
    },
  );
  test('returning after an interrupted hold gives a fresh interval', async () => {
    jest.spyOn(AccessibilityInfo, 'isScreenReaderEnabled').mockResolvedValue(false);
    const view = (active: boolean) => (
      <SlowView active={active} now={Date.now} finish={jest.fn()} />
    );
    const { rerender } = await render(view(true));
    await fireEvent.press(button('Start'));
    await fireEvent(screen.getByTestId('world-art'), 'touchStart');
    await rerender(view(false));
    await wait(90000);
    await rerender(view(true));
    await wait(2300);
    expect(button('Pause')).toBeVisible();
    await wait(1500);
    expect(screen.queryByRole('button', { name: 'Pause' })).toBeNull();
    expect(button('Done')).toBeVisible();
  });
  test('VoiceOver retains controls', async () => {
    jest.spyOn(AccessibilityInfo, 'isScreenReaderEnabled').mockResolvedValue(true);
    await render(<SlowView active now={Date.now} finish={jest.fn()} />);
    await fireEvent.press(button('Start'));
    await wait(6000);
    expect(button('Reflect')).toBeVisible();
  });
});

test.each(['warm-drink', 'sky', 'texture', 'sounds', 'light', 'unoccupied'])(
  'manual face down and carry from %s',
  async (id) => {
    const complete = jest.fn();
    const button = (name: string) => screen.getByRole('button', { name });
    await render(
      <SlowView
        invitation={id}
        now={Date.now}
        active
        back={jest.fn()}
        finish={jest.fn()}
        complete={complete}
      />,
    );
    await fireEvent.press(button('Try face down'));
    expect(button('Exit')).toBeVisible();
    expect(screen.getByText('The world keeps growing in silence.')).toBeVisible();
    await fireEvent.press(button('Lift phone'));
    await fireEvent.press(button('Done'));
    await fireEvent.press(button('Skip'));
    expect(complete).toHaveBeenCalledWith(
      ['warm-drink', 'sky', 'texture', 'sounds', 'light', 'unoccupied'].indexOf(id),
    );
  },
);

test('interruption discards the word before and during release', async () => {
  const complete = jest.fn();
  const button = (name: string) => screen.getByRole('button', { name });
  const view = (active: boolean) => (
    <SlowView
      active={active}
      now={Date.now}
      back={jest.fn()}
      finish={jest.fn()}
      complete={complete}
    />
  );
  const { rerender } = await render(view(true));
  await fireEvent.press(button('Start'));
  await fireEvent.press(button('Done'));
  await fireEvent.press(button('Use my own word'));
  await fireEvent.changeText(screen.getByTestId('notice-word'), 'Synthetic');
  await rerender(view(false));
  await rerender(view(true));
  expect(screen.queryByDisplayValue('Synthetic')).toBeNull();
  await fireEvent.press(button('Use my own word'));
  await fireEvent.changeText(screen.getByTestId('notice-word'), 'Synthetic');
  await fireEvent.press(button('Let it dissolve'));
  expect(screen.getByText('Synthetic')).toBeVisible();
  await rerender(view(false));
  await rerender(view(true));
  expect(screen.queryByText('Synthetic')).toBeNull();
  expect(button('Blue')).toBeVisible();
  expect(complete).not.toHaveBeenCalled();
});
