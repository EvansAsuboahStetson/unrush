import { fireEvent, render, screen } from '@testing-library/react-native';
import { Passage } from '../../src/features/passage';
jest.mock('../../src/ui/passage-art', () => ({
  PassageArt: (props: { onTrace?: unknown }) => {
    const { View } = jest.requireActual<typeof import('react-native')>('react-native');
    return props.onTrace ? <View testID="touch-surface" {...props} /> : null;
  },
}));
const press = async (name: string) => fireEvent.press(screen.getByRole('button', { name }));
const setup = async () => {
  const save = jest.fn().mockResolvedValue(undefined);
  const exit = jest.fn();
  await render(
    <Passage
      now={() => 0}
      save={save}
      exit={exit}
      help={jest.fn()}
      canSave
      allowText
      focus
      active
    />,
  );
  return { save, exit };
};
test.each([
  ['Stone', 'Let it sink'],
  ['Knot', 'Let it unravel'],
  ['Rain', 'Wash it away'],
  ['Lantern', 'Let it rise'],
  ['Paper boat', 'Sail without saving'],
])('%s finishes empty without a save', async (name, action) => {
  const { save, exit } = await setup();
  expect(screen.queryByLabelText('Thought')).toBeNull();
  await press(name);
  expect(screen.getByRole('button', { name: 'Exit' })).toBeVisible();
  await press(action);
  await press('Return home');
  expect(exit).toHaveBeenCalledTimes(1);
  expect(save).not.toHaveBeenCalled();
});
test('writing stays temporary until the separate boat confirmation', async () => {
  const { save } = await setup();
  await press('Write');
  await fireEvent.changeText(screen.getByLabelText('Thought'), 'Synthetic note');
  await press('Paper boat');
  await press('Keep in Waiting Room');
  expect(save).not.toHaveBeenCalled();
  await press('Save thought');
  expect(save).toHaveBeenCalledWith(expect.objectContaining({ text: 'Synthetic note' }), 0);
  expect(screen.getByText('Saved in your Waiting Room.')).toBeVisible();
});

test('a sketch can sail without saving or be kept by explicit confirmation', async () => {
  const { save } = await setup();
  await press('Draw');
  const pad = screen.getByTestId('touch-surface');
  await fireEvent(pad, 'trace', { nativeEvent: { phase: 'begin', x: 0.4, y: 0.2 } });
  await fireEvent(pad, 'trace', { nativeEvent: { phase: 'end', x: 0.4, y: 0.2 } });
  await press('Paper boat');
  await press('Keep in Waiting Room');
  await press('Cancel');
  expect(save).not.toHaveBeenCalled();
  await press('Keep in Waiting Room');
  await press('Save thought');
  expect(save).toHaveBeenCalledWith(
    expect.objectContaining({ drawing: '[[[400,200]]]', text: 'Drawing' }),
    0,
  );
});

test('a swipe on the boat discards a written draft without opening the editor', async () => {
  const { save } = await setup();
  await press('Write');
  await fireEvent.changeText(screen.getByLabelText('Thought'), 'Synthetic boat');
  await press('Paper boat');
  const art = screen.getByTestId('touch-surface');
  await fireEvent(art, 'trace', { nativeEvent: { phase: 'begin', x: 0.2, y: 0.5 } });
  await fireEvent(art, 'trace', { nativeEvent: { phase: 'end', x: 0.9, y: 0.5 } });
  expect(screen.getByText('Nothing was saved.')).toBeVisible();
  expect(save).not.toHaveBeenCalled();
});
