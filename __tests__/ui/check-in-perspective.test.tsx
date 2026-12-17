import { fireEvent, render, screen } from '@testing-library/react-native';
import { CheckInView } from '../../src/features/check-in';
import { PerspectiveView } from '../../src/features/perspective';

test('T02: skipping suggests slow, and an alternative keeps a rating of zero', async () => {
  const start = jest.fn();
  await render(<CheckInView start={start} />);
  await fireEvent.press(screen.getByRole('radio', { name: '0 · Not rushed' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Skip check-in' }));
  expect(screen.getByText('A small ordinary moment is a place to start.')).toBeVisible();
  await fireEvent.press(screen.getByRole('button', { name: 'See it differently' }));
  expect(start).toHaveBeenCalledWith('unsure', 0, 'perspective');
});
test('T06: prompts are optional, and background resets ephemeral reflection', async () => {
  const grounding = jest.fn();
  const { rerender } = await render(
    <PerspectiveView backgrounds={0} grounding={grounding} finish={jest.fn()} allowText />,
  );
  await fireEvent.press(screen.getByRole('radio', { name: 'An outside observer' }));
  expect(screen.getByText(/Describe what happened/)).toBeVisible();
  await fireEvent.changeText(
    screen.getByLabelText('Reflection (optional)'),
    'Synthetic reflection',
  );
  await rerender(
    <PerspectiveView backgrounds={1} grounding={grounding} finish={jest.fn()} allowText />,
  );
  expect(screen.queryByDisplayValue('Synthetic reflection')).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Try a grounding activity' }));
  expect(grounding).toHaveBeenCalled();
});
