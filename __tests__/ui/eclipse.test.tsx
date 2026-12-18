import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Eclipse } from '../../src/features/eclipse';
import { connectDuet } from '../../src/platform/eclipse';
import { PassageArt } from '../../src/ui/passage-art';
import { MusicProvider } from '../../src/ui/music';

jest.mock('../../src/ui/passage-art', () => ({ PassageArt: jest.fn(() => null) }));
jest.mock('../../src/platform/eclipse', () => ({ connectDuet: jest.fn() }));

test('both voices follow local consent, no echo, erase and pause discard marks', async () => {
  const send = jest.fn(() => true);
  const close = jest.fn();
  jest.mocked(connectDuet).mockReturnValue({ send, close });
  const playTone = jest.fn().mockResolvedValue(undefined);
  const adapter = {
    playTone,
    softTouch: jest.fn(),
    soundStatus: jest.fn(),
    configureSound: async () => 'playing',
  };
  const client = {
    post: jest.fn(),
    restore: jest.fn(),
    forget: jest.fn(),
    origin: 'https://example.invalid',
  };
  await render(
    <MusicProvider adapter={adapter} phase="night" weather="clear" active visit={1}>
      <Eclipse
        client={client}
        demo={false}
        peer="peer"
        voice={0}
        scene="world:quiet.eclipse.00.10"
        pulse={0}
        now={Date.now}
      />
    </MusicProvider>,
  );
  const [, , receive, status] = jest.mocked(connectDuet).mock.calls[0];
  const art = () => jest.mocked(PassageArt).mock.calls.at(-1)![0];
  const tap = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
  expect(art().onTrace).toBeUndefined();
  await act(async () => status('ready'));
  await act(async () => receive([700, 300, 1]));
  expect(art().trails).toContain('700,300');
  expect(playTone).not.toHaveBeenCalled();
  expect(send).not.toHaveBeenCalled();
  await tap('Hear music');
  await act(async () => receive([800, 100, 0]));
  await act(async () => art().onTrace!({ nativeEvent: { phase: 'begin', x: 0.14, y: 0.2 } }));
  expect(send).toHaveBeenCalledWith([140, 200, 1]);
  expect(playTone.mock.calls.map(([voice]) => voice)).toEqual(['world:orb1', 'world:orb0']);
  await tap('Erase mine');
  expect(send).toHaveBeenLastCalledWith([0, 0, 2]);
  expect(art().trails).not.toContain('140,200');
  expect(art().trails).toContain('800,100');
  await tap('Mute music');
  await act(async () => receive([900, 200, 1]));
  expect(playTone).toHaveBeenCalledTimes(2);
  await tap('Pause drawing');
  expect(art().trails).toBe('[]');
  expect(close).toHaveBeenCalled();
});
