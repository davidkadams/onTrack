import { useMemo, useState } from 'react';
import type { CSSProperties } from 'react';
import { Card } from '../primitives/Card';
import { Button } from '../primitives/Button';
import { Text } from '../primitives/Text';
import { RepListEditor } from './RepListEditor';
import { useTheme } from '../../context/ThemeContext';
import type { Theme } from '../../theme';
import { createCustomWorkout, createRepSpec, type RepSpec, type Workout } from '../../core';

export interface CustomBuilderFormProps {
  initialWorkout: Workout;
  onContinue: (workout: Workout) => void;
  onBack: () => void;
}

/** Custom: a manually-built, variable rep list — a "6,4,2,4,6" ladder is
 * just five rows with different distances. `RepListEditor` does the
 * per-row editing; this form just wraps it with name/split settings that
 * apply to the whole workout. */
export function CustomBuilderForm({ initialWorkout, onContinue, onBack }: CustomBuilderFormProps) {
  const { theme } = useTheme();
  const styles = useMemo(() => getStyles(theme), [theme]);

  const [name, setName] = useState(initialWorkout.name);
  const [reps, setReps] = useState<RepSpec[]>(
    initialWorkout.reps.length > 0 ? initialWorkout.reps : [createRepSpec(400, 70, 90)],
  );
  const [splitQuarter, setSplitQuarter] = useState(initialWorkout.coaching.splitMarks.quarter);
  const [splitHalf, setSplitHalf] = useState(initialWorkout.coaching.splitMarks.half);

  const handleContinue = () => {
    onContinue(
      createCustomWorkout({
        name: name || 'Custom workout',
        reps,
        coaching: { splitMarks: { quarter: splitQuarter, half: splitHalf } },
      }),
    );
  };

  return (
    <>
      <Text variant="title">Custom workout</Text>

      <Card padding="xl">
        <div style={styles.field}>
          <Text variant="caption" color="secondary">
            Name
          </Text>
          <input style={styles.input} value={name} onChange={(e) => setName(e.target.value)} />
        </div>

        <div style={styles.checkRow}>
          <Text variant="caption" color="secondary">
            Split mark callouts:
          </Text>
          <label style={styles.checkboxRow}>
            <input type="checkbox" checked={splitQuarter} onChange={(e) => setSplitQuarter(e.target.checked)} />
            <Text variant="caption" color="secondary" as="span">
              Quarter
            </Text>
          </label>
          <label style={styles.checkboxRow}>
            <input type="checkbox" checked={splitHalf} onChange={(e) => setSplitHalf(e.target.checked)} />
            <Text variant="caption" color="secondary" as="span">
              Half
            </Text>
          </label>
        </div>
      </Card>

      <Card padding="xl">
        <Text variant="subtitle">Reps</Text>
        <div style={{ marginTop: theme.spacing.md }}>
          <RepListEditor reps={reps} onChange={setReps} />
        </div>
      </Card>

      <div style={styles.actions}>
        <Button variant="ghost" onClick={onBack}>
          Back
        </Button>
        <Button variant="primary" size="lg" onClick={handleContinue} disabled={reps.length === 0}>
          Continue
        </Button>
      </div>
    </>
  );
}

function getStyles(theme: Theme): Record<'field' | 'input' | 'checkRow' | 'checkboxRow' | 'actions', CSSProperties> {
  return {
    field: {
      display: 'flex',
      flexDirection: 'column',
      gap: theme.spacing.xxs,
      marginBottom: theme.spacing.md,
    },
    input: {
      width: '100%',
      minWidth: 0,
      boxSizing: 'border-box',
      fontFamily: theme.type.fontFamily,
      fontSize: theme.type.size.md,
      padding: `${theme.spacing.sm}px ${theme.spacing.md}px`,
      borderRadius: theme.radii.md,
      border: `1px solid ${theme.color.border}`,
      backgroundColor: theme.color.background,
      color: theme.color.textPrimary,
    },
    checkRow: {
      display: 'flex',
      alignItems: 'center',
      gap: theme.spacing.lg,
    },
    checkboxRow: {
      display: 'flex',
      alignItems: 'center',
      gap: theme.spacing.xs,
    },
    actions: {
      display: 'flex',
      justifyContent: 'space-between',
      gap: theme.spacing.sm,
    },
  };
}
