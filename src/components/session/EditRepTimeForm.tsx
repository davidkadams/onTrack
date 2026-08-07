import { useMemo, useState } from 'react';
import type { CSSProperties } from 'react';
import { Card } from '../primitives/Card';
import { Button } from '../primitives/Button';
import { Text } from '../primitives/Text';
import { useTheme } from '../../context/ThemeContext';
import type { Theme } from '../../theme';
import { formatTime, getPaceRating, type RepResult } from '../../core';
import type { TextColor } from '../primitives/Text';

const RATING_COLOR: Record<'ahead' | 'caution' | 'off', TextColor> = {
  ahead: 'ahead',
  caution: 'warning',
  off: 'behind',
};

export interface EditRepTimeFormProps {
  repResult: RepResult;
  onSave: (actualSeconds: number) => void;
}

/**
 * Shown during rest — lets the athlete correct the rep they just logged
 * (tapped LOG REP late/early, or want to enter a true time from another
 * source). This is the "mis-tap is editable, not catastrophic" safety net
 * the LOG REP button's framing depends on.
 */
export function EditRepTimeForm({ repResult, onSave }: EditRepTimeFormProps) {
  const { theme } = useTheme();
  const styles = useMemo(() => getStyles(theme), [theme]);
  // Rounded to the nearest tenth — actualSeconds carries full
  // performance.now() precision (e.g. 10.2873645...), which is noise the
  // athlete has no use for when correcting a time by hand.
  const [draft, setDraft] = useState(() => (repResult.actualSeconds !== null ? repResult.actualSeconds.toFixed(1) : ''));

  const deltaColor = repResult.deltaSeconds !== null ? RATING_COLOR[getPaceRating(repResult.deltaSeconds)] : 'onTarget';

  return (
    <Card padding="lg">
      <div style={styles.header}>
        <Text variant="subtitle">Rep {repResult.repIndex + 1} logged</Text>
        <Text variant="mono" color={deltaColor}>
          {formatTime(repResult.actualSeconds ?? 0)}
          {repResult.deltaSeconds !== null &&
            ` (${repResult.deltaSeconds >= 0 ? '+' : ''}${repResult.deltaSeconds.toFixed(1)}s vs ${repResult.targetSeconds}s)`}
        </Text>
      </div>

      <Text variant="caption" color="secondary">
        {repResult.edited ? 'Corrected time' : 'Wrong time? Correct it below.'}
      </Text>
      <div style={styles.row}>
        <input
          type="number"
          step="0.1"
          min={0}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          style={styles.input}
        />
        <Button
          variant="secondary"
          onClick={() => {
            const seconds = Number(draft);
            if (seconds > 0) onSave(seconds);
          }}
          disabled={!(Number(draft) > 0)}
        >
          Save Correction
        </Button>
      </div>
    </Card>
  );
}

function getStyles(theme: Theme): Record<'header' | 'row' | 'input', CSSProperties> {
  return {
    header: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'baseline',
      marginBottom: theme.spacing.sm,
      gap: theme.spacing.sm,
      flexWrap: 'wrap',
    },
    row: {
      display: 'flex',
      gap: theme.spacing.sm,
      marginTop: theme.spacing.xs,
    },
    input: {
      flex: 1,
      fontFamily: theme.type.fontFamily,
      fontSize: theme.type.size.md,
      padding: `${theme.spacing.sm}px ${theme.spacing.md}px`,
      borderRadius: theme.radii.md,
      border: `1px solid ${theme.color.border}`,
      backgroundColor: theme.color.background,
      color: theme.color.textPrimary,
    },
  };
}
