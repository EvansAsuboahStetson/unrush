import { fireEvent, render, screen } from '@testing-library/react-native';
import { Shore } from '../../src/features/shore';
import { MusicProvider } from '../../src/ui/music';

jest.mock('../../src/ui/passage-art', () => ({ PassageArt: () => null }));

test('a live Shore dive filters only opted-in music and leaving restores the surface', async () => {
  const adapter = {
    configureSound: jest.fn().mockResolvedValue('playing'),
    scoreActivity: jest.fn().mockResolvedValue(undefined),
    soundStatus: jest.fn().mockResolvedValue('playing'),
    playTone: jest.fn(),
    softTouch: jest.fn(),
  };
  const shore = (live: boolean) => (
    <MusicProvider adapter={adapter} phase="night" weather="Rain" active visit={1}>
      <Shore live={live} read={async () => []} exit={jest.fn()} help={jest.fn()} list={jest.fn()} />
    </MusicProvider>
  );
  const view = await render(shore(true));
  const press = async (name: string) => fireEvent.press(screen.getByRole('button', { name }));
  await fireEvent(screen.getByText('My waiting room'), 'touchStart');
  expect(adapter.scoreActivity).not.toHaveBeenCalled();
  await press('Turn music on');
  await fireEvent(screen.getByText('My waiting room'), 'touchStart');
  expect(adapter.scoreActivity).toHaveBeenCalledWith();
  await press('Beneath the surface');
  expect(adapter.configureSound).toHaveBeenLastCalledWith(
    'night',
    'Rain',
    true,
    false,
    'underwater',
  );
  await view.rerender(shore(false));
  expect(adapter.configureSound).toHaveBeenLastCalledWith('night', 'Rain', true, false, '');
  await view.rerender(shore(true));
  await press('Return to the surface');
  expect(adapter.configureSound).toHaveBeenLastCalledWith('night', 'Rain', true, false, '');
});
