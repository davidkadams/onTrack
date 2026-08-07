import { useMemo } from 'react';
import type { CSSProperties } from 'react';
import { ScreenContainer } from '../primitives/ScreenContainer';
import { Card } from '../primitives/Card';
import { Button } from '../primitives/Button';
import { Text } from '../primitives/Text';
import { useTheme } from '../../context/ThemeContext';
import type { Theme } from '../../theme';
import type { Workout } from '../../core';

export interface WorkoutSummaryConfirmProps {
  workout: Workout;
  onEdit: () => void;
  onConfirm: () => void;
}

/** Read-only confirmation screen between the builder and the session
 * itself — "does this look right before I go run it." */
export function WorkoutSummaryConfirm({ workout, onEdit, onConfirm }: WorkoutSummaryConfirmProps) {
  const { theme } = useTheme();
  const styles = useMemo(() => getStyles(theme), [theme]);

  const splitLabels = [workout.coaching.splitMarks.quarter && 'Quarter', workout.coaching.splitMarks.half && 'Half']
    .filter(Boolean)
    .join(', ');

  return (
    <ScreenContainer>
      <Text variant="caption" color="secondary">
        Review workout
      </Text>
      <Text variant="title">{workout.name}</Text>

      <Card padding="lg">
        <Text variant="caption" color="secondary">
          {workout.style === 'tempo' ? 'Tempo' : 'Custom'}
          {' · splits: '}
          {splitLabels || 'none'}
        </Text>
      </Card>

      <div style={styles.repList}>
        {workout.reps.map((rep, index) => (
          <div key={rep.id} style={styles.repRow}>
            <Text variant="body" as="span">
              #{index + 1}
            </Text>
            <Text variant="mono" as="span">
              {rep.distanceMeters}m @ {rep.targetSeconds}s
            </Text>
            <Text variant="caption" color="secondary" as="span">
              {rep.restSeconds}s rest after
            </Text>
          </div>
        ))}
      </div>

      <div style={styles.actions}>
        <Button variant="ghost" onClick={onEdit}>
          Edit
        </Button>
        <Button variant="primary" size="lg" onClick={onConfirm}>
          Looks good — Continue
        </Button>
      </div>
    </ScreenContainer>
  );
}

function getStyles(theme: Theme): Record<'repList' | 'repRow' | 'actions', CSSProperties> {
  return {
    repList: {
      display: 'flex',
      flexDirection: 'column',
      gap: theme.spacing.xs,
    },
    repRow: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: `${theme.spacing.sm}px ${theme.spacing.md}px`,
      backgroundColor: theme.color.surfaceElevated,
      borderRadius: theme.radii.md,
      border: `1px solid ${theme.color.border}`,
    },
    actions: {
      display: 'flex',
      justifyContent: 'space-between',
      gap: theme.spacing.sm,
    },
  };
}
