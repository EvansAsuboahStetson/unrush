import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Animated, Text } from 'react-native';
import { SkyProvider, AtmospherePicker, useSky, WeatherLayer } from '../../src/ui/atmosphere';
import { Moon } from '../../src/ui/dream';
import { ReduceMotion } from '../../src/ui/motion';

function Phase() {
  return <Text>{useSky().phase}</Text>;
}

test('refresh local time while open and immediately after returning', async () => {
  jest.useFakeTimers();
  try {
    let hour = 7;
    const now = () => new Date(2026, 4, 1, hour).getTime();
    const view = (active: boolean) => (
      <SkyProvider now={now} active={active}>
        <Phase />
      </SkyProvider>
    );
    const { rerender } = await render(view(true));
    expect(screen.getByText('dawn')).toBeVisible();
    hour = 8;
    await act(() => {
      jest.advanceTimersByTime(30000);
    });
    expect(screen.getByText('day')).toBeVisible();
    await rerender(view(false));
    hour = 22;
    await rerender(view(true));
    expect(screen.getByText('night')).toBeVisible();
  } finally {
    jest.useRealTimers();
  }
});

test('atmosphere is temporary and reduced motion keeps both weather effects and moon still', async () => {
  const timing = jest.spyOn(Animated, 'timing');
  const view = (
    <ReduceMotion.Provider value={true}>
      <SkyProvider active now={Date.now}>
        <AtmospherePicker />
        <WeatherLayer focused />
        <Moon running progress={0.1} />
        <Moon drift />
      </SkyProvider>
    </ReduceMotion.Provider>
  );
  try {
    const { unmount } = await render(view);
    for (const name of ['Rain', 'Mist']) {
      await fireEvent.press(screen.getByRole('radio', { name }));
      expect(screen.getByRole('radio', { name })).toBeChecked();
      expect(screen.getByTestId('sky-' + name.toLowerCase())).toBeVisible();
    }
    expect(timing).not.toHaveBeenCalled();
    await unmount();
    await render(view);
    expect(screen.getByRole('radio', { name: 'Clear' })).toBeChecked();
  } finally {
    timing.mockRestore();
  }
});

test('rain stops behind another screen, in the background and on a motion preference change', async () => {
  const start = jest.fn();
  const stop = jest.fn();
  const loop = jest.spyOn(Animated, 'loop').mockReturnValue({ start, stop, reset: jest.fn() });
  const view = (active: boolean, focused: boolean, reduced = false) => (
    <ReduceMotion.Provider value={reduced}>
      <SkyProvider active={active} now={Date.now}>
        <AtmospherePicker />
        <WeatherLayer focused={focused} />
      </SkyProvider>
    </ReduceMotion.Provider>
  );
  try {
    const { rerender } = await render(view(true, true));
    expect(start).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('radio', { name: 'Rain' }));
    expect(start).toHaveBeenCalledTimes(1);
    await rerender(view(true, false));
    expect(stop).toHaveBeenCalledTimes(1);
    await rerender(view(true, true));
    await rerender(view(false, true));
    expect(stop).toHaveBeenCalledTimes(2);
    await rerender(view(true, true));
    await rerender(view(true, true, true));
    expect(start).toHaveBeenCalledTimes(3);
    expect(stop).toHaveBeenCalledTimes(3);
  } finally {
    loop.mockRestore();
  }
});
