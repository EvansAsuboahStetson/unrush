import { act, render, screen } from '@testing-library/react-native';
import Home from '../../app/home';
jest.mock('expo-router', () => ({
  useFocusEffect: (callback: () => void) =>
    jest.requireActual<typeof import('react')>('react').useEffect(callback, [callback]),
  useIsFocused: () => true,
}));
jest.mock('../../src/providers/AppProvider', () => ({ useApp: () => mockApp }));
jest.mock('../../src/ui/passage-art', () => ({ PassageArt: () => null }));
const mockApp = {
  canSave: true,
  endSession: jest.fn(),
  lakeResting: false,
  deps: {
    clock: { nowMs: () => Date.now() },
    repository: {
      lake: jest.fn(async (at: number) =>
        at >= 60000 ? { returned: 'boat', held: false } : { returned: null, held: true },
      ),
    },
  },
};
test('a boat arrives while Home remains open and checks stop after arrival', async () => {
  jest.useFakeTimers({ now: 0 });
  try {
    const view = await render(<Home />);
    expect(screen.queryByText('A paper boat came back')).toBeNull();
    await act(async () => {
      await jest.advanceTimersByTimeAsync(65000);
    });
    expect(screen.getByText('A paper boat came back')).toBeVisible();
    const calls = mockApp.deps.repository.lake.mock.calls.length;
    await act(async () => {
      await jest.advanceTimersByTimeAsync(60000);
    });
    expect(mockApp.deps.repository.lake).toHaveBeenCalledTimes(calls);
    await view.unmount();
  } finally {
    jest.useRealTimers();
  }
});
test('background stops checks and resuming rechecks a now-due boat', async () => {
  jest.useFakeTimers({ now: 0 });
  const lake = mockApp.deps.repository.lake;
  lake.mockClear();
  try {
    const view = await render(<Home />);
    mockApp.canSave = false;
    await view.rerender(<Home />);
    await act(async () => {
      await jest.advanceTimersByTimeAsync(62000);
    });
    expect(lake).toHaveBeenCalledTimes(1);
    mockApp.canSave = true;
    await view.rerender(<Home />);
    expect(screen.getByText('A paper boat came back')).toBeVisible();
    await view.unmount();
  } finally {
    mockApp.canSave = true;
    jest.useRealTimers();
  }
});
