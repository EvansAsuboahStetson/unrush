import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import type { Thought } from '../../contracts/domain';
import { ReturnedBoat } from '../../src/features/returned-boat';
jest.mock('../../src/ui/passage-art', () => ({ PassageArt: () => null }));
jest.mock('expo-router', () => ({ useIsFocused: () => true, router: { replace: jest.fn() } }));
jest.mock('../../src/providers/AppProvider', () => ({ useApp: () => mockApp }));
const now = Date.parse('2027-01-01T12:00:00Z');
const due = new Date(now).toISOString();
const fixture: Thought = {
  id: 'test',
  origin: 'boat',
  text: 'Synthetic item',
  status: 'open',
  revisitAt: due,
  createdAt: due,
  updatedAt: due,
  nextStep: null,
  handledAt: null,
};
let row: Thought;
const mockApp = {
  backgrounds: 0,
  canSave: true,
  restLake: jest.fn(),
  deps: {
    clock: { nowMs: () => now },
    repository: {
      getThought: async () => row,
      updateThought: async (v: Thought) => {
        row = v;
      },
    },
  },
};
beforeEach(() => {
  jest.clearAllMocks();
  mockApp.backgrounds = 0;
  row = fixture;
});
test('rescheduled boat stays away after background', async () => {
  const { rerender } = await render(<ReturnedBoat id="test" />);
  await fireEvent.press(await screen.findByText('I need more time'));
  await fireEvent.press(screen.getByText('Sail back out'));
  await screen.findByText(/^Back on the lake until/);
  expect(Date.parse(row.revisitAt!)).toBeGreaterThan(now);
  mockApp.backgrounds++;
  await rerender(<ReturnedBoat id="test" />);
  expect(screen.queryByText(fixture.text)).toBeNull();
  expect(router.replace).toHaveBeenCalledWith('/home');
});
test.each<Partial<Thought>>([
  { origin: 'note' },
  { status: 'handled', handledAt: due },
  { revisitAt: null },
  { revisitAt: new Date(now + 1).toISOString() },
])('ineligible route returns home without exposing content %o', async (change) => {
  row = { ...fixture, ...change };
  await render(<ReturnedBoat id="test" />);
  expect(screen.queryByText(fixture.text)).toBeNull();
  expect(router.replace).toHaveBeenCalledWith('/home');
});
