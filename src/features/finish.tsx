import { useState } from 'react';
import { isRating } from '../domain/validation';
import { Moon } from '../ui/dream';
import { Copy, RatingControl, Screen } from '../ui/primitives';

export function FinishView({
  before,
  home,
  help,
  focus = true,
}: {
  before: number | null;
  home: () => void;
  help?: () => void;
  focus?: boolean;
}) {
  const [rating, setRating] = useState<number | null>(null);
  return (
    <Screen
      title="A moment for yourself."
      contentStyle={
        !isRating(before) && { flexGrow: 1, justifyContent: 'center', paddingBottom: 96, gap: 32 }
      }
      headingStyle={{ textAlign: 'center' }}
      displayTitle={'A moment\nfor yourself.'}
      exit={home}
      help={help}
      focus={focus}
    >
      {!isRating(before) && <Moon drift={focus} />}
      {isRating(before) && (
        <>
          <RatingControl value={rating} change={setRating} />
          <Copy muted>{"Ratings stay in this moment. Unrush doesn't save them."}</Copy>
        </>
      )}
      <Copy centered>{"You're free to put your phone down."}</Copy>
    </Screen>
  );
}
