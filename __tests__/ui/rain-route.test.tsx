import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { ReduceMotion } from '../../src/ui/motion';
import type { LakeState } from '../../src/features/other-side';
import OtherSide from '../../app/other-side';

let mockFocused = true;
let mockReport: (state: LakeState) => void;
jest.mock('expo', () => ({
  requireNativeModule: () => ({
    rainLake: (action: string) => mockSend(action),
    addListener: (_: string, listener: typeof mockReport) => {
      mockReport = listener;
      return { remove: jest.fn() };
    },
  }),
}));
jest.mock('expo-router', () => ({
  useIsFocused: () => mockFocused,
  useFocusEffect: (callback: () => () => void) => {
    const react = jest.requireActual<typeof import('react')>('react');
    const focused = mockFocused;
    react.useEffect(() => (focused ? callback() : undefined), [focused, callback]);
  },
}));
jest.mock('../../src/providers/AppProvider', () => ({ useApp: () => ({ active: true }) }));
jest.mock('../../src/ui/music', () => ({ useMusic: () => ({ haptics: true }) }));
jest.mock('../../src/ui/passage-art', () => ({ PassageArt: () => null }));
const mockSend = jest.fn<Promise<void>, [string]>().mockResolvedValue(undefined);
const state: LakeState = {
  phase: 'ready',
  seconds: 90,
  haptics: true,
  sound: false,
  sensor: true,
  muted: false,
  failed: false,
};
beforeEach(() => {
  mockFocused = true;
  mockSend.mockClear();
});

test('Help retains the inherited haptics choice and respects a local opt-out', async () => {
  const view = await render(<OtherSide />);
  const visitHelp = async () => {
    mockFocused = false;
    await view.rerender(<OtherSide />);
    mockFocused = true;
    await view.rerender(<OtherSide />);
  };
  await visitHelp();
  expect(mockSend.mock.calls.flat()).toEqual(['open', 'taps', 'close', 'open', 'taps']);
  await act(async () => mockReport(state));
  await fireEvent.press(screen.getByText('Rain options'));
  await fireEvent.press(screen.getByRole('checkbox', { name: 'Gentle haptics' }));
  await visitHelp();
  expect(mockSend.mock.calls.flat().slice(-3)).toEqual(['quiet', 'close', 'open']);
});

test('the native lift reveals wet glass when motion is enabled', async () => {
  await render(
    <ReduceMotion.Provider value={false}>
      <OtherSide />
    </ReduceMotion.Provider>,
  );
  await act(async () => mockReport({ ...state, phase: 'raining' }));
  const glass = () => screen.queryByTestId('wet-glass', { includeHiddenElements: true });
  expect(glass()).toBeNull();
  await act(async () => mockReport({ ...state, phase: 'clear' }));
  expect(glass()).not.toBeNull();
});

test('a delayed haptic failure cannot restart a running rain', async () => {
  let fail!: () => void;
  mockSend
    .mockImplementationOnce(async () => {})
    .mockImplementationOnce(
      () =>
        new Promise<void>((_, reject) => {
          fail = () => reject(new Error('unavailable'));
        }),
    );
  await render(<OtherSide />);
  await act(async () => mockReport({ ...state, phase: 'raining', sound: true, seconds: 180 }));
  await act(async () => fail());
  expect(screen.getByText('Clear the lake')).toBeVisible();
  expect(screen.getByRole('checkbox', { name: 'Rain sound' })).toBeChecked();
  expect(screen.getByText(/3 minutes/)).toBeVisible();
});
