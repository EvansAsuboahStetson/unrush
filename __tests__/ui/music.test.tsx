import { fireEvent, render, screen } from '@testing-library/react-native';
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
    configureSound: jest.fn().mockResolvedValue(undefined),
    playTone: jest.fn().mockResolvedValue(undefined),
    softTouch: jest.fn(),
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
  expect(adapter.configureSound).toHaveBeenLastCalledWith('day', 'Rain', true, true);
  await press('touch');
  expect(adapter.playTone).toHaveBeenLastCalledWith('rain', 0, 0, 0);
  expect(adapter.softTouch).not.toHaveBeenCalled();
  await rerender(view(1, false));
  await rerender(view(1));
  expect(adapter.configureSound).toHaveBeenLastCalledWith('day', 'Clear', false, false);
});
