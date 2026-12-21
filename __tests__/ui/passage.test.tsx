import { MusicProvider } from '../../src/ui/music';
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
  const remind = jest.fn().mockResolvedValue(true);
  const save = jest.fn().mockResolvedValue(undefined);
  const exit = jest.fn();
  await render(
    <Passage
      remind={remind}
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
  return { save, exit, remind };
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
  await fireEvent.press(screen.getByTestId('lake-continue'));
  expect(screen.getByRole('button', { name: 'Exit' })).toBeVisible();
  await press(action);
  expect(screen.queryByText('Return home')).toBeNull();
  expect(screen.getByText("You're free to put your phone down.")).toBeVisible();
  await press('Exit');
  expect(exit).toHaveBeenCalledTimes(1);
  expect(save).not.toHaveBeenCalled();
});
test('writing stays temporary until the separate boat confirmation', async () => {
  const { save } = await setup();
  await press('Write');
  await fireEvent.changeText(screen.getByLabelText('Thought'), 'Synthetic note');
  await press('Done');
  await press('Paper boat');
  await press('Continue with the boat');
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
  await press('Done');
  await press('Paper boat');
  await press('Continue with the boat');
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
  await press('Done');
  await press('Paper boat');
  await press('Continue with the boat');
  const art = screen.getByTestId('touch-surface');
  await fireEvent(art, 'trace', { nativeEvent: { phase: 'begin', x: 0.2, y: 0.5 } });
  await fireEvent(art, 'trace', { nativeEvent: { phase: 'end', x: 0.9, y: 0.5 } });
  expect(screen.getByText('Nothing was saved.')).toBeVisible();
  expect(save).not.toHaveBeenCalled();
});

test.each(['Stone', 'Knot', 'Rain', 'Lantern', 'Paper boat'])(
  '%s has optional questions and practice without saving',
  async (name) => {
    const { save } = await setup();
    await press(name);
    await fireEvent.press(screen.getByTestId('lake-continue'));
    await press('Explore');
    const question = screen.getByText(/\?$/).props.children;
    await press('Another question');
    expect(screen.queryByText(question)).toBeNull();
    await press('Try it');
    await press('Skip practice');
    expect(screen.getByRole('button', { name: 'Choose again' })).toBeVisible();
    expect(save).not.toHaveBeenCalled();
  },
);

test('sketch strokes play only when enabled and send only musical parameters', async () => {
  const adapter = {
    soundStatus: jest.fn().mockResolvedValue('playing'),
    configureSound: jest.fn().mockResolvedValue(undefined),
    playTone: jest.fn().mockResolvedValue(undefined),
    softTouch: jest.fn().mockResolvedValue(undefined),
  };
  let time = 0;
  const save = jest.fn();
  await render(
    <MusicProvider adapter={adapter} phase="dusk" weather="Mist" active visit={1}>
      <Passage
        now={() => time}
        save={save}
        exit={jest.fn()}
        help={jest.fn()}
        canSave
        allowText
        focus
        active
      />
    </MusicProvider>,
  );
  await press('Draw');
  const trace = (phase: string, y: number) =>
    fireEvent(screen.getByTestId('touch-surface'), 'trace', { nativeEvent: { phase, x: 0.5, y } });
  await trace('begin', 1);
  await trace('end', 1);
  expect(adapter.playTone).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('checkbox', { name: 'Drawing sounds' }));
  await trace('begin', 1);
  time = 50;
  await trace('move', 0.8);
  time = 200;
  await trace('move', 0);
  await trace('end', 0);
  expect(adapter.playTone.mock.calls).toEqual([
    ['ink', 0, 1.8, 0],
    ['ink', 9, expect.closeTo(0.65), 0],
  ]);
  expect(save).not.toHaveBeenCalled();
});

test('keeping a boat defaults to tomorrow and explains the voluntary return', async () => {
  const { save } = await setup();
  await press('Write');
  await fireEvent.changeText(screen.getByLabelText('Thought'), 'Synthetic boat');
  await press('Done');
  await press('Paper boat');
  await press('Continue with the boat');
  await press('Keep in Waiting Room');
  expect(screen.getByRole('radio', { name: 'Tomorrow' })).toBeSelected();
  expect(
    screen.getByText('Your boat will appear on Home when its time comes. A reminder is optional.'),
  ).toBeVisible();
  await press('Save thought');
  expect(save.mock.calls[0][0].revisitAt).toEqual(expect.any(String));
});

test('a one-minute boat starts its minute at explicit save', async () => {
  const { save } = await setup();
  await press('Write');
  await fireEvent.changeText(screen.getByLabelText('Thought'), 'Synthetic one minute');
  await press('Done');
  await press('Paper boat');
  await press('Continue with the boat');
  await press('Keep in Waiting Room');
  await fireEvent.press(screen.getByRole('radio', { name: 'In 1 minute' }));
  expect(save).not.toHaveBeenCalled();
  await press('Save thought');
  expect(save).toHaveBeenCalledWith(
    expect.objectContaining({ revisitAt: new Date(60000).toISOString() }),
    0,
  );
});

test('a boat alert requires a second choice and passes only the return time', async () => {
  const { save, remind } = await setup();
  await press('Write');
  await fireEvent.changeText(screen.getByLabelText('Thought'), 'Synthetic boat');
  await press('Done');
  await press('Paper boat');
  await press('Continue with the boat');
  await press('Keep in Waiting Room');
  await press('Save thought');
  expect(remind).not.toHaveBeenCalled();
  await press('Remind me when it returns');
  expect(remind.mock.calls).toEqual([[Date.parse(save.mock.calls[0][0].revisitAt)]]);
  await press('Cancel reminder');
  expect(remind).toHaveBeenLastCalledWith(null);
});

test('the first stone releases into stars without a draft or save', async () => {
  const { save } = await setup();
  await press('Continue with the stone');
  expect(screen.getByText('Hold the stone')).toBeVisible();
  const pad = screen.getByTestId('touch-surface');
  for (const phase of ['begin', 'end'])
    await fireEvent(pad, 'trace', { nativeEvent: { phase, x: 0.5, y: 0.5 } });
  expect(screen.getByTestId('constellation', { includeHiddenElements: true })).toBeOnTheScreen();
  expect(save).not.toHaveBeenCalled();
});
test('previewing a boat or a lantern keeps the same draft until the person releases it', async () => {
  const { save } = await setup();
  await press('Lantern');
  expect(screen.getByText('Continue with the lantern')).toBeVisible();
  await press('Write');
  await fireEvent.changeText(screen.getByLabelText('Thought'), 'Synthetic dusk');
  await press('Done');
  await press('Paper boat');
  await press('Write');
  expect(screen.getByDisplayValue('Synthetic dusk')).toBeVisible();
  await press('Done');
  await press('Continue with the boat');
  await press('Sail without saving');
  expect(save).not.toHaveBeenCalled();
});
