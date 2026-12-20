import { fireEvent, render, screen } from '@testing-library/react-native';
import { SlowView } from '../../src/features/slow';
import { MusicProvider, useMusic } from '../../src/ui/music';
import { Button } from '../../src/ui/primitives';

jest.mock('../../src/ui/passage-art', () => ({ PassageArt: () => null }));
test('T07: default minute, safe choices and gentle foreground completion', async () => {
  let time = 0;
  const finish = jest.fn();
  const now = () => time;
  const { rerender } = await render(<SlowView active now={now} finish={finish} />);
  expect(screen.getByRole('radio', { name: '1 minute' })).toBeChecked();
  expect(screen.getByText(/Do not use the app while driving/)).toBeVisible();
  expect(screen.getAllByRole('radio')).toHaveLength(10);
  await fireEvent.press(screen.getByRole('button', { name: 'Start' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Pause' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Resume' }));
  await rerender(<SlowView active={false} now={now} finish={finish} />);
  time = 180000;
  await rerender(<SlowView active now={now} finish={finish} />);
  expect(screen.getByText('Your moment is complete.')).toBeVisible();
  expect(finish).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('button', { name: 'Finish' }));
  expect(finish).toHaveBeenCalledTimes(1);
});

test('world selection, optional countdown, pause and exit work with no swiping', async () => {
  const back = jest.fn();
  await render(<SlowView active now={() => 0} back={back} finish={jest.fn()} />);
  await fireEvent.press(screen.getByRole('radio', { name: 'Follow the light' }));
  expect(screen.getByText('Catching sunlight')).toBeVisible();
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
  await fireEvent.press(screen.getByRole('radio', { name: 'Untimed' }));
  const button = (name: string) => screen.getByRole('button', { name });
  await fireEvent.press(button('Start'));
  expect(screen.queryByRole('progressbar')).toBeNull();
  await fireEvent.press(button(action));
  await fireEvent.press(button('Reflect'));
  expect(button('Exit')).toBeVisible();
  await fireEvent.press(button('Back to moment'));
  await fireEvent.press(button('End early'));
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
    raindrop: jest.fn().mockResolvedValue(undefined),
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
