import React, { useState } from 'react';
import {
  X,
  Volume2,
  VolumeX,
  BookOpen,
  Timer,
  Eye,
  Sun,
  Heart,
  Wind,
  History,
} from 'lucide-react';
import {
  BibleTranslation,
  ChimeIntervalMinutes,
  PlatformSurface,
  RoomMood,
  ScripturePaceMinutes,
  ScriptureTheme,
  SoundEnvironment,
  VigilHistoryItem,
} from '../types/devotional';
import {
  CANDLE_VARIATIONS,
  SCRIPTURE_THEMES,
  SOUND_ENVIRONMENTS,
} from '../data/candles';
import { BIBLE_TRANSLATIONS, parseScriptureReference } from '../services/bibleApi';

interface SanctuarySheetProps {
  isOpen: boolean;
  onClose: () => void;
  soundEnvironment: SoundEnvironment;
  audioEnabled: boolean;
  volume: number;
  onToggleAudio: () => void;
  onSelectEnvironment: (env: SoundEnvironment) => void;
  onChangeVolume: (vol: number) => void;
  surface: PlatformSurface;
  onSelectSurface: (surface: PlatformSurface) => void;
  roomMood: RoomMood;
  onSelectRoomMood: (mood: RoomMood) => void;
  breathPacer: boolean;
  onToggleBreathPacer: () => void;
  chimeIntervalMinutes: ChimeIntervalMinutes;
  onSelectChimeInterval: (minutes: ChimeIntervalMinutes) => void;
  showTimer: boolean;
  onToggleShowTimer: () => void;
  showScripture: boolean;
  onToggleScripture: () => void;
  scriptureTheme: ScriptureTheme;
  onSelectScriptureTheme: (theme: ScriptureTheme) => void;
  onNextScripture: () => void;
  bibleTranslation: BibleTranslation;
  onSelectTranslation: (translation: BibleTranslation) => void;
  scripturePace: ScripturePaceMinutes;
  onSelectScripturePace: (pace: ScripturePaceMinutes) => void;
  customVerses: string[];
  onAddCustomVerse: (ref: string) => void;
  onRemoveCustomVerse: (ref: string) => void;
  activeScriptureText: string;
  activeScriptureRef: string;
  meditationSecondsLeft: number | null;
  onStartMeditation: (minutes: number | null) => void;
  keepAwake: boolean;
  wakeLockSupported: boolean;
  onToggleKeepAwake: () => void;
  dedication: string;
  onChangeDedication: (value: string) => void;
  history: VigilHistoryItem[];
  onClearHistory: () => void;
}

