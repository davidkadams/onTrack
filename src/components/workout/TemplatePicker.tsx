import { useMemo } from 'react';
import type { CSSProperties } from 'react';
import { Card } from '../primitives/Card';
import { Text } from '../primitives/Text';
import { useTheme } from '../../context/ThemeContext';
import type { Theme } from '../../theme';
import type { Workout } from '../../core';

export interface TemplatePickerProps {
  workouts: Workout[];
  selectedId: string | null;
  onSelect: (workout: Workout) => void;
}

/** Tempo presets, shown as selectable cards. Picking one seeds
 * `TempoBuilderForm` — every field stays editable afterward. */
export function TemplatePicker({ workouts, selectedId, onSelect }: TemplatePickerProps) {
  const { theme } = useTheme();
  const styles = useMemo(() => getStyles(theme), [theme]);

  return (
    <div style={styles.list}>
      {workouts.map((workout) => {
        const selected = workout.id === selectedId;
        const firstRep = workout.reps[0];
        return (
          <button key={workout.id} type="button" onClick={() => onSelect(workout)} style={styles.cardButton}>
            <Card padding="lg" style={selected ? { border: `2px solid ${theme.color.accent}` } : undefined}>
              <Text variant="subtitle">{workout.name}</Text>
              {firstRep && (
                <Text variant="caption" color="secondary">
                  {workout.reps.length} × {firstRep.distanceMeters}m @ {firstRep.targetSeconds}s, {firstRep.restSeconds}s rest
                </Text>
              )}
            </Card>
          </button>
        );
      })}
    </div>
  );
}

function getStyles(theme: Theme): Record<'list' | 'cardButton', CSSProperties> {
  return {
    list: {
      display: 'flex',
      flexDirection: 'column',
      gap: theme.spacing.sm,
    },
    cardButton: {
      all: 'unset',
      cursor: 'pointer',
      display: 'block',
    },
  };
}
