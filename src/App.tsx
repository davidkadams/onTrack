import { useState } from 'react';
import { StyleSelectScreen } from './components/workout/StyleSelectScreen';
import { TempoBuilderForm } from './components/workout/TempoBuilderForm';
import { CustomBuilderForm } from './components/workout/CustomBuilderForm';
import { WorkoutSummaryConfirm } from './components/workout/WorkoutSummaryConfirm';
import { SessionScreen } from './components/session/SessionScreen';
import { SessionResultsScreen } from './components/results/SessionResultsScreen';
import { ScreenContainer } from './components/primitives/ScreenContainer';
import { Button } from './components/primitives/Button';
import { useTheme } from './context/ThemeContext';
import { TEMPO_PRESETS, createCustomWorkout, type Session, type Workout } from './core';

type Screen =
  | { name: 'styleSelect' }
  | { name: 'tempoBuilder'; draft: Workout }
  | { name: 'customBuilder'; draft: Workout }
  | { name: 'summaryConfirm'; workout: Workout }
  | { name: 'session'; workout: Workout }
  | { name: 'results'; workout: Workout; session: Session };

function blankCustomDraft(): Workout {
  return createCustomWorkout({ name: 'Custom workout', reps: [] });
}

function ThemeToggle() {
  const { toggleMode, mode } = useTheme();
  return (
    <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
      <Button variant="ghost" size="md" onClick={toggleMode}>
        {mode === 'dark' ? 'Light mode' : 'Dark mode'}
      </Button>
    </div>
  );
}

/**
 * Top-level screen router: style select → builder → summary confirm →
 * session → results. This is the only file that knows about that
 * sequencing — each screen component is otherwise self-contained.
 */
export function App() {
  const [screen, setScreen] = useState<Screen>({ name: 'styleSelect' });

  if (screen.name === 'tempoBuilder') {
    return (
      <ScreenContainer>
        <ThemeToggle />
        <TempoBuilderForm
          initialWorkout={screen.draft}
          onBack={() => setScreen({ name: 'styleSelect' })}
          onContinue={(workout) => setScreen({ name: 'summaryConfirm', workout })}
        />
      </ScreenContainer>
    );
  }

  if (screen.name === 'customBuilder') {
    return (
      <ScreenContainer>
        <ThemeToggle />
        <CustomBuilderForm
          initialWorkout={screen.draft}
          onBack={() => setScreen({ name: 'styleSelect' })}
          onContinue={(workout) => setScreen({ name: 'summaryConfirm', workout })}
        />
      </ScreenContainer>
    );
  }

  if (screen.name === 'summaryConfirm') {
    return (
      <WorkoutSummaryConfirm
        workout={screen.workout}
        onEdit={() =>
          setScreen(
            screen.workout.style === 'tempo'
              ? { name: 'tempoBuilder', draft: screen.workout }
              : { name: 'customBuilder', draft: screen.workout },
          )
        }
        onConfirm={() => setScreen({ name: 'session', workout: screen.workout })}
      />
    );
  }

  if (screen.name === 'session') {
    return (
      <SessionScreen
        workout={screen.workout}
        onSessionEnded={(session, workout) => setScreen({ name: 'results', workout, session })}
      />
    );
  }

  if (screen.name === 'results') {
    return (
      <SessionResultsScreen
        session={screen.session}
        workout={screen.workout}
        onDone={() => setScreen({ name: 'styleSelect' })}
      />
    );
  }

  return (
    <StyleSelectScreen
      onSelect={(style) =>
        setScreen(
          style === 'tempo'
            ? { name: 'tempoBuilder', draft: TEMPO_PRESETS[0] }
            : { name: 'customBuilder', draft: blankCustomDraft() },
        )
      }
    />
  );
}
