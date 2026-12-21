import { SkyProvider } from '../../src/ui/atmosphere';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { WelcomeView, HomeView } from '../../src/features/shell';

test('T01: adult assent is required and decline performs no save', async () => {
  const accept = jest.fn();
  await render(<WelcomeView busy={false} accept={accept} />);
  expect(screen.getByRole('button', { name: 'Continue' })).toBeDisabled();
  await fireEvent.press(screen.getByRole('button', { name: 'Decline' }));
  expect(accept).not.toHaveBeenCalled();
  expect(screen.getByRole('header', { name: 'Unrush is for adults' })).toBeVisible();
});

test('T01/T12: Home offers every core experience and an optional check-in', async () => {
  const choose = jest.fn();
  await render(<HomeView choose={choose} open={jest.fn()} />);
  for (const name of [
    'I need a moment',
    'The Other Side',
    'Set something down',
    'See it differently',
    'Notice the moment',
    'The Shore',
    'Change sky',
    'Settings',
    'Help',
  ]) {
    expect(screen.getByRole('button', { name })).toBeVisible();
  }
  await fireEvent.press(screen.getByRole('button', { name: 'See it differently' }));
  expect(choose).toHaveBeenCalledWith('perspective');
});

test('Home leads to real saved boats through The Shore', async () => {
  const open = jest.fn();
  await render(<HomeView open={open} choose={jest.fn()} />);
  await fireEvent.press(screen.getByRole('button', { name: 'The Shore' }));
  expect(open).toHaveBeenCalledWith('shore');
  expect(screen.queryByText('Saved thoughts')).toBeNull();
});

test('the sky switch returns to local time and the same lake entrance', async () => {
  const choose = jest.fn();
  const open = jest.fn();
  const now = () => new Date(2026, 8, 3, 13).getTime();
  await render(
    <SkyProvider active now={now}>
      <HomeView open={open} choose={choose} />
    </SkyProvider>,
  );
  expect(screen.getByText('Set something down')).toBeVisible();
  await fireEvent.press(screen.getByLabelText('Change sky'));
  await fireEvent.press(screen.getByText('The Other Side'));
  expect(open).toHaveBeenCalledWith('other-side');
  await fireEvent.press(screen.getByText('Set something down'));
  expect(choose).toHaveBeenCalledWith('waiting');
  await fireEvent.press(screen.getByLabelText('Change sky'));
  await fireEvent.press(screen.getByText('The Other Side'));
  expect(open).toHaveBeenCalledTimes(2);
});

test.each([0, 1, 2, 3, 4, 5])('Home shows the transient trace for world %i', async (index) => {
  const view = (trace?: number) => <HomeView choose={jest.fn()} open={jest.fn()} trace={trace} />;
  const { rerender } = await render(view(index));
  expect(screen.getByTestId('notice-trace', { includeHiddenElements: true })).toBeTruthy();
  await rerender(view());
  expect(screen.queryByTestId('notice-trace', { includeHiddenElements: true })).toBeNull();
});
