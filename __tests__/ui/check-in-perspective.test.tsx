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
const perspectives = [
  ['A friend', /If someone you care about/],
  ['An outside observer', /Describe what happened/],
  ['A little distance in time', /What might you want to remember/],
  ['Speak to yourself kindly', /Using your own name/],
] as const;

test.each(perspectives)('T06: %s can finish without opening writing', async (title, prompt) => {
  const finish = jest.fn();
  await render(<PerspectiveView backgrounds={0} exit={jest.fn()} finish={finish} allowText />);
  expect(screen.queryByLabelText('Reflection (optional)')).toBeNull();
  expect(screen.getByRole('button', { name: 'Exit' })).toBeVisible();
  await fireEvent.press(screen.getByRole('button', { name: title }));
  expect(screen.getByRole('header', { name: 'See it differently' })).toBeVisible();
  expect(screen.getByText(prompt)).toBeVisible();
  expect(screen.queryByRole('button', { name: title })).toBeNull();
  expect(screen.queryByLabelText('Reflection (optional)')).toBeNull();
  expect(screen.getByRole('button', { name: 'Exit' })).toBeVisible();
  await fireEvent.press(screen.getByRole('button', { name: 'Finish' }));
  expect(finish).toHaveBeenCalledTimes(1);
});

test('T06: discarding optional writing returns to the selected prompt with a fresh draft', async () => {
  await render(<PerspectiveView backgrounds={0} exit={jest.fn()} finish={jest.fn()} allowText />);
  await fireEvent.press(screen.getByRole('button', { name: 'An outside observer' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Write for a moment' }));
  expect(screen.getByRole('button', { name: 'Exit' })).toBeVisible();
  await fireEvent.changeText(screen.getByTestId('perspective-reflection'), 'Synthetic draft');
  await fireEvent.press(screen.getByRole('button', { name: 'Discard and return' }));
  expect(screen.getByText(/Describe what happened/)).toBeVisible();
  await fireEvent.press(screen.getByRole('button', { name: 'Write for a moment' }));
  expect(screen.queryByDisplayValue('Synthetic draft')).toBeNull();
});

test('T06/R18: backgrounding clears the editor and offers the neutral grounding alternative', async () => {
  const exit = jest.fn();
  const finish = jest.fn();
  const { rerender } = await render(
    <PerspectiveView backgrounds={0} exit={exit} finish={finish} allowText />,
  );
  await fireEvent.press(screen.getByRole('button', { name: 'An outside observer' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Write for a moment' }));
  await fireEvent.changeText(screen.getByTestId('perspective-reflection'), 'Synthetic draft');
  await rerender(<PerspectiveView backgrounds={1} exit={exit} finish={finish} allowText />);
  expect(screen.queryByDisplayValue('Synthetic draft')).toBeNull();
  expect(screen.getByRole('header', { name: 'Would another point of view help?' })).toBeVisible();
  await fireEvent.press(screen.getByRole('button', { name: 'Try a grounding activity' }));
  expect(screen.getByText(/Notice the feel of an ordinary object/)).toBeVisible();
  expect(screen.queryByLabelText('Reflection (optional)')).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Exit' }));
  expect(exit).toHaveBeenCalledTimes(1);
});
