import { fireEvent, render, screen } from '@testing-library/react-native';
import type { Thought } from '../../contracts/domain';
import { resolveRevisit } from '../../src/domain/revisit';
import { HomeView } from '../../src/features/shell';
import { ReturnedBoatView } from '../../src/features/returned-boat';

jest.mock('../../src/ui/passage-art', () => ({
  PassageArt: ({ scene, active }: { scene: string; active: boolean }) => {
    const { View } = jest.requireActual('react-native');
    return <View testID={scene} accessibilityState={{ disabled: !active }} />;
  },
}));

const now = Date.parse('2027-03-14T13:30:00.000Z');
const boat: Thought = {
  id: 'boat',
  text: "I'm worried about tomorrow's conversation.",
  nextStep: 'Write one opening line',
  revisitAt: '2027-03-14T13:00:00.000Z',
  status: 'open',
  origin: 'boat',
  createdAt: '2027-03-14T02:00:00.000Z',
  updatedAt: '2027-03-14T02:00:00.000Z',
  handledAt: null,
};
const press = async (name: string) => fireEvent.press(screen.getByRole('button', { name }));
async function setup(failing = false) {
  const action = () =>
    failing
      ? jest.fn().mockRejectedValue(new Error('synthetic write failure'))
      : jest.fn().mockResolvedValue(undefined);
  const props = {
    dock: action(),
    sail: action(),
    lighten: action(),
    letGo: action(),
    home: jest.fn(),
  };
  await render(<ReturnedBoatView boat={boat} now={() => now} help={jest.fn()} focus {...props} />);
  return props;
}
const untouched = (props: Awaited<ReturnType<typeof setup>>) =>
  [props.dock, props.sail, props.lighten, props.letGo].every((fn) => !fn.mock.calls.length);

test('the boat unfolds its thought and can be left without any choice', async () => {
  const props = await setup();
  expect(screen.getByText(boat.text)).toBeVisible();
  expect(screen.getByText('What would you like to do with this now?')).toBeVisible();
  for (const name of [
    "I'm ready to handle it",
    'I need more time',
    "It doesn't feel as heavy anymore",
    'Let it go',
  ])
    expect(screen.getByRole('button', { name })).toBeVisible();
  await press('Exit');
  expect(props.home).toHaveBeenCalledTimes(1);
  expect(untouched(props)).toBe(true);
});

test('ready to handle it brings the boat ashore with an editable next step', async () => {
  const props = await setup();
  await press("I'm ready to handle it");
  expect(screen.getByLabelText('Next step (optional)')).toHaveDisplayValue(boat.nextStep!);
  await fireEvent.changeText(screen.getByLabelText('Next step (optional)'), 'Call at noon');
  await press('Bring it ashore');
  expect(screen.getByTestId('boat:ready')).toBeEnabled();
  expect(props.dock).toHaveBeenCalledWith('Call at noon');
  expect(screen.getByText("It's ashore in your Waiting Room.")).toBeVisible();
});

test('needing more time sails the boat back out to a chosen time', async () => {
  const props = await setup();
  await press('I need more time');
  expect(screen.queryByRole('radio', { name: 'No date' })).toBeNull();
  expect(screen.getByRole('radio', { name: 'Tomorrow' })).toBeSelected();
  await fireEvent.press(screen.getByRole('radio', { name: 'Later today' }));
  await fireEvent.press(screen.getByRole('radio', { name: 'Tomorrow' }));
  await press('Sail back out');
  expect(props.sail).toHaveBeenCalledWith(resolveRevisit('tomorrow', now));
  expect(screen.getByText(/^Back on the lake until /)).toBeVisible();
});

test('feeling lighter keeps the thought under Handled', async () => {
  const props = await setup();
  await press("It doesn't feel as heavy anymore");
  expect(props.lighten).toHaveBeenCalledTimes(1);
  expect(screen.getByText("Lighter now. It's kept under Handled.")).toBeVisible();
});

test('letting go deletes nothing until the separate confirmation', async () => {
  const props = await setup();
  await press('Let it go');
  expect(screen.getByText('Let this boat go? It will be deleted from this iPhone.')).toBeVisible();
  expect(props.letGo).not.toHaveBeenCalled();
  await press('Keep it');
  expect(screen.getByText('What would you like to do with this now?')).toBeVisible();
  await press('Let it go');
  await press('Let it go');
  expect(props.letGo).toHaveBeenCalledTimes(1);
  expect(screen.getByText("Let go. It's no longer on this iPhone.")).toBeVisible();
});

test('a failed write keeps the boat and says nothing was saved', async () => {
  await setup(true);
  await press("It doesn't feel as heavy anymore");
  expect(screen.getByRole('alert')).toBeVisible();
  expect(screen.getByText('What would you like to do with this now?')).toBeVisible();
});

test('Home shows a returned boat as one quiet, labelled button and nothing else', async () => {
  const openBoat = jest.fn();
  const view = await render(
    <HomeView choose={jest.fn()} open={jest.fn()} lake={{ returned: null, held: true }} />,
  );
  expect(
    screen.queryByRole('button', {
      name: "A paper boat has come back. Open it when you're ready.",
    }),
  ).toBeNull();
  expect(screen.getByTestId('lake-light', { includeHiddenElements: true })).toBeOnTheScreen();
  await view.rerender(
    <HomeView
      choose={jest.fn()}
      open={jest.fn()}
      lake={{ returned: boat.id, held: false }}
      openBoat={openBoat}
    />,
  );
  expect(screen.getByTestId('boat:home')).toBeEnabled();
  await press("A paper boat has come back. Open it when you're ready.");
  await view.rerender(
    <HomeView
      choose={jest.fn()}
      open={jest.fn()}
      focused={false}
      lake={{ returned: boat.id, held: false }}
      openBoat={openBoat}
    />,
  );
  expect(screen.getByTestId('boat:home')).toBeDisabled();

  expect(screen.queryByTestId('lake-light', { includeHiddenElements: true })).toBeNull();
  expect(openBoat).toHaveBeenCalledWith('boat');
  expect(screen.queryByText(boat.text)).toBeNull();
  expect(screen.queryByText(/\d+ (boats?|thoughts?)/)).toBeNull();
});

test('answering a boat lets the lake rest; leaving without a choice does not', async () => {
  const settled = jest.fn();
  const view = await render(
    <ReturnedBoatView
      boat={boat}
      now={() => now}
      dock={jest.fn().mockResolvedValue(undefined)}
      sail={jest.fn()}
      lighten={jest.fn().mockResolvedValue(undefined)}
      letGo={jest.fn()}
      home={jest.fn()}
      help={jest.fn()}
      settled={settled}
      focus
    />,
  );
  await press('Exit');
  expect(settled).not.toHaveBeenCalled();
  await press("It doesn't feel as heavy anymore");
  expect(settled).toHaveBeenCalledTimes(1);
  view.unmount();
});
