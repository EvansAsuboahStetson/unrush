import { OtherSideView } from '../../src/features/other-side';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { ThoughtEditor } from '../../src/features/thought-editor';
import { FinishView } from '../../src/features/finish';
jest.mock('../../src/ui/passage-art', () => ({ PassageArt: () => null }));

test('T08: an explicit tomorrow save uses the next local 09:00', async () => {
  const at = new Date(2027, 2, 13, 23, 59, 45).getTime();
  const save = jest.fn().mockResolvedValue(undefined);
  await render(<ThoughtEditor tomorrow canSave save={save} cancel={jest.fn()} now={() => at} />);
  await fireEvent.changeText(screen.getByLabelText('Thought'), 'Synthetic item');
  await fireEvent.press(screen.getByRole('button', { name: 'Save for tomorrow' }));
  expect(save).toHaveBeenCalledWith(
    { text: 'Synthetic item', nextStep: null, revisitAt: new Date(2027, 2, 14, 9).toISOString() },
    at,
  );
});
test('T09: completion without pre-rating offers no post-rating', async () => {
  const home = jest.fn();
  await render(<FinishView before={null} home={home} />);
  expect(screen.queryByText('Return home')).toBeNull();
  expect(screen.getByText("You're free to put your phone down.")).toBeVisible();
  expect(home).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('button', { name: 'Exit' }));
  expect(home).toHaveBeenCalledTimes(1);
  expect(screen.getByRole('header', { name: 'A moment for yourself.' })).toBeVisible();
  expect(screen.queryByText('How rushed do you feel right now?')).toBeNull();
});

test('T09: an optional after-rating stays in the moment and offers no save', async () => {
  const home = jest.fn();
  await render(<FinishView before={0} home={home} />);
  await fireEvent.press(screen.getByText('5'));
  expect(screen.getByText("Ratings stay in this moment. Unrush doesn't save them.")).toBeVisible();
  expect(screen.queryByRole('button', { name: 'Save privately' })).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Exit' }));
  expect(home).toHaveBeenCalledTimes(1);
});

test('T08: closing the day uses the lake without opening the optional planner', async () => {
  const send = jest.fn(),
    plan = jest.fn();
  await render(
    <OtherSideView
      state={{
        phase: 'ready',
        sensor: true,
        seconds: 90,
        sound: false,
        haptics: false,
        failed: false,
        muted: false,
      }}
      send={send}
      plan={plan}
      exit={jest.fn()}
      help={jest.fn()}
      focused
    />,
  );
  expect(screen.queryByLabelText('Thought')).toBeNull();
  expect(screen.getByRole('button', { name: 'Exit' })).toBeVisible();
  for (const name of [
    'Shoreline',
    'Distant thunder',
    'Rain length',
    'Share a lake postcard',
    'Plan for tomorrow',
  ])
    expect(screen.queryByText(name)).toBeNull();
  await fireEvent.press(screen.getByText('Start without turning'));
  expect(send).toHaveBeenCalledWith('start');
  expect(plan).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByText('Rain options'));
  await fireEvent.press(screen.getByText('Plan for tomorrow'));
  expect(plan).toHaveBeenCalledTimes(1);
});
