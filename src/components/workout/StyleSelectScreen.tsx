import type { CSSProperties } from 'react';
import { ScreenContainer } from '../primitives/ScreenContainer';
import { Card } from '../primitives/Card';
import { Text } from '../primitives/Text';
import type { WorkoutStyle } from '../../core';

export interface StyleSelectScreenProps {
  onSelect: (style: WorkoutStyle) => void;
}

const cardButtonStyle: CSSProperties = { all: 'unset', cursor: 'pointer', display: 'block' };

/** Entry point: Tempo (same distance/time across reps) vs Custom (a
 * manually built, variable rep list — ladders, pyramids, mixed sets). */
export function StyleSelectScreen({ onSelect }: StyleSelectScreenProps) {
  return (
    <ScreenContainer centered>
      <Text variant="display" align="center">
        onTrack
      </Text>
      <Text variant="body" color="secondary" align="center">
        What kind of workout are you running today?
      </Text>

      <button type="button" style={cardButtonStyle} onClick={() => onSelect('tempo')}>
        <Card padding="xl" elevated>
          <Text variant="title">Tempo</Text>
          <Text variant="body" color="secondary">
            Same distance, same target time across every rep. Pick a template or build your own.
          </Text>
        </Card>
      </button>

      <button type="button" style={cardButtonStyle} onClick={() => onSelect('custom')}>
        <Card padding="xl" elevated>
          <Text variant="title">Custom</Text>
          <Text variant="body" color="secondary">
            Variable reps — a ladder like 6, 4, 2, 4, 6, or any mixed set. Build it rep by rep.
          </Text>
        </Card>
      </button>
    </ScreenContainer>
  );
}
