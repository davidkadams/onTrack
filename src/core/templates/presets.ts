import { buildTempoWorkout } from '../models/workout';
import type { Workout } from '../models/workout';

/**
 * Editable starting points for Tempo workouts, not locked-in
 * prescriptions — the builder UI lets the athlete tweak any field after
 * picking one. Ids are stable literals (not `generateId()`) so
 * re-rendering the picker doesn't churn identity.
 */
export const TEMPO_PRESETS: Workout[] = [
  {
    ...buildTempoWorkout({
      name: '6 × 200m @ 30s',
      repCount: 6,
      distanceMeters: 200,
      targetSeconds: 30,
      restSeconds: 120,
      source: 'preset',
    }),
    id: 'preset_6x200',
  },
  {
    ...buildTempoWorkout({
      name: '10 × 100m @ 15s',
      repCount: 10,
      distanceMeters: 100,
      targetSeconds: 15,
      restSeconds: 60,
      source: 'preset',
    }),
    id: 'preset_10x100',
  },
  {
    ...buildTempoWorkout({
      name: '4 × 400m @ 75s',
      repCount: 4,
      distanceMeters: 400,
      targetSeconds: 75,
      restSeconds: 180,
      source: 'preset',
    }),
    id: 'preset_4x400',
  },
];

export function getTempoPresetById(id: string): Workout | undefined {
  return TEMPO_PRESETS.find((workout) => workout.id === id);
}
