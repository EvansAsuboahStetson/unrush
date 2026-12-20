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
    'Set something down',
    'See it differently',
    'Notice the moment',
    'Close my day',
    'My waiting room',
    'Settings',
    'Help',
  ]) {
    expect(screen.getByRole('button', { name })).toBeVisible();
  }
  await fireEvent.press(screen.getByRole('button', { name: 'See it differently' }));
  expect(choose).toHaveBeenCalledWith('perspective');
});

test('Home offers The other side as a direct choice', async () => {
  const open = jest.fn();
  await render(<HomeView choose={jest.fn()} open={open} />);
  await fireEvent.press(screen.getByRole('button', { name: 'Put the phone down' }));
  expect(open).toHaveBeenCalledWith('other-side');
});
