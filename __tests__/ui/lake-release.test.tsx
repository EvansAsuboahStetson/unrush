import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { ReduceMotion } from '../../src/ui/motion';
import { OtherSideView, type LakeState } from '../../src/features/other-side';
jest.mock('../../src/ui/passage-art', () => ({
  PassageArt: (props: unknown) => {
    mockArt(props);
    return null;
  },
}));
const mockArt = jest.fn();
const art = () => mockArt.mock.calls.at(-1)?.[0];
const press = async (name: string) => fireEvent.press(screen.getByRole('button', { name }));
const tick = async (n: number) => act(async () => void jest.advanceTimersByTime(n));
const label = 'Leave something on the lake';
beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
});
afterEach(() => jest.useRealTimers());
async function setup(boat = false, haptics = true, reduce = false) {
  const pulse = jest.fn();
  const base = {
    sound: false,
    muted: false,
    sensor: true,
    haptics,
    failed: false,
    seconds: 90 as const,
  };
  const view = (phase: LakeState['phase'], active = true, focused = true) => (
    <ReduceMotion.Provider value={reduce}>
      <OtherSideView
        state={{ ...base, phase }}
        focused={focused}
        active={active}
        exit={jest.fn()}
        help={jest.fn()}
        send={jest.fn()}
        pulse={pulse}
      />
    </ReduceMotion.Provider>
  );
  const mounted = await render(view('ready'));
  await press('Rain options');
  await fireEvent.press(screen.getByRole('checkbox', { name: label }));
  if (boat) await fireEvent.press(screen.getByRole('radio', { name: 'Paper boat' }));
  await fireEvent.changeText(screen.getByTestId('rain-draft'), 'Synthetic lake');
  return { pulse, show: (...args: Parameters<typeof view>) => mounted.rerender(view(...args)) };
}
test('boat stays inscribed through collapse and rain and leaves only at clear', async () => {
  const { show, pulse } = await setup(true);
  expect(art()).toMatchObject({ scene: 'boat', words: 'Synthetic lake', released: false });
  await press('Close options');
  expect(art().words).toBe('Synthetic lake');
  await show('raining');
  expect(art()).toMatchObject({ released: false, words: 'Synthetic lake' });
  await show('clear');
  expect(art().released).toBe(true);
  await tick(1650);
  expect(art().words).toBe('');
  await tick(1650);
  expect(screen.getByText('The boat drifted off with the rain.')).toBeVisible();
  expect(screen.queryByRole('button', { name: /save|waiting/i })).toBeNull();
  expect(pulse).not.toHaveBeenCalled();
});
test('lock removes words and delays the release until visible', async () => {
  const { show, pulse } = await setup();
  await show('raining');
  await show('clear', false);
  await tick(4000);
  expect(art()).toMatchObject({ words: '', released: false });
  expect(pulse).not.toHaveBeenCalled();
  await show('clear');
  expect(art().released).toBe(true);
  await tick(3500);
  expect(screen.getByText('The stone is resting under the water.')).toBeVisible();
  await show('clear', false);
  await show('clear');
  await tick(3500);
  expect(pulse).toHaveBeenCalledTimes(1);
});
test('reduce motion ends immediately and silent stone stays silent', async () => {
  const { show, pulse } = await setup(false, false, true);
  await show('clear');
  expect(screen.getByText('The stone is resting under the water.')).toBeVisible();
  expect(art().released).toBe(false);
  expect(pulse).not.toHaveBeenCalled();
});
test('deselection, blur and Exit discard the inscription', async () => {
  const { show } = await setup();
  const toggle = () => fireEvent.press(screen.getByRole('checkbox', { name: label }));
  await toggle();
  await toggle();
  expect(art().words).toBe('');
  await fireEvent.changeText(screen.getByTestId('rain-draft'), 'Synthetic again');
  await show('ready', true, false);
  await show('ready');
  expect(art().words).toBe('');
  await fireEvent.changeText(screen.getByTestId('rain-draft'), 'Synthetic final');
  await press('Exit');
  expect(screen.queryByDisplayValue('Synthetic final')).toBeNull();
});

test('a stone with haptics off releases without a pulse and the inscription is bounded', async () => {
  const { show, pulse } = await setup(false, false);
  await fireEvent.changeText(screen.getByTestId('rain-draft'), 'x'.repeat(95));
  expect(art().words).toHaveLength(64);
  await show('raining');
  await show('clear');
  await tick(3300);
  expect(pulse).not.toHaveBeenCalled();
  expect(screen.getByText('The stone is resting under the water.')).toBeVisible();
});

