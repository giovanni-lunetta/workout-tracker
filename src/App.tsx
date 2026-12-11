import { useEffect } from 'react';
import { ActiveWorkoutBar } from './components/ActiveWorkoutBar';
import { BottomNav } from './components/BottomNav';
import { WorkoutSummaryModal } from './components/WorkoutSummaryModal';
import { ActiveWorkoutPage } from './pages/ActiveWorkoutPage';
import { HistoryPage } from './pages/HistoryPage';
import { LibrarySettingsPage } from './pages/LibrarySettingsPage';
import { ProgressPage } from './pages/ProgressPage';
import { SplitsPage } from './pages/SplitsPage';
import { TodayPage } from './pages/TodayPage';
import { useRestTimerAlarm } from './hooks/useRestTimerAlarm';
import { useStore } from './store/useStore';

export function App() {
  const hydrated = useStore((s) => s.hydrated);
  const hydrate = useStore((s) => s.hydrate);
  const activeTab = useStore((s) => s.activeTab);
  const activeWorkout = useStore((s) => s.activeWorkout);
  const showActiveWorkoutScreen = useStore((s) => s.showActiveWorkoutScreen);
  const lastFinishedWorkout = useStore((s) => s.lastFinishedWorkout);
  const dismissWorkoutSummary = useStore((s) => s.dismissWorkoutSummary);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  useRestTimerAlarm();

  if (!hydrated) {
    return (
      <div className="app-viewport">
        <div
          className="app-shell"
          style={{ alignItems: 'center', justifyContent: 'center', gap: 12 }}
        >
          <img src="./icon-192.png" alt="Tempo" style={{ width: 56, height: 56, borderRadius: 16 }} />
          <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--text-secondary)' }}>
            Loading Tempo...
          </div>
        </div>
      </div>
    );
  }

  const hasMiniBar = Boolean(activeWorkout && !showActiveWorkoutScreen);
  const hasFullscreenOverlay = Boolean((showActiveWorkoutScreen && activeWorkout) || lastFinishedWorkout);

  return (
    <div className="app-viewport">
      <div className="app-shell">
        <main className={`page-scroll ${hasMiniBar ? 'has-active-bar' : ''} ${hasFullscreenOverlay ? 'scroll-locked' : ''}`}>
          {activeTab === 'today' && <TodayPage />}
          {activeTab === 'splits' && <SplitsPage />}
          {activeTab === 'history' && <HistoryPage />}
          {activeTab === 'progress' && <ProgressPage />}
          {activeTab === 'more' && <LibrarySettingsPage />}
        </main>

        <ActiveWorkoutBar />
        <BottomNav />

        {showActiveWorkoutScreen && activeWorkout && <ActiveWorkoutPage />}

        {lastFinishedWorkout && (
          <WorkoutSummaryModal
            session={lastFinishedWorkout}
            onClose={dismissWorkoutSummary}
          />
        )}
      </div>
    </div>
  );
}

export default App;
