import { act, render, screen, fireEvent, waitFor } from '@testing-library/react-native';
import { AppState, type AppStateStatus } from 'react-native';
import { AppProvider } from '../../src/providers/AppProvider';
import { WaitingList } from '../../src/features/waiting';

const mockStore = {
  init: jest.fn(async () => {}),
  suspend: jest.fn(async () => {}),
  getSettings: jest.fn(async () => ({ onboardingAccepted: true })),
  listThoughts: jest.fn(async () => ({
    items: [{ id: '1', text: 'Synthetic export check' }],
    nextOffset: null,
  })),
  savedThoughts: jest.fn(async () => [{ id: '1', text: 'Synthetic export check' }]),
};
let mockCancel: (result: boolean) => void;
const mockPrivacy = {
  startCover: async () => {},
  reveal: async () => {},
  inspect: async () => ({ dbExists: true }),
  exportThoughts: jest.fn(
    () =>
      new Promise<boolean>((resolve) => {
        mockCancel = resolve;
      }),
  ),
};
jest.mock('../../src/storage/sqlite.ios', () => ({
  createIOSRepository: () =>
    new Proxy({}, { get: (_, key: keyof typeof mockStore) => mockStore[key] }),
}));
jest.mock('../../src/platform/privacy-cover.ios', () => ({ nativePrivacy: () => mockPrivacy }));
jest.mock('../../src/platform/runtime', () => ({ wallClock: { nowMs: () => 0 }, ids: {} }));
jest.mock('../../src/ui/passage-art', () => ({ PassageArt: () => null }));
jest.mock('expo-router', () => ({ useIsFocused: () => true }));

test('cancelling a picker across inactivity keeps the saved page and real background reopens storage', async () => {
  const events = jest.spyOn(AppState, 'addEventListener');
  try {
    await render(
      <AppProvider>
        <WaitingList />
      </AppProvider>,
    );
    const change = events.mock.calls.find(([event]) => event === 'change')![1] as (
      s: AppStateStatus,
    ) => void;
    const step = async (s: AppStateStatus) => act(async () => change(s));
    await screen.findByText('Synthetic export check');
    await fireEvent.press(screen.getByText('Export all thoughts'));
    await fireEvent.press(screen.getByText('Choose folder'));
    expect(mockPrivacy.exportThoughts).toHaveBeenCalledTimes(1);
    await step('inactive');
    expect(screen.queryByText(/Local storage is unavailable/)).toBeNull();
    expect(screen.queryByText('Synthetic export check')).toBeNull();
    await act(async () => mockCancel(false));
    await step('active');
    await screen.findByText('Synthetic export check');
    expect(mockStore.init).toHaveBeenCalledTimes(1);
    expect(mockStore.listThoughts).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('Copy saved.')).toBeNull();
    await step('background');
    expect(mockStore.suspend).toHaveBeenCalledTimes(1);
    await step('active');
    await waitFor(() => expect(mockStore.init).toHaveBeenCalledTimes(2));
    await screen.findByText('Synthetic export check');
    expect(mockStore.listThoughts).toHaveBeenCalledTimes(2);
  } finally {
    events.mockRestore();
  }
});
