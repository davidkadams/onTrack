import { useMemo } from 'react';
import type { CSSProperties } from 'react';
import { Text } from '../primitives/Text';
import { useTheme } from '../../context/ThemeContext';
import type { Theme } from '../../theme';
import { formatTime, getPaceRating, type RepResult } from '../../core';

export interface RepBoardProps {
  reps: RepResult[];
  currentRepIndex?: number;
}

/**
 * Live/end-of-session visualization board — one horizontal bar per rep,
 * length proportional to actual (or target, for pending reps) time,
 * colored by pace direction. Plain themed `div`s, not an SVG/chart
 * library: on an RN port this is a `View` with a `width` percentage,
 * which is if anything MORE directly portable than SVG would be (no
 * react-native-svg dependency needed). In-memory only, no persistence.
 */
export function RepBoard({ reps, currentRepIndex }: RepBoardProps) {
  const { theme } = useTheme();
  const styles = useMemo(() => getStyles(theme), [theme]);

  const maxSeconds = Math.max(1, ...reps.map((rep) => rep.actualSeconds ?? rep.targetSeconds));

  return (
    <div style={styles.board}>
      {reps.map((rep, index) => {
        const isCurrent = index === currentRepIndex;
        const referenceSeconds = rep.actualSeconds ?? rep.targetSeconds;
        const widthPercent = Math.min(100, (referenceSeconds / maxSeconds) * 100);
        const barColor = barColorFor(rep, theme);

        return (
          <div key={rep.repId} style={{ ...styles.row, ...(isCurrent ? styles.rowCurrent : null) }}>
            <div style={styles.indexCell}>
              <Text variant="caption" color="secondary" as="span">
                #{index + 1}
              </Text>
            </div>
            <div style={styles.track}>
              <div
                style={{
                  ...styles.fill,
                  width: `${widthPercent}%`,
                  backgroundColor: barColor,
                  opacity: rep.status === 'pending' ? 0.25 : rep.status === 'skipped' ? 0.4 : 1,
                }}
              />
            </div>
            <div style={styles.valueCell}>
              <Text variant="mono" as="span">
                {rep.actualSeconds !== null ? formatTime(rep.actualSeconds) : rep.status === 'skipped' ? 'skip' : '—'}
              </Text>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function barColorFor(rep: RepResult, theme: Theme): string {
  if (rep.status === 'pending') return theme.color.border;
  if (rep.status === 'skipped') return theme.color.paceSkipped;
  if (rep.deltaSeconds === null) return theme.color.paceOnTarget;
  switch (getPaceRating(rep.deltaSeconds)) {
    case 'ahead':
      return theme.color.paceAhead;
    case 'caution':
      return theme.color.warning;
    case 'off':
      return theme.color.paceBehind;
  }
}

function getStyles(theme: Theme): Record<'board' | 'row' | 'rowCurrent' | 'indexCell' | 'track' | 'fill' | 'valueCell', CSSProperties> {
  return {
    board: {
      display: 'flex',
      flexDirection: 'column',
      gap: theme.spacing.xs,
    },
    row: {
      display: 'flex',
      alignItems: 'center',
      gap: theme.spacing.sm,
      padding: `${theme.spacing.xxs}px 0`,
    },
    rowCurrent: {
      backgroundColor: theme.color.accentSubtle,
      borderRadius: theme.radii.sm,
      padding: theme.spacing.xxs,
    },
    indexCell: {
      width: 28,
      flexShrink: 0,
    },
    track: {
      flex: 1,
      height: 14,
      backgroundColor: theme.color.surfaceElevated,
      borderRadius: theme.radii.full,
      overflow: 'hidden',
    },
    fill: {
      height: '100%',
      borderRadius: theme.radii.full,
      transition: `width ${theme.duration.base}ms ease`,
    },
    valueCell: {
      width: 56,
      flexShrink: 0,
      textAlign: 'right',
    },
  };
}
