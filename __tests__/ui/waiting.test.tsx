import { fireEvent, render, screen } from '@testing-library/react-native';
import { ThoughtEditor } from '../../src/features/thought-editor';

test('T03–T05: editor validates, preserves draft on error, and retries one intent', async () => {
  const save = jest
    .fn()
    .mockRejectedValueOnce(new Error('synthetic write failure'))
    .mockResolvedValue(undefined);
  const abandon = jest.fn();
  await render(<ThoughtEditor save={save} cancel={abandon} now={() => 0} canSave />);
  await fireEvent.press(screen.getByRole('button', { name: 'Save thought' }));
  expect(save).not.toHaveBeenCalled();
  expect(screen.getByRole('alert')).toBeVisible();
  await fireEvent.changeText(screen.getByLabelText('Thought'), '  Synthetic item  ');
  await fireEvent.press(screen.getByRole('button', { name: 'Save thought' }));
  expect(screen.getByLabelText('Thought')).toHaveDisplayValue('  Synthetic item  ');
  expect(
    screen.getByText('Saved on this device. A date alone won’t send a reminder.'),
  ).toBeVisible();
  await fireEvent.press(screen.getByRole('button', { name: 'Save thought' }));
  expect(save.mock.calls[0]).toEqual(save.mock.calls[1]);
  expect(save.mock.calls[1][0]).toEqual({
    text: 'Synthetic item',
    nextStep: null,
    revisitAt: null,
  });
});
