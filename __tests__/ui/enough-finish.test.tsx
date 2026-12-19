import { DayClose } from '../../src/features/day-close';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { ThoughtEditor } from '../../src/features/thought-editor';
import { FinishView } from '../../src/features/finish';
import { completeSession } from '../../src/application/session';

test('T08: an explicit tomorrow save uses the next local 09:00', async () => {
  const at = Date.parse('2027-03-13T23:59:45-05:00');
  const save = jest.fn().mockResolvedValue(undefined);
  await render(<ThoughtEditor tomorrow canSave save={save} cancel={jest.fn()} now={() => at} />);
  await fireEvent.changeText(screen.getByLabelText('Thought'), 'Synthetic item');
  await fireEvent.press(screen.getByRole('button', { name: 'Save for tomorrow' }));
  expect(save).toHaveBeenCalledWith(
    { text: 'Synthetic item', nextStep: null, revisitAt: '2027-03-14T13:00:00.000Z' },
    at,
  );
});
test('T09: completion without pre-rating offers no post-rating', async () => {
  const home = jest.fn(),
    save = jest.fn();
  await render(<FinishView before={null} home={home} save={save} canSave />);
  expect(screen.queryByText('Return home')).toBeNull();
  expect(screen.getByText("You're free to put your phone down.")).toBeVisible();
  expect(home).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('button', { name: 'Exit' }));
  expect(home).toHaveBeenCalledTimes(1);
  expect(save).not.toHaveBeenCalled();
  expect(screen.getByRole('header', { name: 'A moment for yourself.' })).toBeVisible();
  expect(screen.queryByText('How rushed do you feel right now?')).toBeNull();
});
test('T09: both integers and explicit consent are required, including zero', async () => {
  const saveRatingPair = jest.fn();
  const deps = { repository: { saveRatingPair }, clock: { nowMs: () => 0 } };
  const before = {
    id: 'fixture',
    mood: 'unsure',
    experience: 'slow',
    before: 0,
    startedAt: '1970-01-01T00:00:00.000Z',
  } as const;
  expect(await completeSession(before, 10, false, deps)).toBe('skipped');
  expect(await completeSession(before, undefined, true, deps)).toBe('skipped');
  expect(await completeSession({ ...before, before: null }, 10, true, deps)).toBe('skipped');
  expect(saveRatingPair).not.toHaveBeenCalled();
  expect(await completeSession(before, 10, true, deps)).toBe('saved');
  expect(saveRatingPair).toHaveBeenCalledWith({
    id: 'fixture',
    experience: 'slow',
    before: 0,
    after: 10,
    contentVersion: '1.0.0-draft.5',
    createdAt: '1970-01-01T00:00:00.000Z',
  });
});

test('all finishes can exit without saving an optional rating', async () => {
  const home = jest.fn(),
    save = jest.fn();
  await render(<FinishView before={0} home={home} save={save} canSave />);
  await fireEvent.press(screen.getByText('5'));
  await fireEvent.press(screen.getByRole('button', { name: 'Exit' }));
  expect(home).toHaveBeenCalledTimes(1);
  expect(save).not.toHaveBeenCalled();
});

test('T08: closing the day is available before opening the optional editor', async () => {
  const finish = jest.fn(),
    edit = jest.fn();
  await render(<DayClose finish={finish} edit={edit} exit={jest.fn()} help={jest.fn()} focus />);
  expect(screen.queryByLabelText('Thought')).toBeNull();
  expect(screen.getByRole('button', { name: 'Exit' })).toBeVisible();
  await fireEvent.press(screen.getByRole('button', { name: 'Close my day' }));
  expect(finish).toHaveBeenCalledTimes(1);
  expect(edit).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByText('Plan for tomorrow'));
  expect(edit).toHaveBeenCalledTimes(1);
});
