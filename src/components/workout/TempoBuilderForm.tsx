import { useMemo, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { Card } from '../primitives/Card';
import { Button } from '../primitives/Button';
import { Text } from '../primitives/Text';
import { TemplatePicker } from './TemplatePicker';
import { useTheme } from '../../context/ThemeContext';
import type { Theme } from '../../theme';
import { TEMPO_PRESETS, buildTempoWorkout, type Workout } from '../../core';

export interface TempoBuilderFormProps {
  initialWorkout: Workout;
  onContinue: (workout: Workout) => void;
  onBack: () => void;
}

interface FormFields {
  name: string;
  repCount: number;
  distanceMeters: number;
  targetSeconds: number;
  restSeconds: number;
  splitQuarter: boolean;
  splitHalf: boolean;
}

function fieldsFromWorkout(workout: Workout): FormFields {
  const firstRep = workout.reps[0];
  return {
    name: workout.name,
    repCount: workout.reps.length || 1,
    distanceMeters: firstRep?.distanceMeters ?? 200,
    targetSeconds: firstRep?.targetSeconds ?? 30,
    restSeconds: firstRep?.restSeconds ?? 90,
    splitQuarter: workout.coaching.splitMarks.quarter,
    splitHalf: workout.coaching.splitMarks.half,
  };
}

function workoutFromFields(fields: FormFields): Workout {
  return buildTempoWorkout({
    name: fields.name || 'Tempo workout',
    repCount: Math.max(1, fields.repCount),
    distanceMeters: Math.max(1, fields.distanceMeters),
    targetSeconds: Math.max(1, fields.targetSeconds),
    restSeconds: Math.max(0, fields.restSeconds),
    coaching: { splitMarks: { quarter: fields.splitQuarter, half: fields.splitHalf } },
  });
}

/** Tempo: same distance/time/rest across every rep. Pick a preset (seeds
 * every field, still fully editable) or just fill the form from scratch. */
export function TempoBuilderForm({ initialWorkout, onContinue, onBack }: TempoBuilderFormProps) {
  const { theme } = useTheme();
  const styles = useMemo(() => getStyles(theme), [theme]);
  const [fields, setFields] = useState<FormFields>(() => fieldsFromWorkout(initialWorkout));
  const [selectedPresetId, setSelectedPresetId] = useState<string | null>(
    TEMPO_PRESETS.some((p) => p.id === initialWorkout.id) ? initialWorkout.id : null,
  );

  const update = <K extends keyof FormFields>(key: K, value: FormFields[K]) =>
    setFields((current) => ({ ...current, [key]: value }));

  return (
    <>
      <Text variant="title">Tempo workout</Text>

      <Text variant="subtitle">Presets</Text>
      <TemplatePicker
        workouts={TEMPO_PRESETS}
        selectedId={selectedPresetId}
        onSelect={(preset) => {
          setFields(fieldsFromWorkout(preset));
          setSelectedPresetId(preset.id);
        }}
      />

      <Card padding="xl">
        <div style={styles.grid}>
          <Field label="Name" span={2}>
            <input style={styles.input} value={fields.name} onChange={(e) => update('name', e.target.value)} />
          </Field>
          <Field label="Reps">
            <input style={styles.input} type="number" min={1} value={fields.repCount} onChange={(e) => update('repCount', Number(e.target.value))} />
          </Field>
          <Field label="Distance (m)">
            <input
              style={styles.input}
              type="number"
              min={1}
              value={fields.distanceMeters}
              onChange={(e) => update('distanceMeters', Number(e.target.value))}
            />
          </Field>
          <Field label="Target time (s)">
            <input
              style={styles.input}
              type="number"
              min={1}
              value={fields.targetSeconds}
              onChange={(e) => update('targetSeconds', Number(e.target.value))}
            />
          </Field>
          <Field label="Rest between reps">
            <div style={styles.durationRow}>
              <div style={styles.durationInputWrap}>
                <input
                  style={styles.durationInput}
                  type="number"
                  min={0}
                  value={Math.floor(fields.restSeconds / 60)}
                  onChange={(e) => update('restSeconds', Number(e.target.value) * 60 + (fields.restSeconds % 60))}
                />
              </div>
              <Text variant="caption" color="secondary" as="span">
                min
              </Text>
              <div style={styles.durationInputWrap}>
                <input
                  style={styles.durationInput}
                  type="number"
                  min={0}
                  max={59}
                  value={fields.restSeconds % 60}
                  onChange={(e) => update('restSeconds', Math.floor(fields.restSeconds / 60) * 60 + Number(e.target.value))}
                />
              </div>
              <Text variant="caption" color="secondary" as="span">
                sec
              </Text>
            </div>
          </Field>
          <Field label="Split mark callouts" span={2}>
            <div style={styles.checkRow}>
              <label style={styles.checkboxRow}>
                <input type="checkbox" checked={fields.splitQuarter} onChange={(e) => update('splitQuarter', e.target.checked)} />
                <Text variant="caption" color="secondary" as="span">
                  Quarter
                </Text>
              </label>
              <label style={styles.checkboxRow}>
                <input type="checkbox" checked={fields.splitHalf} onChange={(e) => update('splitHalf', e.target.checked)} />
                <Text variant="caption" color="secondary" as="span">
                  Half
                </Text>
              </label>
            </div>
          </Field>
        </div>

        <div style={styles.actions}>
          <Button variant="ghost" onClick={onBack}>
            Back
          </Button>
          <Button variant="primary" size="lg" onClick={() => onContinue(workoutFromFields(fields))}>
            Continue
          </Button>
        </div>
      </Card>
    </>
  );
}

function Field({ label, span, children }: { label: string; span?: number; children: ReactNode }) {
  const { theme } = useTheme();
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: theme.spacing.xxs, gridColumn: span ? `span ${span}` : undefined }}>
      <Text variant="caption" color="secondary">
        {label}
      </Text>
      {children}
    </div>
  );
}

function getStyles(theme: Theme): Record<'grid' | 'input' | 'durationRow' | 'durationInputWrap' | 'durationInput' | 'checkRow' | 'checkboxRow' | 'actions', CSSProperties> {
  return {
    grid: {
      display: 'grid',
      gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
      gap: theme.spacing.md,
      marginBottom: theme.spacing.lg,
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
    durationRow: {
      display: 'flex',
      alignItems: 'center',
      gap: theme.spacing.xs,
    },
    durationInputWrap: {
      flex: '1 1 0',
      minWidth: 0,
    },
    durationInput: {
      width: '100%',
      minWidth: 0,
      boxSizing: 'border-box',
      fontFamily: theme.type.fontFamily,
      fontSize: theme.type.size.md,
      padding: `${theme.spacing.sm}px ${theme.spacing.xs}px`,
      borderRadius: theme.radii.md,
      border: `1px solid ${theme.color.border}`,
      backgroundColor: theme.color.background,
      color: theme.color.textPrimary,
      textAlign: 'center',
    },
    checkRow: {
      display: 'flex',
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
