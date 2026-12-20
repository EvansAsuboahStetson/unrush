import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { MusicProvider, useMusic } from '../../src/ui/music';
import { Button } from '../../src/ui/primitives';
function Panel() {
  const audio = useMusic();
  return (
    <>
      <Button label="music" onPress={() => audio.toggle('music')} />
      <Button label="ink" onPress={() => audio.toggle('ink')} />
      <Button
        label="touch"
        onPress={() => {
          audio.note({ pitch: 3, length: 1, pan: 0 });
          audio.release('rain');
        }}
      />
    </>
  );
}
test('music and notes opt in separately, adapt to weather and reset after background', async () => {
  const adapter = {
    soundStatus: jest.fn().mockResolvedValue('playing'),
    configureSound: jest.fn().mockResolvedValue(undefined),
    playTone: jest.fn().mockResolvedValue(undefined),
    softTouch: jest.fn(),
    raindrop: jest.fn(),
  };
  const view = (visit = 0, active = true, weather = 'Clear') => (
    <MusicProvider adapter={adapter} phase="day" weather={weather} visit={visit} active={active}>
      <Panel />
    </MusicProvider>
  );
  const { rerender } = await render(view());
  const press = async (name: string) => fireEvent.press(screen.getByRole('button', { name }));
  await press('touch');
  expect(adapter.playTone).not.toHaveBeenCalled();
  await press('ink');
  await press('touch');
  expect(adapter.playTone).toHaveBeenCalledTimes(1);
  expect(adapter.playTone).toHaveBeenCalledWith('ink', 3, 1, 0);
  await press('music');
  await rerender(view(0, true, 'Rain'));
  expect(adapter.configureSound).toHaveBeenLastCalledWith('day', 'Rain', true, true, '');
  await press('touch');
  expect(adapter.playTone).toHaveBeenLastCalledWith('rain', 0, 0, 0);
  expect(adapter.softTouch).not.toHaveBeenCalled();
  await rerender(view(1, false));
  await rerender(view(1));
  expect(adapter.configureSound).toHaveBeenLastCalledWith('day', 'Clear', false, false, '');
});

function Status() {
  const audio = useMusic();
  return (
    <>
      <Panel />
      <Button
        label={
          audio.error ? 'failed' : audio.muted ? 'zero volume' : audio.playing ? 'playing' : 'idle'
        }
        onPress={() => {}}
      />
    </>
  );
}
test('native playback must advance before reporting success and zero volume is surfaced', async () => {
  let resolve!: (value: string) => void;
  const start = new Promise<string>((done) => {
    resolve = done;
  });
  const adapter = {
    soundStatus: jest.fn().mockResolvedValue('playing'),
    configureSound: jest
      .fn()
      .mockResolvedValue('off')
      .mockImplementationOnce(async () => 'off')
      .mockImplementationOnce(() => start),
    playTone: jest.fn(),
    softTouch: jest.fn(),
    raindrop: jest.fn(),
  };
  await render(
    <MusicProvider adapter={adapter} phase="night" weather="Clear" active visit={1}>
      <Status />
    </MusicProvider>,
  );
  await fireEvent.press(screen.getByRole('button', { name: 'music' }));
  expect(screen.getByRole('button', { name: 'idle' })).toBeVisible();
  await act(async () => {
    resolve('muted');
    await start;
  });
  expect(screen.getByRole('button', { name: 'zero volume' })).toBeVisible();
});
test('a failed player resets the switch and allows a successful retry', async () => {
  const adapter = {
    soundStatus: jest.fn().mockResolvedValue('playing'),
    configureSound: jest
      .fn()
      .mockResolvedValueOnce('off')
      .mockRejectedValueOnce(Error('no playback'))
      .mockResolvedValueOnce('off')
      .mockResolvedValue('playing'),
    playTone: jest.fn(),
    softTouch: jest.fn(),
    raindrop: jest.fn(),
  };
  await render(
    <MusicProvider adapter={adapter} phase="day" weather="Clear" active visit={1}>
      <Status />
    </MusicProvider>,
  );
  await fireEvent.press(screen.getByRole('button', { name: 'music' }));
  expect(screen.getByRole('button', { name: 'failed' })).toBeVisible();
  await fireEvent.press(screen.getByRole('button', { name: 'music' }));
  expect(screen.getByRole('button', { name: 'playing' })).toBeVisible();
});

function WorldPanel() {
  const audio = useMusic();
  const note = { pitch: 4, length: 1, pan: 0.2 };
  return (
    <>
      <Button label="orchestra" onPress={() => audio.setWorld('sounds')} />
      <Button label="music" onPress={() => audio.toggle('music')} />
      <Button label="chord" onPress={() => audio.playWorld('orb1-chord', note)} />
      <Button label="silence" onPress={() => audio.playWorld('quiet', note)} />
    </>
  );
}

test('switching worlds is silent by default and the dark orb mutes an active mix', async () => {
  const adapter = {
    soundStatus: jest.fn().mockResolvedValue('playing'),
    configureSound: jest.fn().mockResolvedValue('playing'),
    playTone: jest.fn().mockResolvedValue(undefined),
    softTouch: jest.fn(),
    raindrop: jest.fn(),
  };
  await render(
    <MusicProvider adapter={adapter} phase="night" weather="Mist" visit={0} active>
      <WorldPanel />
    </MusicProvider>,
  );
  const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
  await press('orchestra');
  await press('chord');
  expect(adapter.playTone).not.toHaveBeenCalled();
  await press('music');
  expect(adapter.configureSound).toHaveBeenLastCalledWith('night', 'Mist', true, false, 'sounds');
  await press('chord');
  expect(adapter.playTone).toHaveBeenCalledWith('world:orb1-chord', 4, 1, 0.2);
  await press('silence');
  await press('chord');
  expect(adapter.playTone).toHaveBeenCalledTimes(1);
  expect(adapter.configureSound).toHaveBeenLastCalledWith('night', 'Mist', false, false, 'sounds');
});