test('rain clears the ink without waiting for lift, and a new drawing is transient', async () => {
  const { show } = await setup();
  await fireEvent.press(screen.getByRole('checkbox', { name: 'Draw on the water' }));
  await act(async () => art().onTrace({ nativeEvent: { phase: 'begin', x: 0.3, y: 0.2 } }));
  await show('raining');
  expect(art().ink).toEqual([[[300, 200]]]);
  await tick(2400);
  expect(art().words.length).toBeGreaterThan(0);
  expect(art().words.length).toBeLessThan(14);
  await tick(2400);
  expect(art()).toMatchObject({ words: '', ink: [], released: false });
});
test('bedtime offers a long timer without automatically enabling sound', async () => {
  const send = jest.fn();
  await render(
    <OtherSideView
      focused
      exit={jest.fn()}
      help={jest.fn()}
      send={send}
      state={{
        phase: 'ready',
        sound: false,
        muted: false,
        sensor: true,
        haptics: false,
        failed: false,
        seconds: 90,
      }}
    />,
  );
  await press('Rain options');
  await press('15 minutes with a stone');
  expect(send).toHaveBeenCalledWith('900');
  expect(send).not.toHaveBeenCalledWith('sound');
  expect(screen.getByTestId('rain-draft')).toBeVisible();
});

test('Shoreline is reachable before release and from bedtime without saving or losing a draft', async () => {
  const shore = jest.fn().mockResolvedValue([]);
  const tools = {
    shore,
    postcard: jest.fn(),
    boatBell: jest.fn(),
    cancelBoat: jest.fn(),
    lakeRipple: jest.fn(),
  };
  await render(
    <OtherSideView
      tools={tools}
      focused
      exit={jest.fn()}
      help={jest.fn()}
      send={jest.fn()}
      state={{
        phase: 'ready',
        sound: false,
        muted: false,
        sensor: true,
        haptics: false,
        failed: false,
        seconds: 90,
      }}
    />,
  );
  await press('Rain options');
  await press('Shoreline');
  expect(art().scene).toBe('underwater');
  expect(shore.mock.calls).toEqual([['read']]);
  await press('Back');
  await press('15 minutes with a stone');
  await fireEvent.changeText(screen.getByTestId('rain-draft'), 'Synthetic');
  await press('Shoreline');
  expect(screen.getByRole('button', { name: 'Exit' })).toBeVisible();
  await fireEvent.press(screen.getByRole('checkbox', { name: 'Keep a shoreline' }));
  expect(shore).toHaveBeenCalledWith('enable');
  await press('Back');
  expect(screen.getByTestId('rain-draft').props.value).toBe('Synthetic');
});

test('postcard bridge excludes lake words, strokes and shoreline positions', async () => {
  const tools = {
    postcard: jest.fn().mockResolvedValue(undefined),
    shore: jest.fn().mockResolvedValue([134, 173, 234]),
    boatBell: jest.fn(),
    cancelBoat: jest.fn(),
    lakeRipple: jest.fn().mockResolvedValue(undefined),
  };
  const view = (phase: LakeState['phase']) => (
    <OtherSideView
      now={() => new Date(2026, 11, 2, 9).getTime()}
      tools={tools}
      focused
      exit={jest.fn()}
      help={jest.fn()}
      send={jest.fn()}
      state={{
        phase,
        sound: false,
        muted: false,
        sensor: true,
        haptics: false,
        failed: false,
        seconds: 90,
      }}
    />
  );
  const mounted = await render(view('ready'));
  await press('Rain options');
  await fireEvent.press(screen.getByRole('checkbox', { name: label }));
  await fireEvent.changeText(screen.getByTestId('rain-draft'), 'Synthetic private words');
  await mounted.rerender(view('clear'));
  await tick(3500);
  expect(tools.postcard).not.toHaveBeenCalled();
  await press('Share a lake postcard');
  const json = tools.postcard.mock.calls[0][0];
  expect(json).not.toContain('Synthetic private words');
  expect(json).not.toContain('[134,173,234]');
  const data = JSON.parse(json);
  expect(Object.keys(data).sort()).toEqual(['copy', 'reduced', 'scene']);
  expect(data.scene).toMatchObject({
    symbol: 'stone',
    caption: 'I left something here this morning.',
  });
});
