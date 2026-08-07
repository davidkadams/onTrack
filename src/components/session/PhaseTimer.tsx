import { useMemo } from 'react';
import type { CSSProperties } from 'react';
import { ProgressRing } from '../primitives/ProgressRing';
import { Button } from '../primitives/Button';
import { Text } from '../primitives/Text';
import { useTheme } from '../../context/ThemeContext';
import type { Theme } from '../../theme';
import { formatCountdownClock, formatCountdownSeconds } from '../../core';

export interface PhaseTimerProps {
  label: string;
  totalSeconds: number;
  elapsedSeconds: number;
  onSkip?: () => void;
  skipLabel?: string;
}

/** Countdown display for the rest phase — a "wait N seconds, then move
 * on" timer. Always auto-advances into the next rep's ready state when it
 * elapses (or on Skip); the athlete still has to tap START themselves
 * either way. */
export function PhaseTimer({ label, totalSeconds, elapsedSeconds, onSkip, skipLabel = 'Skip' }: PhaseTimerProps) {
  const { theme } = useTheme();
  const styles = useMemo(() => getStyles(theme), [theme]);

  const remaining = Math.max(0, totalSeconds - elapsedSeconds);

  return (
    <div style={styles.column}>
      <ProgressRing progress={totalSeconds > 0 ? elapsedSeconds / totalSeconds : 1} size={200} strokeWidth={12}>
        <Text variant="display">{totalSeconds < 60 ? formatCountdownSeconds(remaining) : formatCountdownClock(remaining)}</Text>
        <Text variant="caption" color="secondary">
          {label}
        </Text>
      </ProgressRing>

      {onSkip && (
        <Button variant="ghost" size="md" onClick={onSkip}>
          {skipLabel}
        </Button>
      )}
    </div>
  );
}

function getStyles(theme: Theme): Record<'column', CSSProperties> {
  return {
    column: {
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: theme.spacing.lg,
    },
  };
}
