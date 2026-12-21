import { useMusic } from '../ui/music';
import { useState, useEffect } from 'react';
import { View, PanResponder, useWindowDimensions } from 'react-native';
import type { Ink } from '../domain/ink';
import { LakeAction, LakeSurface, LakeTitle, LakeLine, lakeCopy } from '../ui/one-lake';
import { PassageArt } from '../ui/passage-art';
import { getContent } from '../content/registry';

export function shoreInk(map: number[]): Ink {
  return map.flatMap((v, i) =>
    v
      ? [
          [
            [120 + (i % 12) * 66 + (v % 32), 652 + Math.floor(i / 12) * 39 + (v % 19)] as [
              number,
              number,
            ],
          ],
        ]
      : [],
  );
}

export function Shore({
  live,
  read,
  exit,
  help,
  list,
}: {
  live: boolean;
  read: (action: 'read') => Promise<number[]>;
  exit: () => void;
  help: () => void;
  list: () => void;
}) {
  const [deep, dive] = useState(false);
  const { setWorld } = useMusic();
  useEffect(() => {
    if (!live || !deep) return;
    setWorld('underwater');
    return () => setWorld('');
  }, [deep, live, setWorld]);
  const [stones, set] = useState<Ink>([]);
  const [error, fail] = useState(false);
  const { height, fontScale } = useWindowDimensions();
  useEffect(() => {
    if (!live || !deep) return;
    let valid = true;

    read('read')
      .then((map) => {
        if (valid) {
          fail(false);
          set(shoreInk(map));
        }
      })
      .catch(() => {
        if (valid) {
          set([]);
          fail(true);
        }
      });
    return () => {
      valid = false;
    };
  }, [live, deep, read]);
  const gesture = PanResponder.create({
    onMoveShouldSetPanResponderCapture: (_, g) =>
      fontScale <= 1.2 &&
      height >= 700 &&
      Math.abs(g.dy) > 12 &&
      Math.abs(g.dy) > Math.abs(g.dx) &&
      (deep ? g.dy < 0 : g.dy > 0),
    onPanResponderRelease: (_, g) => {
      if (Math.abs(g.dy) > 48) dive(g.dy > 0);
    },
  });
  return (
    <View style={{ flex: 1 }} {...gesture.panHandlers}>
      <LakeSurface
        focus={live}
        exit={exit}
        help={help}
        below={
          deep ? (
            <PassageArt scene="underwater" ink={stones} height={height} active={live} />
          ) : undefined
        }
        hero={
          !deep ? (
            <View style={{ alignSelf: 'center', width: '78%' }}>
              <PassageArt scene="boat:home" height={155} active={live} />
            </View>
          ) : undefined
        }
      >
        <LakeTitle>{deep ? lakeCopy.below : lakeCopy.shore}</LakeTitle>
        <LakeLine>
          {deep ? (error ? getContent().otherSide.error : lakeCopy.pebbles) : lakeCopy.shoreHint}
        </LakeLine>
        {!deep && <LakeAction label="My waiting room" primary press={list} />}
        <LakeAction
          label={deep ? lakeCopy.rise : lakeCopy.dive}
          icon={deep ? 'chevron-up' : 'chevron-down'}
          press={() => dive(!deep)}
        />
      </LakeSurface>
    </View>
  );
}
