import { fireEvent, render, screen } from '@testing-library/react-native';
import { Animated } from 'react-native';
import { ReduceMotion } from '../../src/ui/motion';
import { CheckInView } from '../../src/features/check-in';
import { PerspectiveView } from '../../src/features/perspective';

test('T02: skipping suggests slow, and an alternative keeps a rating of zero', async () => {
  const start = jest.fn();
  await render(<CheckInView start={start} />);
  expect(screen.queryByText('How rushed do you feel right now?')).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Skip check-in' }));
  expect(screen.getByText('A small ordinary moment is a place to start.')).toBeVisible();
  expect(screen.queryByText('See it differently')).toBeNull();
  await fireEvent.press(screen.getByText('Add a rating'));
  await fireEvent.press(screen.getByRole('radio', { name: '0 · Not rushed' }));
  await fireEvent.press(screen.getByText('Choose another experience'));
  await fireEvent.press(screen.getByRole('button', { name: 'See it differently' }));
  expect(start).toHaveBeenCalledWith('unsure', 0, 'perspective');
});
const perspectives = [
  ['A friend', /What would you want someone you care about/],
  ['An outside observer', /Which parts of the situation do you know/],
  ['A little distance in time', /What might still deserve your care/],
  ['Speak to yourself kindly', /Using your own name silently/],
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
  expect(screen.getByText(/Which parts of the situation do you know/)).toBeVisible();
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

test('T06: traverses the whole question bank and changes perspectives without completing or saving', async () => {
  const finish = jest.fn();
  await render(<PerspectiveView backgrounds={0} exit={jest.fn()} finish={finish} allowText />);
  await fireEvent.press(screen.getByRole('button', { name: 'A friend' }));
  expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled();
  for (let i = 1; i < 100; i++) {
    await fireEvent.press(screen.getByRole('button', { name: 'Another question' }));
  }
  expect(
    screen.getByText(
      'What simple words would you like to carry with you after you put the phone down?',
    ),
  ).toBeVisible();
  expect(screen.getByRole('button', { name: 'Another question' })).toBeDisabled();
  await fireEvent.press(screen.getByRole('button', { name: 'Previous' }));
  expect(
    screen.getByText('What would help you recognize when you have done enough for this moment?'),
  ).toBeVisible();
  expect(screen.getByRole('button', { name: 'Exit' })).toBeVisible();
  expect(screen.queryByTestId('perspective-reflection')).toBeNull();
  expect(finish).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('button', { name: 'Change perspective' }));
  await fireEvent.press(screen.getByRole('button', { name: 'A little distance in time' }));
  expect(screen.getByText('What might still deserve your care a month from now?')).toBeVisible();
});

test('T06: writing after changing question discards back to that same question', async () => {
  await render(<PerspectiveView backgrounds={0} exit={jest.fn()} finish={jest.fn()} allowText />);
  await fireEvent.press(screen.getByRole('button', { name: 'An outside observer' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Another question' }));
  const prompt =
    'What might someone notice if they could see what happened but could not hear your thoughts?';
  expect(screen.getByText(prompt)).toBeVisible();
  await fireEvent.press(screen.getByRole('button', { name: 'Write for a moment' }));
  await fireEvent.changeText(screen.getByTestId('perspective-reflection'), 'Synthetic check');
  await fireEvent.press(screen.getByRole('button', { name: 'Discard and return' }));
  expect(screen.getByText(prompt)).toBeVisible();
  await fireEvent.press(screen.getByRole('button', { name: 'Write for a moment' }));
  expect(screen.queryByDisplayValue('Synthetic check')).toBeNull();
});

test.each([true, false])(
  'T12: question navigation respects reduced motion=%s',
  async (reduceMotion) => {
    const timing = jest.spyOn(Animated, 'timing');
    try {
      await render(
        <ReduceMotion.Provider value={reduceMotion}>
          <PerspectiveView backgrounds={0} exit={jest.fn()} finish={jest.fn()} allowText />
        </ReduceMotion.Provider>,
      );
      await fireEvent.press(screen.getByRole('button', { name: 'A friend' }));
      timing.mockClear();
      await fireEvent.press(screen.getByRole('button', { name: 'Another question' }));
      expect(
        screen.getByText(
          'If a friend felt this way, what might you want to understand before offering advice?',
        ),
      ).toBeVisible();
      if (reduceMotion) expect(timing).not.toHaveBeenCalled();
      else
        expect(timing).toHaveBeenCalledWith(
          expect.anything(),
          expect.objectContaining({ useNativeDriver: true, duration: 320 }),
        );
    } finally {
      timing.mockRestore();
    }
  },
);

test('one mood tap suggests a single moment and Back drops a previous rating', async () => {
  const start = jest.fn();
  await render(<CheckInView start={start} back={jest.fn()} />);
  await fireEvent.press(screen.getByText("I'm drained"));
  expect(screen.getByText('The Other Side')).toBeVisible();
  await fireEvent.press(screen.getByText('Add a rating'));
  await fireEvent.press(screen.getByText('5'));
  await fireEvent.press(screen.getByText('Back'));
  await fireEvent.press(screen.getByText("I'm upset"));
  expect(screen.queryByText('The Other Side')).toBeNull();
  expect(start).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByText('See it differently'));
  expect(start).toHaveBeenCalledWith('upset', null, 'perspective');
});
