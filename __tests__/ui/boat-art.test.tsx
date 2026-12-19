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
