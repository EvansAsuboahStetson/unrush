import { useState } from 'react';
import type { Experience, Mood } from '../../contracts/domain';
import { getContent } from '../content/registry';
import { moods, recommend } from '../domain/recommendation';
import { experienceNames, moodNames } from '../ui/copy';
import { Button, Copy, RatingControl, Screen } from '../ui/primitives';

type Props = {
  start: (mood: Mood, before: number | null, experience: Experience) => void;
  back?: () => void;
  help?: () => void;
  focus?: boolean;
};

export function CheckInView({ start, back, help, focus }: Props) {
  const [mood, setMood] = useState<Mood | null>(null);
  if (mood) {
    return (
      <Suggestion mood={mood} start={start} back={() => setMood(null)} help={help} focus={focus} />
    );
  }
  return (
    <Screen title="What are you carrying right now?" back={back} help={help} focus={focus}>
      {moods.map((value) => (
        <Button key={value} label={moodNames[value]} onPress={() => setMood(value)} />
      ))}
      <Button quiet centered label="Skip check-in" onPress={() => setMood('unsure')} />
    </Screen>
  );
}

function Suggestion({ mood, start, back, help, focus }: Props & { mood: Mood }) {
  const [rating, setRating] = useState<number | null>(null);
  const [rate, showRating] = useState(false);
  const [alternatives, showAlternatives] = useState(false);
  const match = recommend(mood);
  return (
    <Screen title="A moment you could try" back={back} help={help} focus={focus}>
      <Copy editorial>{getContent().recommendationReasons[mood]}</Copy>
      <Button primary label={experienceNames[match]} onPress={() => start(mood, rating, match)} />
      {alternatives ? (
        Object.entries(experienceNames)
          .filter(([id]) => id !== match)
          .map(([id, label]) => (
            <Button key={id} label={label} onPress={() => start(mood, rating, id as Experience)} />
          ))
      ) : (
        <Button label="Choose another experience" onPress={() => showAlternatives(true)} />
      )}
      {rate ? (
        <RatingControl value={rating} change={setRating} />
      ) : (
        <Button quiet centered label="Add a rating" onPress={() => showRating(true)} />
      )}
    </Screen>
  );
}
