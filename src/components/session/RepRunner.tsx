import { useMemo } from 'react';
import type { CSSProperties } from 'react';
import { ProgressRing } from '../primitives/ProgressRing';
import { Button } from '../primitives/Button';
import { Text } from '../primitives/Text';
import { useTheme } from '../../context/ThemeContext';
import type { Theme } from '../../theme';
import { formatTime, type SplitMarkLabel } from '../../core';

export interface RepRunnerProps {
  distanceMeters: number;
  targetSeconds: number;
  /** Whether the rep's clock is running (repClockStartedAtMs !== null). */
  running: boolean;
  elapsedSeconds: number;
  /** Transient — set briefly when a quarter/half split cue fires, cleared
   * shortly after by the caller (SessionScreen owns the timeout). */
  flashLabel: SplitMarkLabel | null;
  onStart: () => void;
  onLogRep: () => void;
  onSkipRep: () => void;
}

/**
 * The core rep interaction. Two distinct primary actions that never
 * coexist on screen at the same time (waiting → START, running → LOG REP)
 * but use deliberately different colors regardless — START is `primary`
 * (the app's general accent), LOG REP is the reserved `logAction` color —
 * so muscle memory never confuses one for the other. Skip Rep is
 * intentionally smaller/quieter, off to the side.
 */
export function RepRunner({ distanceMeters, targetSeconds, running, elapsedSeconds, flashLabel, onStart, onLogRep, onSkipRep }: RepRunnerProps) {
  const { theme } = useTheme();
  const styles = useMemo(() => getStyles(theme), [theme]);

  const pastTarget = running && elapsedSeconds > targetSeconds;
  const ringColor = pastTarget ? theme.color.paceBehind : theme.color.accent;

  return (
    <div style={styles.column}>
      {/* Bigger and more prominent than before — the voice line is now
          just "Rep #", so this is the only place distance/target actually
          shows up. */}
      <Text variant="title" align="center">
        {distanceMeters}m · target {formatTime(targetSeconds)}
      </Text>

      {flashLabel && (
        <div style={styles.flashBanner}>
          <Text variant="subtitle" color="onAccent">
            {flashLabel === 'quarter' ? 'Quarter' : 'Half'}
          </Text>
        </div>
      )}

      <ProgressRing
        progress={running ? Math.min(1, elapsedSeconds / targetSeconds) : 0}
        progressColor={ringColor}
        size={240}
        strokeWidth={14}
      >
        {running ? (
          <>
            <Text variant="display" color={pastTarget ? 'behind' : 'primary'}>
              {formatTime(elapsedSeconds)}
            </Text>
            {pastTarget && (
              <Text variant="caption" color="behind">
                +{formatTime(elapsedSeconds - targetSeconds)} over
              </Text>
            )}
          </>
        ) : (
          <Text variant="caption" color="secondary">
            Ready
          </Text>
        )}
      </ProgressRing>

      {running ? (
        <Button variant="logAction" size="xl" onClick={onLogRep} fullWidth>
          LOG REP
        </Button>
      ) : (
        <Button variant="primary" size="xl" onClick={onStart} fullWidth>
          START
        </Button>
      )}

      <Button variant="ghost" size="md" onClick={onSkipRep}>
        Skip Rep
      </Button>
    </div>
  );
}

function getStyles(theme: Theme): Record<'column' | 'flashBanner', CSSProperties> {
  return {
    column: {
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: theme.spacing.lg,
    },
    flashBanner: {
      backgroundColor: theme.color.accent,
      borderRadius: theme.radii.full,
      padding: `${theme.spacing.xs}px ${theme.spacing.lg}px`,
    },
  };
}
