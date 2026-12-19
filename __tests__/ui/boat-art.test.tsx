import { render, screen } from '@testing-library/react-native';
import { PassageArt } from '../../src/ui/passage-art';
import { ReduceMotion } from '../../src/ui/motion';

jest.mock('expo', () => ({
  requireNativeView: () => {
    const { View } = jest.requireActual('react-native');
    return (props: object) => <View {...props} testID="canvas" />;
  },
}));

test('the lake artwork stays visible with motion disabled and is scoped to the boat', async () => {
  const view = await render(
    <ReduceMotion.Provider value={true}>
      <PassageArt scene="boat" active />
    </ReduceMotion.Provider>,
  );
  const hidden = { includeHiddenElements: true };
  expect(screen.getByTestId('boat-lake', hidden)).toHaveProp('accessible', false);
  expect(screen.getByTestId('canvas', hidden)).toHaveProp('motion', false);
  await view.rerender(<PassageArt scene="boat:open" />);
  expect(screen.getByTestId('boat-lake', hidden)).toBeOnTheScreen();
  await view.rerender(<PassageArt scene="stone" />);
  expect(screen.queryByTestId('boat-lake', hidden)).toBeNull();
});

test('only the active lake uses live water and tapping still reaches the boat', async () => {
  const hidden = { includeHiddenElements: true };
  const scene = (active: boolean, reduced: boolean, name = 'boat') => (
    <ReduceMotion.Provider value={reduced}>
      <PassageArt scene={name} active={active} onTrace={jest.fn()} />
    </ReduceMotion.Provider>
  );
  const view = await render(scene(true, false));
  const canvas = () => screen.getByTestId('canvas', hidden);
  expect(canvas()).toHaveProp('liveWater', true);
  expect(canvas()).toHaveProp('interactive', true);
  await view.rerender(scene(true, true));
  expect(canvas()).toHaveProp('liveWater', false);
  expect(canvas()).toHaveProp('interactive', true);
  await view.rerender(scene(false, false));
  expect(canvas()).toHaveProp('liveWater', false);
  await view.rerender(scene(true, false, 'boat:home'));
  expect(canvas()).toHaveProp('liveWater', false);
  await view.rerender(scene(true, false, 'boat:open'));
  expect(canvas()).toHaveProp('liveWater', true);
});
