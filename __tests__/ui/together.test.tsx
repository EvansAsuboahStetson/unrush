import { fireEvent, render, screen } from '@testing-library/react-native';
import { Together } from '../../src/features/together';
jest.mock('../../src/ui/passage-art', () => ({ PassageArt: () => null }));
test('offline rehearsal requires two choices, two Eclipse actions and explicit name confirmation', async () => {
  const exit = jest.fn();
  const post = jest.fn();
  const now = () => 100;
  await render(
    <Together
      active
      exit={exit}
      now={now}
      help={jest.fn()}
      client={{
        post,
        restore: async () => null,
        forget: jest.fn(),
        origin: 'https://example.invalid',
      }}
    />,
  );
  const tap = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
  await tap('Try both roles offline');
  await fireEvent.press(screen.getByRole('radio', { name: 'Lantern' }));
  await tap('Vega');
  await tap('Choose this star');
  expect(screen.queryByText('Invite to Eclipse')).toBeNull();
  await tap('Switch to Vega');
  await tap('Sol');
  await tap('Choose this star');
  await tap('Invite to Eclipse');
  await tap('Switch to Sol');
  await tap('Join Eclipse');
  await tap('Send a glow');
  await tap('Reveal a chosen name');
  await fireEvent.changeText(screen.getByLabelText('Chosen name'), 'Sample');
  await tap('Review name');
  expect(screen.queryByText('Hide my name')).toBeNull();
  await tap('Share with Vega');
  await tap('Hide my name');
  await tap('End Eclipse');
  await tap('Exit');
  expect(post).not.toHaveBeenCalled();
  expect(exit).toHaveBeenCalled();
});

test('live connection requires explicit consent and loses the open view on background', async () => {
  const post = jest.fn().mockResolvedValue({ sky: { star: 0, peers: [], gift: 'Flower' } });
  const client = {
    post,
    restore: async () => 'https://example.invalid',
    forget: jest.fn(),
    origin: 'https://example.invalid',
  };
  const renderVisit = (active: boolean) => (
    <Together active={active} exit={jest.fn()} now={() => 0} help={jest.fn()} client={client} />
  );
  const { rerender } = await render(renderVisit(true));
  await fireEvent.press(screen.getByText('Open a private circle'));
  expect(screen.getByRole('button', { name: 'Return to my circle' })).toBeDisabled();
  expect(post).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByText('I agree to join Quiet Together'));
  await fireEvent.press(screen.getByText('Return to my circle'));
  expect(screen.getByText('Take mine back')).toBeVisible();
  await rerender(renderVisit(false));
  expect(post).toHaveBeenLastCalledWith('https://example.invalid', { op: 'rest' });
  await rerender(renderVisit(true));
  expect(screen.queryByText('Take mine back')).toBeNull();
  expect(screen.getByText('Open a private circle')).toBeVisible();
});

test('new members create a circle without seeing or supplying a service URL', async () => {
  const post = jest.fn().mockResolvedValue({ sky: { star: 0, peers: [] } });
  const client = {
    post,
    restore: async () => null,
    forget: jest.fn(),
    origin: 'https://example.invalid',
  };
  await render(<Together active exit={jest.fn()} now={() => 0} help={jest.fn()} client={client} />);
  await fireEvent.press(screen.getByText('Open a private circle'));
  expect(screen.queryByLabelText('Trusted circle server')).toBeNull();
  expect(screen.queryByText(/https:/)).toBeNull();
  expect(post).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByText('I agree to join Quiet Together'));
  await fireEvent.press(screen.getByText('Create a circle'));
  expect(post).toHaveBeenCalledWith(client.origin, { op: 'create' });
});
