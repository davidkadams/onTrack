import { useMemo, useState } from 'react';
import type { CSSProperties } from 'react';
import { Modal } from '../primitives/Modal';
import { Button } from '../primitives/Button';
import { Text } from '../primitives/Text';
import { RepListEditor } from '../workout/RepListEditor';
import { useTheme } from '../../context/ThemeContext';
import type { Theme } from '../../theme';
import type { RepSpec, Workout } from '../../core';

export interface EditPlanModalProps {
  open: boolean;
  workout: Workout;
  /** Reps at this index and earlier are already resolved (completed/
   * skipped) or currently active — locked read-only in the editor so the
   * reducer never has to reconcile a plan edit against a rep mid-flight. */
  currentRepIndex: number;
  onSave: (workout: Workout) => void;
  onClose: () => void;
}

/** Mid-session "edit workout settings": mutates the live plan via
 * `RepListEditor` (reused from the Custom builder) plus split settings,
 * then dispatches `EDIT_WORKOUT` through `onSave`. */
export function EditPlanModal({ open, workout, currentRepIndex, onSave, onClose }: EditPlanModalProps) {
  const { theme } = useTheme();
  const styles = useMemo(() => getStyles(theme), [theme]);
  const [reps, setReps] = useState<RepSpec[]>(workout.reps);
  const [splitQuarter, setSplitQuarter] = useState(workout.coaching.splitMarks.quarter);
  const [splitHalf, setSplitHalf] = useState(workout.coaching.splitMarks.half);

  const handleSave = () => {
    onSave({
      ...workout,
      reps,
      coaching: { ...workout.coaching, splitMarks: { quarter: splitQuarter, half: splitHalf } },
      updatedAt: new Date().toISOString(),
    });
  };

  return (
    <Modal open={open} onClose={onClose} maxWidth={480}>
      <Text variant="subtitle">Edit workout plan</Text>
      <Text variant="caption" color="secondary">
        Completed and in-progress reps are locked — everything from here on is editable.
      </Text>

      <div style={styles.checkRow}>
        <Text variant="caption" color="secondary">
          Split callouts:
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

      <RepListEditor reps={reps} onChange={setReps} readOnlyCount={currentRepIndex} />

      <div style={styles.actions}>
        <Button variant="ghost" onClick={onClose}>
          Cancel
        </Button>
        <Button variant="primary" onClick={handleSave}>
          Save Changes
        </Button>
      </div>
    </Modal>
  );
}

function getStyles(theme: Theme): Record<'checkRow' | 'checkboxRow' | 'actions', CSSProperties> {
  return {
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
