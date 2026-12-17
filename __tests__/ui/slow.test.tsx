import { fireEvent, render, screen } from '@testing-library/react-native';
import { SlowView } from '../../src/features/slow';

test('T07: default minute, safe choices and gentle foreground completion', async () => {
  let time = 0;
  const finish = jest.fn();
  const now = () => time;
  const { rerender } = await render(<SlowView active now={now} finish={finish} />);
  expect(screen.getByRole('radio', { name: '1 minute' })).toBeChecked();
  expect(screen.getByText(/Do not use the app while driving/)).toBeVisible();
  expect(screen.getAllByRole('radio')).toHaveLength(10);
  await fireEvent.press(screen.getByRole('button', { name: 'Start' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Pause' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Resume' }));
  await rerender(<SlowView active={false} now={now} finish={finish} />);
  time = 180000;
  await rerender(<SlowView active now={now} finish={finish} />);
  expect(screen.getByText('Your moment is complete.')).toBeVisible();
  expect(finish).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('button', { name: 'Finish' }));
  expect(finish).toHaveBeenCalledTimes(1);
});
