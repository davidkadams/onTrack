import { useMemo } from 'react';
import type { CSSProperties } from 'react';
import { ScreenContainer } from '../primitives/ScreenContainer';
import { Card } from '../primitives/Card';
import { Button } from '../primitives/Button';
import { Text } from '../primitives/Text';
import { RepBoard } from '../session/RepBoard';
import { useTheme } from '../../context/ThemeContext';
import type { Theme } from '../../theme';
import { summarizeSession, type Session, type Workout } from '../../core';

export interface SessionResultsScreenProps {
  session: Session;
  workout: Workout;
  onDone: () => void;
}

export function SessionResultsScreen({ session, workout, onDone }: SessionResultsScreenProps) {
  const { theme } = useTheme();
  const styles = useMemo(() => getStyles(theme), [theme]);
  const summary = summarizeSession(session);

  return (
    <ScreenContainer>
      <div>
        <Text variant="caption" color="secondary">
          {session.status === 'abandoned' ? 'Workout ended early' : 'Workout complete'}
        </Text>
        <Text variant="title">{workout.name}</Text>
      </div>

      <Card padding="lg">
        <div style={styles.statsGrid}>
          <Stat label="Reps completed" value={`${summary.completedRepCount} / ${summary.repCount}`} />
          <Stat label="Reps skipped" value={String(summary.skippedRepCount)} />
          <Stat
            label="Avg delta vs target"
            value={summary.averageDeltaSeconds !== null ? `${summary.averageDeltaSeconds >= 0 ? '+' : ''}${summary.averageDeltaSeconds.toFixed(1)}s` : '—'}
          />
          <Stat
            label="Consistency (avg |delta|)"
            value={summary.averageAbsoluteDeltaSeconds !== null ? `${summary.averageAbsoluteDeltaSeconds.toFixed(1)}s` : '—'}
          />
          <Stat
            label="Fade (2nd half vs 1st)"
            value={summary.fadeSeconds !== null ? `${summary.fadeSeconds >= 0 ? '+' : ''}${summary.fadeSeconds.toFixed(1)}s` : '—'}
          />
        </div>
      </Card>

      <div>
        <Text variant="caption" color="secondary">
          Board
        </Text>
        <RepBoard reps={session.repResults} />
      </div>

      <Button variant="primary" size="lg" fullWidth onClick={onDone}>
        New workout
      </Button>
    </ScreenContainer>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <Text variant="caption" color="secondary">
        {label}
      </Text>
      <Text variant="subtitle">{value}</Text>
    </div>
  );
}

function getStyles(theme: Theme): Record<'statsGrid', CSSProperties> {
  return {
    statsGrid: {
      display: 'grid',
      gridTemplateColumns: '1fr 1fr',
      gap: theme.spacing.lg,
    },
  };
}
