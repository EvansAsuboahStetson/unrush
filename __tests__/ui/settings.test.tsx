import { fireEvent, render, screen } from '@testing-library/react-native';
import { Alert } from 'react-native';
import { SettingsView } from '../../src/features/settings';

test('T11/T12/T17: Settings exposes disclosure, optional motion override and confirmed wipe', async () => {
  const wipe = jest.fn();
  const motion = jest.fn();
  const dialog = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  await render(
    <SettingsView
      storedMotion={false}
      canSave
      motion={motion}
      wipe={wipe}
      privacy={jest.fn()}
      help={jest.fn()}
    />,
  );
  expect(screen.getByText(/1.0.0-draft.11/)).toBeVisible();
  expect(screen.getByRole('button', { name: 'Privacy policy' })).toBeVisible();
  expect(screen.getByRole('button', { name: 'Help' })).toBeVisible();
  await fireEvent.press(screen.getByRole('checkbox', { name: 'Reduce motion' }));
  expect(motion).toHaveBeenCalledWith(true);
  await fireEvent.press(screen.getByRole('button', { name: 'Delete all local data' }));
  expect(wipe).not.toHaveBeenCalled();
  const actions = dialog.mock.calls[0][2];
  expect(actions?.[0].text).toBe('Cancel');
  expect(actions?.[1].style).toBe('destructive');
  actions?.[1].onPress?.();
  expect(wipe).toHaveBeenCalledTimes(1);
  dialog.mockRestore();
});
