import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import type { CircleClient } from '../domain/circle-client';
import { appendMark, visibleMarks, duetNote, type Trail, type Mark } from '../domain/duet';
import { connectDuet, type LinkState } from '../platform/eclipse';
import { PassageArt, type Trace } from '../ui/passage-art';
import { useMusic } from '../ui/music';
import { Button } from '../ui/primitives';

type Props = {
  client: CircleClient;
  demo: boolean;
  peer: string;
  voice: number;
  scene: string;
  pulse: number;
  now: () => number;
};
export function Eclipse({ client, demo, peer, voice, scene, pulse, now }: Props) {
  const [points, paint] = useState<Trail[]>([]);
  const [state, signal] = useState<LinkState>(demo ? 'ready' : 'joining');
  const [paused, pause] = useState(false);
  const line = useRef<ReturnType<typeof connectDuet> | null>(null);
  const noteTime = useRef([-Infinity, -Infinity]);
  const last = useRef(-Infinity);
  const step = useRef(0);
  const sound = useMusic();
  function draw(mark: Mark, who: number) {
    const time = now();
    paint((old) => appendMark(old, who, mark, time));
    if (mark[2] === 2 || !sound.music || time - noteTime.current[who] < 145) return;
    noteTime.current[who] = time;
    const note = duetNote(mark, who);
    sound.playWorld(note.voice, note);
  }
  const receive = useEffectEvent((mark: Mark) => draw(mark, 1 - voice));
  const channel = demo ? '' : peer;
  useEffect(() => {
    if (!channel || paused) return;
    const stream = connectDuet(client, channel, receive, (status) => {
      signal(status);
      if (status !== 'ready') paint([]);
    });
    line.current = stream;
    return () => {
      line.current = null;
      stream.close();
    };
  }, [client, channel, paused]);
  useEffect(() => {
    const timer = setInterval(() => {
      const time = now();
      paint((old) => (old.length && time - old[0][4] >= 8000 ? visibleMarks(old, time) : old));
    }, 150);
    return () => clearInterval(timer);
  }, [now]);
  const ready = state === 'ready' && !paused;
  function send(mark: Mark) {
    if (!ready || (!demo && !line.current?.send(mark))) return;
    draw(mark, voice);
  }
  function trace({ nativeEvent: { phase, x, y } }: Trace) {
    if (phase === 'cancel' || phase === 'end') return;
    const time = now();
    if (phase === 'move' && time - last.current < 32) return;
    last.current = time;
    send([Math.round(x * 1000), Math.round(y * 1000), phase === 'begin' ? 1 : 0]);
  }
  const label = paused
    ? 'Drawing paused'
    : demo
      ? 'Practice · Both colors are yours'
      : state === 'ready'
        ? 'Drawing together'
        : state === 'waiting'
          ? 'Waiting for the other star'
          : state === 'offline'
            ? 'Connection lost · Trying again…'
            : 'Connecting the sky…';
  return (
    <>
      <View style={styles.sky}>
        <PassageArt
          scene={scene}
          height={276}
          active
          pulse={pulse}
          trails={JSON.stringify(points)}
          onTrace={ready ? trace : undefined}
        />
      </View>
      <Text style={styles.label} accessibilityLiveRegion="polite">
        {label}
      </Text>
      <View style={styles.buttons}>
        <Button
          label={sound.music ? 'Mute music' : 'Hear music'}
          onPress={() => sound.toggle('music')}
        />
        <Button
          disabled={!ready}
          label="Add a star"
          onPress={() => {
            const n = step.current++;
            send([120 + ((n * 157) % 760), 180 + ((n * 307) % 630), 1]);
          }}
        />
        <Button quiet disabled={!ready} label="Erase mine" onPress={() => send([0, 0, 2])} />
        {!demo && (
          <Button
            quiet
            label={paused ? 'Resume drawing' : 'Pause drawing'}
            onPress={() => {
              paint([]);
              signal('joining');
              pause(!paused);
            }}
          />
        )}
      </View>
    </>
  );
}
const styles = StyleSheet.create({
  sky: { backgroundColor: '#060E25AA', borderRadius: 32, overflow: 'hidden' },
  label: { color: '#FFE5B8', fontSize: 15, textAlign: 'center' },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: 5, justifyContent: 'center' },
});
