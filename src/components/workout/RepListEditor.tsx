import { useMemo } from 'react';
import type { CSSProperties } from 'react';
import { Button } from '../primitives/Button';
import { Text } from '../primitives/Text';
import { useTheme } from '../../context/ThemeContext';
import type { Theme } from '../../theme';
import { createRepSpec, type RepSpec } from '../../core';

export interface RepListEditorProps {
  reps: RepSpec[];
  onChange: (reps: RepSpec[]) => void;
  /** First N rows render read-only with no remove button — used by
   * `EditPlanModal` so a rep that's already completed/skipped (or
   * currently active) can't be edited out from under the running
   * session. Default 0 (fully editable) for the pre-session Custom
   * builder. */
  readOnlyCount?: number;
}

/**
 * Shared editable rep-row list: add/edit/remove rows, each with its own
 * distance/target/rest. Used both by `CustomBuilderForm` (building a
 * "6,4,2,4,6" ladder from scratch) and `EditPlanModal` (mutating the plan
 * mid-session) — one editor, two call sites, one data shape.
 *
 * Rows are a CSS grid with fractional (`1fr`) columns rather than
 * fixed-pixel input widths — on a narrow phone screen the three number
 * columns shrink together to fit the container instead of forcing the row
 * (and the whole screen) to overflow horizontally. Column labels live once
 * in a header row instead of being repeated next to every input, which
 * also buys back width for the inputs themselves.
 */
export function RepListEditor({ reps, onChange, readOnlyCount = 0 }: RepListEditorProps) {
  const { theme } = useTheme();
  const styles = useMemo(() => getStyles(theme), [theme]);

  const updateRep = (index: number, patch: Partial<RepSpec>) => {
    onChange(reps.map((rep, i) => (i === index ? { ...rep, ...patch } : rep)));
  };
  const removeRep = (index: number) => onChange(reps.filter((_, i) => i !== index));
  const addRep = () => {
    const last = reps[reps.length - 1];
    onChange([...reps, createRepSpec(last?.distanceMeters ?? 200, last?.targetSeconds ?? 30, last?.restSeconds ?? 90)]);
  };

  return (
    <div style={styles.list}>
      {reps.length > 0 && (
        <div style={styles.headerRow}>
          <span style={styles.indexCell} />
          <Text variant="caption" color="secondary" as="span">
            Meters
          </Text>
          <Text variant="caption" color="secondary" as="span">
            Target (s)
          </Text>
          <Text variant="caption" color="secondary" as="span">
            Rest (s)
          </Text>
          <span style={styles.removeCell} />
        </div>
      )}

      {reps.map((rep, index) => {
        const readOnly = index < readOnlyCount;
        return (
          <div key={rep.id} style={styles.row}>
            <Text variant="caption" color="secondary" as="span">
              #{index + 1}
            </Text>
            <RepField value={rep.distanceMeters} readOnly={readOnly} onChange={(v) => updateRep(index, { distanceMeters: v })} />
            <RepField value={rep.targetSeconds} readOnly={readOnly} onChange={(v) => updateRep(index, { targetSeconds: v })} />
            <RepField value={rep.restSeconds} readOnly={readOnly} onChange={(v) => updateRep(index, { restSeconds: v })} />
            <div style={styles.removeCell}>
              {!readOnly && (
                <Button variant="ghost" size="md" onClick={() => removeRep(index)} aria-label={`Remove rep ${index + 1}`}>
                  ✕
                </Button>
              )}
            </div>
          </div>
        );
      })}
      <Button variant="secondary" onClick={addRep}>
        + Add Rep
      </Button>
    </div>
  );
}

function RepField({ value, readOnly, onChange }: { value: number; readOnly: boolean; onChange: (v: number) => void }) {
  const { theme } = useTheme();
  if (readOnly) {
    return (
      <Text variant="caption" color="secondary" as="span">
        {value}
      </Text>
    );
  }
  return (
    <input
      type="number"
      min={0}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      style={{
        width: '100%',
        minWidth: 0,
        boxSizing: 'border-box',
        fontFamily: theme.type.fontFamily,
        fontSize: theme.type.size.sm,
        padding: `${theme.spacing.xxs}px ${theme.spacing.xs}px`,
        borderRadius: theme.radii.sm,
        border: `1px solid ${theme.color.border}`,
        backgroundColor: theme.color.background,
        color: theme.color.textPrimary,
      }}
    />
  );
}

function getStyles(theme: Theme): Record<'list' | 'headerRow' | 'row' | 'indexCell' | 'removeCell', CSSProperties> {
  const gridColumns: CSSProperties = {
    display: 'grid',
    gridTemplateColumns: 'minmax(20px, auto) minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr) minmax(28px, auto)',
    alignItems: 'center',
    gap: theme.spacing.xs,
  };
  return {
    list: {
      display: 'flex',
      flexDirection: 'column',
      gap: theme.spacing.sm,
      width: '100%',
      minWidth: 0,
    },
    headerRow: {
      ...gridColumns,
      padding: `0 ${theme.spacing.sm}px`,
    },
    row: {
      ...gridColumns,
      padding: theme.spacing.sm,
      backgroundColor: theme.color.surfaceElevated,
      borderRadius: theme.radii.md,
      border: `1px solid ${theme.color.border}`,
    },
    indexCell: {
      display: 'block',
    },
    removeCell: {
      display: 'flex',
      justifyContent: 'flex-end',
    },
  };
}
