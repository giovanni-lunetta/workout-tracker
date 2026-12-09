import { useMemo, useRef, useState } from 'react';
import {
  Copy,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Link2,
  MapPin,
  Plus,
  Search,
  Smartphone,
  Sparkles,
  Trash2,
  Upload,
  Video,
} from 'lucide-react';
import { ExercisePickerModal } from '../components/ExercisePickerModal';
import { exportFullBackupJSON, exportWorkoutsToCSV } from '../core/csvPortability';
import { EQUIPMENT_LABELS, MUSCLE_LABELS } from '../core/types';
import type { MuscleGroup } from '../core/types';
import { useStore } from '../store/useStore';

function downloadTextFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function LibrarySettingsPage() {
  const settings = useStore((s) => s.settings);
  const workouts = useStore((s) => s.workouts);
  const customExercises = useStore((s) => s.customExercises);
  const splits = useStore((s) => s.splits);
  const bodyMetrics = useStore((s) => s.bodyMetrics);
  const exerciseNotes = useStore((s) => s.exerciseNotes);
  const exerciseVideoUrls = useStore((s) => s.exerciseVideoUrls);
  const gyms = useStore((s) => s.gyms) ?? [];
  const activeGymId = useStore((s) => s.activeGymId);
  const activeWorkout = useStore((s) => s.activeWorkout);
  const version = useStore((s) => s.version);

  const getAllExercises = useStore((s) => s.getAllExercises);
  const duplicateExercise = useStore((s) => s.duplicateExercise);
  const deleteCustomExercise = useStore((s) => s.deleteCustomExercise);
  const setExerciseVideoUrl = useStore((s) => s.setExerciseVideoUrl);
  const addGym = useStore((s) => s.addGym);
  const deleteGym = useStore((s) => s.deleteGym);
  const setActiveGym = useStore((s) => s.setActiveGym);
  const updateSettings = useStore((s) => s.updateSettings);
  const loadSampleData = useStore((s) => s.loadSampleData);
  const clearSampleData = useStore((s) => s.clearSampleData);
  const importBackupJSON = useStore((s) => s.importBackupJSON);
  const importFromCSV = useStore((s) => s.importFromCSV);
  const resetAllData = useStore((s) => s.resetAllData);

  const [tab, setTab] = useState<'exercises' | 'settings'>('exercises');
  const [search, setSearch] = useState('');
  const [muscleFilter, setMuscleFilter] = useState<MuscleGroup | 'all'>('all');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingVideoId, setEditingVideoId] = useState<string | null>(null);
  const [videoDraft, setVideoDraft] = useState('');
  const [newGymName, setNewGymName] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const jsonInputRef = useRef<HTMLInputElement | null>(null);
  const csvInputRef = useRef<HTMLInputElement | null>(null);

  const allExercises = useMemo(
    () => getAllExercises(),
    [getAllExercises, customExercises, exerciseVideoUrls]
  );
  const hasSampleData = workouts.some((w) => w.id.startsWith('demo_'));

  const filteredExercises = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allExercises.filter((ex) => {
      if (muscleFilter !== 'all' && ex.primaryMuscle !== muscleFilter) return false;
      if (!q) return true;
      return (
        ex.name.toLowerCase().includes(q) ||
        MUSCLE_LABELS[ex.primaryMuscle].toLowerCase().includes(q) ||
        EQUIPMENT_LABELS[ex.equipment].toLowerCase().includes(q)
      );
    });
  }, [allExercises, muscleFilter, search]);

  const handleExportJSON = () => {
    const content = exportFullBackupJSON({
      version,
      settings,
      customExercises,
      splits,
      workouts,
      activeWorkout,
      bodyMetrics,
      exerciseNotes,
      exerciseVideoUrls,
      gyms,
      activeGymId,
    });
    downloadTextFile(`tempo-backup-${new Date().toISOString().slice(0, 10)}.json`, content, 'application/json');
    setStatusMsg('Full JSON backup downloaded.');
  };

  const handleExportCSV = () => {
    const content = exportWorkoutsToCSV(workouts, allExercises);
    downloadTextFile(`tempo-workouts-${new Date().toISOString().slice(0, 10)}.csv`, content, 'text/csv');
    setStatusMsg('Workout history exported to CSV.');
  };

  const handleImportJSON = async (file: File) => {
    try {
      const text = await file.text();
      importBackupJSON(text);
      setStatusMsg('Backup restored successfully!');
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Failed to parse backup JSON.');
    }
  };

  const handleImportCSV = async (file: File) => {
    try {
      const text = await file.text();
      const res = importFromCSV(text);
      setStatusMsg(
        `Imported ${res.importedWorkouts} ${res.importedWorkouts === 1 ? 'workout' : 'workouts'} (${res.sourceFormat.toUpperCase()} format)${res.newExercises > 0 ? ` + ${res.newExercises} custom exercises` : ''}.`
      );
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Failed to import CSV.');
    }
  };

  return (
    <div>
      <header className="page-header">
        <div>
          <h1 className="page-title">{tab === 'exercises' ? 'Exercise Library' : 'Settings & Data'}</h1>
          <p className="page-subtitle">
            {tab === 'exercises'
              ? `${allExercises.length} exercises (${customExercises.length} custom)`
              : 'Preferences, backups & CSV import'}
          </p>
        </div>
        {tab === 'exercises' && (
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setShowCreateModal(true)}>
            <Plus size={14} /> Custom
          </button>
        )}
      </header>

      <div className="segmented" style={{ marginBottom: 16 }}>
        <button
          id="library-subtab-exercises"
          type="button"
          className={`segmented-btn ${tab === 'exercises' ? 'active' : ''}`}
          onClick={() => setTab('exercises')}
        >
          Exercises
        </button>
        <button
          id="library-subtab-settings"
          type="button"
          className={`segmented-btn ${tab === 'settings' ? 'active' : ''}`}
          onClick={() => setTab('settings')}
        >
          Settings & Data
        </button>
      </div>

      {tab === 'exercises' ? (
        <>
          <div style={{ position: 'relative', marginBottom: 10 }}>
            <Search
              size={16}
              style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}
            />
            <input
              className="input"
              style={{ paddingLeft: 38 }}
              placeholder="Search exercises, muscles, equipment..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="h-scroll-wrap" style={{ marginBottom: 12 }}>
            <div className="h-scroll">
              {(['all', 'chest', 'lats', 'upper_back', 'front_delts', 'side_delts', 'biceps', 'triceps', 'quads', 'hamstrings', 'glutes', 'calves', 'abs'] as (MuscleGroup | 'all')[]).map(
                (m) => (
                  <button
                    key={m}
                    type="button"
                    className={`chip ${muscleFilter === m ? 'chip-cobalt' : ''}`}
                    style={{ padding: '6px 12px', flexShrink: 0 }}
                    onClick={() => setMuscleFilter(m)}
                  >
                    {m === 'all' ? 'All' : MUSCLE_LABELS[m]}
                  </button>
                )
              )}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {filteredExercises.map((ex) => {
              const isEditingVideo = editingVideoId === ex.id;
              return (
                <div key={ex.id} className="card-compact">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ fontWeight: 700, fontSize: 14.5, lineHeight: 1.3 }}>
                        {ex.name}
                        {ex.isCustom && (
                          <span className="chip chip-cobalt" style={{ marginLeft: 7, padding: '1px 7px', fontSize: 10 }}>
                            Custom
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: 11.5, color: 'var(--cobalt-bright)', marginTop: 2 }}>
                        {MUSCLE_LABELS[ex.primaryMuscle]}
                        {ex.secondaryMuscles.length > 0 &&
                          ` · ${ex.secondaryMuscles.map((s) => MUSCLE_LABELS[s]).join(', ')}`}
                        {' · '}
                        <span style={{ color: 'var(--text-muted)' }}>{EQUIPMENT_LABELS[ex.equipment]}</span>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
                      <button
                        type="button"
                        className="btn-icon"
                        style={{
                          width: 30,
                          height: 30,
                          minHeight: 30,
                          color: isEditingVideo
                            ? 'var(--cobalt-bright)'
                            : ex.videoUrl
                              ? 'var(--text-secondary)'
                              : 'var(--text-muted)',
                          opacity: isEditingVideo || ex.videoUrl ? 1 : 0.65,
                        }}
                        onClick={() => {
                          if (isEditingVideo) {
                            setEditingVideoId(null);
                          } else {
                            setEditingVideoId(ex.id);
                            setVideoDraft(ex.videoUrl ?? '');
                          }
                        }}
                        title={ex.videoUrl ? 'Edit form video URL' : 'Attach form video URL'}
                        aria-label={`Set video link for ${ex.name}`}
                      >
                        <Link2 size={13} />
                      </button>
                      <button
                        type="button"
                        className="btn-icon"
                        style={{ width: 30, height: 30, minHeight: 30 }}
                        onClick={() => duplicateExercise(ex.id)}
                        title="Duplicate as custom variation"
                        aria-label={`Duplicate ${ex.name}`}
                      >
                        <Copy size={13} />
                      </button>
                      {ex.isCustom && (
                        <button
                          type="button"
                          className="btn-icon"
                          style={{ width: 30, height: 30, minHeight: 30 }}
                          onClick={() => deleteCustomExercise(ex.id)}
                          title="Delete custom exercise"
                          aria-label={`Delete ${ex.name}`}
                        >
                          <Trash2 size={13} color="var(--danger)" />
                        </button>
                      )}
                    </div>
                  </div>

                  {ex.cues && (
                    <p style={{ margin: '6px 0 0', fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                      {ex.cues}
                    </p>
                  )}

                  {ex.videoUrl && !isEditingVideo && (
                    <div style={{ marginTop: 8 }}>
                      <a
                        href={ex.videoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="chip chip-cobalt"
                        style={{ textDecoration: 'none', padding: '4px 10px' }}
                      >
                        <Video size={12} />
                        {ex.videoLabel ?? 'Watch Form Video'}
                        <ExternalLink size={11} />
                      </a>
                    </div>
                  )}

                  {isEditingVideo && (
                    <div style={{ marginTop: 9, display: 'flex', gap: 6, alignItems: 'center' }}>
                      <input
                        type="url"
                        className="input"
                        style={{ minHeight: 34, fontSize: 12, flex: 1 }}
                        placeholder="https://www.youtube.com/watch?v=..."
                        value={videoDraft}
                        onChange={(e) => setVideoDraft(e.target.value)}
                        autoFocus
                      />
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        style={{ minHeight: 34 }}
                        onClick={() => {
                          setExerciseVideoUrl(ex.id, videoDraft);
                          setEditingVideoId(null);
                        }}
                      >
                        Save
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {statusMsg && (
            <div className="card-compact" style={{ background: 'var(--emerald-dim)', borderColor: 'hsla(156, 74%, 46%, 0.35)', color: 'var(--emerald)', fontSize: 13, fontWeight: 600 }}>
              {statusMsg}
            </div>
          )}

          {/* Gym Profiles (Multi-Gym Weight Tracking) */}
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 800, fontSize: 15 }}>
              <MapPin size={16} color="var(--cobalt-bright)" /> Gym Locations
            </div>
            <p style={{ margin: 0, fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
              Machines and cable stacks vary between gyms. Tagging your gym keeps previous weights & progression accurate per location.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {gyms.map((g) => (
                <div
                  key={g.id}
                  className="card-compact"
                  style={{
                    background: 'var(--bg-input)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    borderColor: activeGymId === g.id ? 'hsla(221, 96%, 60%, 0.45)' : 'var(--border-subtle)',
                  }}
                >
                  <button
                    type="button"
                    style={{ flex: 1, textAlign: 'left', fontWeight: 700, fontSize: 13.5, display: 'flex', alignItems: 'center', gap: 8 }}
                    onClick={() => setActiveGym(g.id)}
                  >
                    <span>{g.name}</span>
                    {activeGymId === g.id && <span className="chip chip-cobalt" style={{ padding: '1px 7px', fontSize: 10 }}>Default</span>}
                  </button>
                  {gyms.length > 1 && (
                    <button type="button" className="btn-icon" style={{ width: 30, height: 30, minHeight: 30 }} onClick={() => deleteGym(g.id)} aria-label={`Delete ${g.name}`}>
                      <Trash2 size={13} color="var(--danger)" />
                    </button>
                  )}
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <input
                className="input"
                style={{ minHeight: 38, fontSize: 13, flex: 1 }}
                placeholder="e.g., Home, Travel Gym"
                value={newGymName}
                onChange={(e) => setNewGymName(e.target.value)}
              />
              <button
                type="button"
                className="btn btn-primary btn-sm"
                style={{ minHeight: 38 }}
                disabled={!newGymName.trim()}
                onClick={() => {
                  addGym(newGymName);
                  setNewGymName('');
                }}
              >
                <Plus size={14} /> Add
              </button>
            </div>
          </div>

          {/* Training Preferences */}
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ fontWeight: 800, fontSize: 15 }}>Training Preferences</div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <div>
                <div style={{ fontWeight: 600, fontSize: 14 }}>Weight Unit</div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Barbell & progression increments adapt automatically</div>
              </div>
              <div className="segmented" style={{ width: 112, flexShrink: 0 }}>
                <button
                  type="button"
                  className={`segmented-btn ${settings.unit === 'lbs' ? 'active' : ''}`}
                  style={{ minHeight: 30, fontSize: 12 }}
                  onClick={() => updateSettings({ unit: 'lbs' })}
                >
                  lbs
                </button>
                <button
                  type="button"
                  className={`segmented-btn ${settings.unit === 'kg' ? 'active' : ''}`}
                  style={{ minHeight: 30, fontSize: 12 }}
                  onClick={() => updateSettings({ unit: 'kg' })}
                >
                  kg
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <div>
                <div style={{ fontWeight: 600, fontSize: 14 }}>Effort Tracking</div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>RIR (Reps in Reserve) powers smart overload</div>
              </div>
              <div className="segmented" style={{ width: 146, flexShrink: 0 }}>
                {(['rir', 'rpe', 'off'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    className={`segmented-btn ${settings.intensityMetric === m ? 'active' : ''}`}
                    style={{ minHeight: 30, fontSize: 11.5, textTransform: 'uppercase' }}
                    onClick={() => updateSettings({ intensityMetric: m })}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <div>
                <div style={{ fontWeight: 600, fontSize: 14 }}>Default Rest Timer</div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Auto-starts when you check a set</div>
              </div>
              <select
                className="input mono"
                style={{ width: 92, minHeight: 36, flexShrink: 0 }}
                value={settings.defaultRestSeconds}
                onChange={(e) => updateSettings({ defaultRestSeconds: Number(e.target.value) })}
              >
                {[60, 90, 120, 150, 180, 240].map((s) => (
                  <option key={s} value={s}>{s}s</option>
                ))}
              </select>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <div>
                <div style={{ fontWeight: 600, fontSize: 14 }}>Weekly Workout Goal</div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Tracks weekly ring & streak</div>
              </div>
              <select
                className="input mono"
                style={{ width: 92, minHeight: 36, flexShrink: 0 }}
                value={settings.weeklyGoalWorkouts}
                onChange={(e) => updateSettings({ weeklyGoalWorkouts: Number(e.target.value) })}
              >
                {[2, 3, 4, 5, 6, 7].map((d) => (
                  <option key={d} value={d}>{d}/wk</option>
                ))}
              </select>
            </div>

            <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 12, display: 'flex', flexDirection: 'column', gap: 14 }}>
              {[
                {
                  key: 'autoStartRestTimer' as const,
                  title: 'Auto-Start Rest Timer',
                  desc: 'Launch countdown automatically when checking a set',
                },
                {
                  key: 'soundEnabled' as const,
                  title: 'Timer Chime & Click Sound',
                  desc: 'Web Audio chime when rest or hold completes',
                },
                {
                  key: 'keepScreenAwake' as const,
                  title: 'Keep Screen Awake',
                  desc: 'Uses Wake Lock during active gym sessions',
                },
              ].map((item) => {
                const checked = settings[item.key];
                return (
                  <div
                    key={item.key}
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}
                  >
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 14 }}>{item.title}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{item.desc}</div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={checked}
                      className="toggle-switch"
                      onClick={() => updateSettings({ [item.key]: !checked })}
                      aria-label={item.title}
                    >
                      <span className="toggle-switch-knob" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Data Ownership, Backup & CSV Import */}
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ fontWeight: 800, fontSize: 15 }}>Data Portability & Backups</div>
            <p style={{ margin: 0, fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
              100% stored offline on your device via IndexedDB. Export anytime or import history from Hevy or Strong CSV.
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 4 }}>
              <button type="button" className="btn btn-primary btn-sm" onClick={handleExportJSON}>
                <Download size={14} /> Backup JSON
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => jsonInputRef.current?.click()}
              >
                <Upload size={14} /> Restore JSON
              </button>
              <button type="button" className="btn btn-secondary btn-sm" onClick={handleExportCSV}>
                <FileSpreadsheet size={14} /> Export CSV
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => csvInputRef.current?.click()}
              >
                <Upload size={14} /> Import CSV
              </button>
            </div>

            <input
              ref={jsonInputRef}
              type="file"
              accept="application/json,.json"
              style={{ display: 'none' }}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleImportJSON(f);
                e.target.value = '';
              }}
            />
            <input
              ref={csvInputRef}
              type="file"
              accept=".csv,text/csv"
              style={{ display: 'none' }}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleImportCSV(f);
                e.target.value = '';
              }}
            />
          </div>

          {/* Sample Data & Reset */}
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ fontWeight: 800, fontSize: 15 }}>Sample Data & Reset</div>
            <div style={{ display: 'flex', gap: 8 }}>
              {hasSampleData ? (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{ flex: 1 }}
                  onClick={() => {
                    clearSampleData();
                    setStatusMsg('Sample workouts cleared. Ready for your real lifts!');
                  }}
                >
                  Clear Sample Data
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{ flex: 1 }}
                  onClick={() => {
                    loadSampleData();
                    setStatusMsg('Loaded 3 weeks of sample workouts.');
                  }}
                >
                  <Sparkles size={14} /> Load Sample History
                </button>
              )}

              {!confirmReset ? (
                <button
                  type="button"
                  className="btn btn-danger-soft btn-sm"
                  onClick={() => setConfirmReset(true)}
                >
                  Reset App
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-danger-soft btn-sm"
                  onClick={async () => {
                    await resetAllData();
                    setConfirmReset(false);
                    setStatusMsg('All app data reset to defaults.');
                  }}
                >
                  Confirm Wipe
                </button>
              )}
            </div>
          </div>

          {/* iPhone Install Guide */}
          <div className="card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
              <Smartphone size={16} color="var(--cobalt-bright)" />
              <span style={{ fontWeight: 800, fontSize: 14.5 }}>Install on iPhone (Full-Screen App)</span>
            </div>
            <ol style={{ margin: '6px 0 0', paddingLeft: 18, fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.65 }}>
              <li>Open your hosted Tempo URL in <strong>Safari</strong> on iPhone.</li>
              <li>Tap the <strong>Share</strong> button (square with up arrow) at the bottom.</li>
              <li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
              <li>Launch Tempo from your home screen — works offline with zero browser chrome!</li>
            </ol>
          </div>
        </div>
      )}

      {showCreateModal && (
        <ExercisePickerModal
          title="Exercise Library"
          onSelect={() => setShowCreateModal(false)}
          onClose={() => setShowCreateModal(false)}
        />
      )}
    </div>
  );
}
