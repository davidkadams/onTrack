import { useEffect, useRef, useState } from 'react';
import { ScreenContainer } from '../primitives/ScreenContainer';
import { Card } from '../primitives/Card';
import { Button } from '../primitives/Button';
import { Text } from '../primitives/Text';
import { ConfirmDialog } from '../primitives/ConfirmDialog';
import { PhaseTimer } from './PhaseTimer';
import { RepRunner } from './RepRunner';
import { EditRepTimeForm } from './EditRepTimeForm';
import { EditPlanModal } from './EditPlanModal';
import { RepBoard } from './RepBoard';
import { useSessionRunner } from '../../hooks/useSessionRunner';
import { useTheme } from '../../context/ThemeContext';
import type { Session, SplitMarkLabel, Workout } from '../../core';

export interface SessionScreenProps {
  workout: Workout;
  onSessionEnded: (session: Session, workout: Workout) => void;
}

const PHASE_LABEL: Record<string, string> = {
  idle: 'Ready to start',
  rep: 'Rep',
  rest: 'Rest',
  done: 'Workout complete',
};

const SPLIT_FLASH_DURATION_MS = 900;

/** Guided walk through rep → rest → … → done, driven by
 * `useSessionRunner` (the React/browser seam over the pure
 * `core/stateMachine`). Branches only on `phase` to decide what to
 * render — never computes timing itself. */
export function SessionScreen({ workout, onSessionEnded }: SessionScreenProps) {
  const { theme } = useTheme();
  const [flashLabel, setFlashLabel] = useState<SplitMarkLabel | null>(null);
  const flashTimeoutRef = useRef<number | null>(null);

  const runner = useSessionRunner({
    workout,
    onSplitCue: (label) => {
      setFlashLabel(label);
      if (flashTimeoutRef.current !== null) window.clearTimeout(flashTimeoutRef.current);
      flashTimeoutRef.current = window.setTimeout(() => setFlashLabel(null), SPLIT_FLASH_DURATION_MS);
    },
  });
  const { runtimeState, phase, phaseElapsedSeconds, repElapsedSeconds } = runner;

  const [editPlanOpen, setEditPlanOpen] = useState(false);
  const [confirmEndOpen, setConfirmEndOpen] = useState(false);

  useEffect(() => {
    if (phase === 'done') {
      onSessionEnded(runtimeState.session, workout);
    }
    // Only phase transitions should trigger this.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const currentRep = workout.reps[runtimeState.currentRepIndex];
  const totalReps = workout.reps.length;
  const showRepPosition = phase === 'rep' || phase === 'rest';

  const previousRepIndex = runtimeState.currentRepIndex - 1;
  const previousRepResult =
    phase === 'rest' && previousRepIndex >= 0 ? runtimeState.session.repResults[previousRepIndex] : null;
  const restSeconds = phase === 'rest' ? workout.reps[previousRepIndex]?.restSeconds ?? 0 : 0;

  const showSessionControls = phase !== 'idle' && phase !== 'done';

  return (
    <ScreenContainer>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <Text variant="caption" color="secondary">
            {showRepPosition ? `Rep ${runtimeState.currentRepIndex + 1} of ${totalReps}` : ' '}
          </Text>
          <Text variant="title">{PHASE_LABEL[phase]}</Text>
        </div>
        {showSessionControls && (
          <div style={{ display: 'flex', gap: theme.spacing.sm }}>
            <Button variant="ghost" size="md" onClick={() => setEditPlanOpen(true)}>
              Edit Plan
            </Button>
            <Button variant="ghost" size="md" onClick={() => setConfirmEndOpen(true)}>
              End
            </Button>
          </div>
        )}
      </div>

      {phase === 'idle' && (
        <Card padding="xl">
          <Text variant="subtitle">{workout.name}</Text>
          <Text variant="caption" color="secondary">
            {totalReps} reps
          </Text>
          <div style={{ marginTop: theme.spacing.lg }}>
            <Button variant="primary" size="lg" fullWidth onClick={runner.startSession}>
              Start Workout
            </Button>
          </div>
        </Card>
      )}

      {phase === 'rep' && currentRep && (
        <RepRunner
          distanceMeters={currentRep.distanceMeters}
          targetSeconds={currentRep.targetSeconds}
          running={runtimeState.repClockStartedAtMs !== null}
          elapsedSeconds={repElapsedSeconds}
          flashLabel={flashLabel}
          onStart={runner.startRep}
          onLogRep={runner.logRep}
          onSkipRep={runner.skipRep}
        />
      )}

      {phase === 'rest' && (
        <>
          <PhaseTimer label="Rest" totalSeconds={restSeconds} elapsedSeconds={phaseElapsedSeconds} onSkip={runner.skipRest} skipLabel="Skip Rest" />
          {previousRepResult && previousRepResult.status === 'completed' && (
            <EditRepTimeForm
              repResult={previousRepResult}
              onSave={(seconds) => runner.editRepTime(previousRepResult.repIndex, seconds)}
            />
          )}
        </>
      )}

      {phase !== 'idle' && (
        <div>
          <Text variant="caption" color="secondary">
            Board
          </Text>
          <RepBoard reps={runtimeState.session.repResults} currentRepIndex={runtimeState.currentRepIndex} />
        </div>
      )}

      {editPlanOpen && (
        <EditPlanModal
          open
          workout={runtimeState.workout}
          currentRepIndex={runtimeState.currentRepIndex}
          onSave={(updated) => {
            runner.editWorkout(updated);
            setEditPlanOpen(false);
          }}
          onClose={() => setEditPlanOpen(false)}
        />
      )}

      <ConfirmDialog
        open={confirmEndOpen}
        title="End workout?"
        message="Your progress for this session will be lost — it isn't saved."
        confirmLabel="End Workout"
        destructive
        onCancel={() => setConfirmEndOpen(false)}
        onConfirm={() => {
          setConfirmEndOpen(false);
          runner.abandon();
        }}
      />
    </ScreenContainer>
  );
}