export const SanctuarySheet: React.FC<SanctuarySheetProps> = ({
  isOpen,
  onClose,
  soundEnvironment,
  audioEnabled,
  volume,
  onToggleAudio,
  onSelectEnvironment,
  onChangeVolume,
  surface,
  onSelectSurface,
  roomMood,
  onSelectRoomMood,
  breathPacer,
  onToggleBreathPacer,
  chimeIntervalMinutes,
  onSelectChimeInterval,
  showTimer,
  onToggleShowTimer,
  showScripture,
  onToggleScripture,
  scriptureTheme,
  onSelectScriptureTheme,
  onNextScripture,
  bibleTranslation,
  onSelectTranslation,
  scripturePace,
  onSelectScripturePace,
  customVerses,
  onAddCustomVerse,
  onRemoveCustomVerse,
  activeScriptureText,
  activeScriptureRef,
  meditationSecondsLeft,
  onStartMeditation,
  keepAwake,
  wakeLockSupported,
  onToggleKeepAwake,
  dedication,
  onChangeDedication,
  history,
  onClearHistory,
}) => {
  const [refDraft, setRefDraft] = useState('');
  const [refError, setRefError] = useState('');

  if (!isOpen) return null;

  const handleAddReference = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = refDraft.trim();
    if (!trimmed) return;
    const parsed = parseScriptureReference(trimmed);
    if (!parsed) {
      setRefError('Try a reference like Psalm 23:1-3 or Romans 8:28.');
      return;
    }
    setRefError('');
    setRefDraft('');
    onAddCustomVerse(parsed.normalizedRef);
  };

  return (
    <div
      className="sheet-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sanctuary-sheet-title"
      onClick={onClose}
    >
      <aside className="sheet-panel" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-header">
          <h2 id="sanctuary-sheet-title" className="sheet-title">
            Sanctuary Settings
          </h2>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close sanctuary settings"
          >
            <X size={18} />
          </button>
        </div>

        <div className="sheet-body">
          {/* Ambient Audio */}
          <section className="sheet-section">
            <div className="section-row">
              <span className="section-label">Ambient Audio</span>
              <button
                type="button"
                className={`pill-toggle ${audioEnabled ? 'is-on' : ''}`}
                aria-pressed={audioEnabled}
                onClick={onToggleAudio}
              >
                {audioEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
                <span>{audioEnabled ? 'On' : 'Off'}</span>
              </button>
            </div>

            <div className="env-grid">
              {SOUND_ENVIRONMENTS.map((env) => (
                <button
                  key={env.id}
                  type="button"
                  className={`env-btn ${soundEnvironment === env.id ? 'is-selected' : ''}`}
                  aria-pressed={soundEnvironment === env.id}
                  onClick={() => onSelectEnvironment(env.id)}
                >
                  {env.label}
                </button>
              ))}
            </div>

            <div className="volume-row">
              <label htmlFor="audio-volume" className="muted-label">
                Volume
              </label>
              <input
                id="audio-volume"
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={volume}
                onChange={(e) => onChangeVolume(Number(e.target.value))}
                className="volume-slider"
              />
            </div>
          </section>

          {/* Optional Private Dedication */}
          <section className="sheet-section">
            <label htmlFor="dedication-input" className="section-label">
              <Heart size={14} /> Private Dedication (Optional)
            </label>
            <input
              id="dedication-input"
              type="text"
              maxLength={80}
              placeholder="A name, memory, or quiet intention..."
              value={dedication}
              onChange={(e) => onChangeDedication(e.target.value)}
              className="dedication-input"
            />
          </section>

          {/* Optional Scripture Passages */}
          <section className="sheet-section">
            <div className="section-row">
              <span className="section-label">
                <BookOpen size={14} /> Scripture Passage
              </span>
              <button
                type="button"
                className={`pill-toggle ${showScripture ? 'is-on' : ''}`}
                aria-pressed={showScripture}
                onClick={onToggleScripture}
              >
                {showScripture ? 'Visible' : 'Hidden'}
              </button>
            </div>
            {showScripture && (
              <>
                <div className="chip-row">
                  {SCRIPTURE_THEMES.filter(
                    (t) => t.id !== 'custom' || customVerses.length > 0,
                  ).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      className={`mini-chip ${scriptureTheme === t.id ? 'is-selected' : ''}`}
                      aria-pressed={scriptureTheme === t.id}
                      onClick={() => onSelectScriptureTheme(t.id)}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                <span className="muted-label" style={{ marginTop: '0.35rem' }}>
                  Translation
                </span>
                <div className="chip-row">
                  {BIBLE_TRANSLATIONS.map((tr) => (
                    <button
                      key={tr.code}
                      type="button"
                      className={`mini-chip ${bibleTranslation === tr.code ? 'is-selected' : ''}`}
                      aria-pressed={bibleTranslation === tr.code}
                      onClick={() => onSelectTranslation(tr.code)}
                    >
                      {tr.label}
                    </button>
                  ))}
                </div>

                <span className="muted-label" style={{ marginTop: '0.35rem' }}>
                  Meditative Auto-Advance
                </span>
                <div className="chip-row">
                  {([0, 2, 5, 10] as ScripturePaceMinutes[]).map((pace) => (
                    <button
                      key={pace}
                      type="button"
                      className={`mini-chip ${scripturePace === pace ? 'is-selected' : ''}`}
                      aria-pressed={scripturePace === pace}
                      onClick={() => onSelectScripturePace(pace)}
                    >
                      {pace === 0 ? 'Manual' : `Every ${pace}m`}
                    </button>
                  ))}
                </div>

                <form className="scripture-pin-form" onSubmit={handleAddReference}>
                  <input
                    type="text"
                    value={refDraft}
                    onChange={(e) => {
                      setRefDraft(e.target.value);
                      if (refError) setRefError('');
                    }}
                    placeholder="Add verse or range (e.g. Psalm 23:1-3)"
                    className="dedication-input"
                    aria-label="Add custom scripture verse or range"
                  />
                  <button type="submit" className="mini-chip is-selected">
                    Add
                  </button>
                </form>
                {refError && <p className="field-error">{refError}</p>}

                {customVerses.length > 0 && (
                  <div className="chip-row">
                    {customVerses.map((ref) => (
                      <button
                        key={ref}
                        type="button"
                        className="mini-chip is-selected"
                        onClick={() => onRemoveCustomVerse(ref)}
                        aria-label={`Remove ${ref}`}
                        title="Click to remove"
                      >
                        {ref} ×
                      </button>
                    ))}
                  </div>
                )}

                <div className="scripture-preview">
                  <p className="scripture-text">“{activeScriptureText}”</p>
                  <div className="scripture-foot">
                    <span>
                      {activeScriptureRef} · {bibleTranslation}
                    </span>
                    <button
                      type="button"
                      className="text-action"
                      onClick={onNextScripture}
                    >
                      Next verse
                    </button>
                  </div>
                </div>
              </>
            )}
          </section>

          {/* Prayer & Meditation Timer + Interval Chimes */}
          <section className="sheet-section">
            <div className="section-row">
              <span className="section-label">
                <Timer size={14} /> Prayer & Meditation Timer
              </span>
              {meditationSecondsLeft !== null && (
                <button
                  type="button"
                  className="text-action"
                  onClick={() => onStartMeditation(null)}
                >
                  Clear
                </button>
              )}
            </div>
            <div className="chip-row">
              {[5, 10, 15, 20].map((m) => (
                <button
                  key={m}
                  type="button"
                  className="mini-chip"
                  onClick={() => onStartMeditation(m)}
                >
                  {m} min
                </button>
              ))}
            </div>

            <span className="muted-label" style={{ marginTop: '0.4rem' }}>
              Interval Sanctuary Chime
            </span>
            <div className="chip-row">
              {([0, 5, 10, 15] as ChimeIntervalMinutes[]).map((interval) => (
                <button
                  key={interval}
                  type="button"
                  className={`mini-chip ${chimeIntervalMinutes === interval ? 'is-selected' : ''}`}
                  aria-pressed={chimeIntervalMinutes === interval}
                  onClick={() => onSelectChimeInterval(interval)}
                >
                  {interval === 0 ? 'Off' : `Every ${interval}m`}
                </button>
              ))}
            </div>
          </section>

          {/* Environment, Room Mood, Breath Pacer & Display */}
          <section className="sheet-section">
            <span className="section-label">Room Mood & Surface</span>
            <div className="chip-row">
              {(
                [
                  { id: 'midnight', label: 'Midnight' },
                  { id: 'hearth', label: 'Warm Hearth' },
                  { id: 'dawn', label: 'Early Dawn' },
                ] as { id: RoomMood; label: string }[]
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className={`mini-chip ${roomMood === m.id ? 'is-selected' : ''}`}
                  aria-pressed={roomMood === m.id}
                  onClick={() => onSelectRoomMood(m.id)}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="chip-row" style={{ marginTop: '0.25rem' }}>
              <button
                type="button"
                className={`mini-chip ${surface === 'stone' ? 'is-selected' : ''}`}
                aria-pressed={surface === 'stone'}
                onClick={() => onSelectSurface('stone')}
              >
                Dark Stone
              </button>
              <button
                type="button"
                className={`mini-chip ${surface === 'wood' ? 'is-selected' : ''}`}
                aria-pressed={surface === 'wood'}
                onClick={() => onSelectSurface('wood')}
              >
                Aged Wood
              </button>
            </div>

            <div className="section-row" style={{ marginTop: '0.6rem' }}>
              <span className="muted-label">
                <Wind size={13} /> Quiet Breath Pacer
              </span>
              <button
                type="button"
                className={`pill-toggle ${breathPacer ? 'is-on' : ''}`}
                aria-pressed={breathPacer}
                onClick={onToggleBreathPacer}
              >
                {breathPacer ? 'On' : 'Off'}
              </button>
            </div>

            <div className="section-row">
              <span className="muted-label">
                <Eye size={13} /> Candle Remaining Time
              </span>
              <button
                type="button"
                className={`pill-toggle ${showTimer ? 'is-on' : ''}`}
                aria-pressed={showTimer}
                onClick={onToggleShowTimer}
              >
                {showTimer ? 'Shown' : 'Hidden'}
              </button>
            </div>

            <div className="section-row">
              <span className="muted-label">
                <Sun size={13} /> Keep Screen Awake
              </span>
              {wakeLockSupported ? (
                <button
                  type="button"
                  className={`pill-toggle ${keepAwake ? 'is-on' : ''}`}
                  aria-pressed={keepAwake}
                  onClick={onToggleKeepAwake}
                >
                  {keepAwake ? 'On' : 'Off'}
                </button>
              ) : (
                <span className="muted-label">Browser managed</span>
              )}
            </div>
          </section>

          {/* Local Vigil History */}
          <section className="sheet-section" style={{ borderBottom: 'none' }}>
            <div className="section-row">
              <span className="section-label">
                <History size={14} /> Past Vigils (Local)
              </span>
              {history.length > 0 && (
                <button
                  type="button"
                  className="text-action"
                  onClick={onClearHistory}
                >
                  Clear
                </button>
              )}
            </div>
            {history.length === 0 ? (
              <p className="muted-label">
                Completed candle sessions will appear quietly here.
              </p>
            ) : (
              <div className="history-list">
                {history.slice(0, 8).map((item) => {
                  const candleName =
                    CANDLE_VARIATIONS.find((c) => c.id === item.color)?.name ?? 'Candle';
                  const dateLabel = new Date(item.completedAt).toLocaleDateString(
                    undefined,
                    { month: 'short', day: 'numeric' },
                  );
                  return (
                    <div key={item.id} className="history-item">
                      <div className="history-meta">
                        <span>
                          {candleName} · {item.durationMinutes}m
                        </span>
                        <span>{dateLabel}</span>
                      </div>
                      {item.dedication && (
                        <p className="history-dedication">“{item.dedication}”</p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </aside>
    </div>
  );
};
