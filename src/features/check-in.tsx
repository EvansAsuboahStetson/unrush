import { useState } from 'react';
import type { Experience, Mood } from '../../contracts/domain';
import { getContent } from '../content/registry';
import { moods, recommend } from '../domain/recommendation';
import { experienceNames, moodNames } from '../ui/copy';
import { Button, Copy, RatingControl, Screen, Section } from '../ui/primitives';

export function CheckInView({
  start,
  back,
  help,
  focus,
}: {
  start: (mood: Mood, before: number | null, experience: Experience) => void;
  back?: () => void;
  help?: () => void;
  focus?: boolean;
}) {
  const [mood, setMood] = useState<Mood | null>(null);
  const [rating, setRating] = useState<number | null>(null);
  const [suggested, setSuggested] = useState<Mood | null>(null);
  const match = suggested ? recommend(suggested) : null;
  return (
    <Screen
      title={match ? 'A moment you could try' : 'What are you carrying right now?'}
      back={suggested ? () => setSuggested(null) : back}
      help={help}
      focus={focus}
    >
      {suggested && match ? (
        <>
          <Section>{experienceNames[match]}</Section>
          <Copy>{getContent().recommendationReasons[suggested]}</Copy>
          <Button
            primary
            label={experienceNames[match]}
            onPress={() => start(suggested, rating, match)}
          />
          <Section>Choose another experience</Section>
          {Object.entries(experienceNames)
            .filter(([id]) => id !== match)
            .map(([id, label]) => (
              <Button
                key={id}
                label={label}
                onPress={() => start(suggested, rating, id as Experience)}
              />
            ))}
        </>
      ) : (
        <>
          {moods.map((value) => (
            <Button
              key={value}
              label={moodNames[value]}
              selected={mood === value}
              onPress={() => setMood(value)}
            />
          ))}
          <RatingControl value={rating} change={setRating} />
          <Button primary label="Continue" onPress={() => setSuggested(mood ?? 'unsure')} />
          <Button label="Skip check-in" onPress={() => setSuggested('unsure')} />
        </>
      )}
    </Screen>
  );
}
