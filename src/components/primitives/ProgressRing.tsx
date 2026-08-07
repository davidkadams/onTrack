import type { CSSProperties, ReactNode } from 'react';
import { useMemo } from 'react';
import { useTheme } from '../../context/ThemeContext';

export interface ProgressRingProps {
  /** 0..1, clamped. */
  progress: number;
  size?: number;
  strokeWidth?: number;
  trackColor?: string;
  progressColor?: string;
  children?: ReactNode;
}

/** SVG circular progress indicator used for the rest countdown and the
 * running rep clock. Purely presentational — callers supply `progress`
 * computed from the state machine's phase/rep-elapsed values. */
export function ProgressRing({ progress, size = 220, strokeWidth = 12, trackColor, progressColor, children }: ProgressRingProps) {
  const { theme } = useTheme();
  const styles = useMemo(() => getStyles(), []);

  const clamped = Math.min(1, Math.max(0, progress));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - clamped);

  return (
    <div style={{ ...styles.wrapper, width: size, height: size }}>
      <svg width={size} height={size} style={styles.svg}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={trackColor ?? theme.color.border}
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={progressColor ?? theme.color.accent}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          style={{ transition: `stroke-dashoffset ${theme.duration.base}ms linear` }}
        />
      </svg>
      <div style={styles.content}>{children}</div>
    </div>
  );
}

function getStyles(): Record<'wrapper' | 'svg' | 'content', CSSProperties> {
  return {
    wrapper: {
      position: 'relative',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
    },
    svg: {
      position: 'absolute',
      top: 0,
      left: 0,
      transform: 'rotate(-90deg)',
    },
    content: {
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
    },
  };
}
