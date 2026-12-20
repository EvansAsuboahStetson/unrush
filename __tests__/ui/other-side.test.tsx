import { fireEvent, render, screen } from '@testing-library/react-native';
import { OtherSideView } from '../../src/features/other-side';

test('the lake is silent by default with a complete button path, even without motion hardware', async () => {
  const send = jest.fn();
  const exit = jest.fn();
  const props = { send, exit, help: jest.fn(), focused: true };
  const state = {
    seconds: 90 as const,
    haptics: false,
    sound: false,
    muted: false,
    sensor: false,
    failed: false,
  };
  const view = await render(<OtherSideView {...props} state={{ ...state, phase: 'ready' }} />);
  expect(send).not.toHaveBeenCalled();
  expect(screen.getByRole('button', { name: 'Exit' })).toBeVisible();
  await fireEvent.press(screen.getByText('Start without turning'));
  expect(send).toHaveBeenCalledWith('start');
  await view.rerender(<OtherSideView {...props} state={{ ...state, phase: 'raining' }} />);
  await fireEvent.press(screen.getByText('Clear the lake'));
  expect(send).toHaveBeenCalledWith('finish');
  await view.rerender(<OtherSideView {...props} state={{ ...state, phase: 'clear' }} />);
  expect(screen.getByText('The rain has stopped here.')).toBeVisible();
  expect(screen.queryByRole('textbox')).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Exit' }));
  expect(exit).toHaveBeenCalled();
});

test('rain requires its own opt-in and can be muted mid-exercise', async () => {
  const send = jest.fn();
  const props = { send, exit: jest.fn(), help: jest.fn(), focused: true };
  const state = {
    seconds: 90 as const,
    haptics: false,
    sound: false,
    muted: false,
    sensor: true,
    failed: false,
  };
  const view = await render(<OtherSideView {...props} state={{ ...state, phase: 'ready' }} />);
  expect(screen.getByText(/Turn your phone over/)).toBeVisible();
  expect(screen.getByText(/even when locked/)).toBeVisible();
  await fireEvent.press(screen.getByRole('checkbox', { name: 'Rain sound' }));
  expect(send).toHaveBeenCalledWith('sound');
  await view.rerender(
    <OtherSideView {...props} state={{ ...state, sound: true, phase: 'raining' }} />,
  );
  await fireEvent.press(screen.getByRole('checkbox', { name: 'Rain sound' }));
  expect(send).toHaveBeenCalledWith('mute');
  await fireEvent.press(screen.getByRole('button', { name: 'Help' }));
  expect(props.help).toHaveBeenCalled();
});

jest.mock('../../src/ui/passage-art', () => ({ PassageArt: () => null }));

test('options are voluntary, drafts disappear on lock and release, and no save is offered', async () => {
  const send = jest.fn();
  const props = { send, exit: jest.fn(), help: jest.fn(), focused: true };
  const state = {
    seconds: 90 as const,
    haptics: false,
    sound: false,
    muted: false,
    sensor: true,
    failed: false,
    phase: 'ready' as const,
  };
  const view = await render(<OtherSideView {...props} state={state} />);
  expect(screen.queryByText('Leave something on the lake')).toBeNull();
  await fireEvent.press(screen.getByText('Rain options'));
  await fireEvent.press(screen.getByRole('radio', { name: '3 minutes' }));
  expect(send).toHaveBeenCalledWith('180');
  await fireEvent.press(screen.getByText('Gentle haptics'));
  expect(send).toHaveBeenCalledWith('taps');
  await fireEvent.press(screen.getByText('Leave something on the lake'));
  await fireEvent.press(screen.getByRole('radio', { name: 'Paper boat' }));
  await fireEvent.changeText(screen.getByTestId('rain-draft'), 'Synthetic lake');
  await view.rerender(<OtherSideView {...props} state={state} active={false} />);
  await view.rerender(<OtherSideView {...props} state={state} />);
  expect(screen.getByTestId('rain-draft').props.value).toBe('');
  await fireEvent.changeText(screen.getByTestId('rain-draft'), 'Synthetic thought');
  await view.rerender(<OtherSideView {...props} state={{ ...state, phase: 'raining' }} />);
  expect(screen.queryByTestId('rain-draft')).toBeNull();
  await view.rerender(<OtherSideView {...props} state={{ ...state, phase: 'clear' }} />);
  expect(screen.queryByText('Synthetic thought')).toBeNull();
  expect(screen.queryByRole('button', { name: /save/i })).toBeNull();
  expect(screen.queryByTestId('wet-glass', { includeHiddenElements: true })).toBeNull();
  expect(send.mock.calls).toEqual([['180'], ['taps'], ['waitForLift']]);
});
