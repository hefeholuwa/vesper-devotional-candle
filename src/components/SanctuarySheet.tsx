import React from 'react';
import { X, Volume2, VolumeX, BookOpen, Timer, Eye, Sun, Heart } from 'lucide-react';
import { PlatformSurface, ScriptureTheme, SoundEnvironment } from '../types/devotional';
import { SCRIPTURE_PASSAGES, SCRIPTURE_THEMES, SOUND_ENVIRONMENTS } from '../data/candles';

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
  showTimer: boolean;
  onToggleShowTimer: () => void;
  showScripture: boolean;
  onToggleScripture: () => void;
  scriptureTheme: ScriptureTheme;
  onSelectScriptureTheme: (theme: ScriptureTheme) => void;
  scriptureIndex: number;
  onNextScripture: () => void;
  meditationSecondsLeft: number | null;
  onStartMeditation: (minutes: number | null) => void;
  keepAwake: boolean;
  wakeLockSupported: boolean;
  onToggleKeepAwake: () => void;
  dedication: string;
  onChangeDedication: (value: string) => void;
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
  showTimer,
  onToggleShowTimer,
  showScripture,
  onToggleScripture,
  scriptureTheme,
  onSelectScriptureTheme,
  scriptureIndex,
  onNextScripture,
  meditationSecondsLeft,
  onStartMeditation,
  keepAwake,
  wakeLockSupported,
  onToggleKeepAwake,
  dedication,
  onChangeDedication,
}) => {
  if (!isOpen) return null;

  const themedPassages = SCRIPTURE_PASSAGES.filter((p) => p.theme === scriptureTheme);
  const currentScripture =
    themedPassages[scriptureIndex % themedPassages.length] || SCRIPTURE_PASSAGES[0];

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
                onClick={onToggleScripture}
              >
                {showScripture ? 'Visible' : 'Hidden'}
              </button>
            </div>
            {showScripture && (
              <>
                <div className="chip-row">
                  {SCRIPTURE_THEMES.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      className={`mini-chip ${scriptureTheme === t.id ? 'is-selected' : ''}`}
                      onClick={() => onSelectScriptureTheme(t.id)}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
                <div className="scripture-preview">
                  <p className="scripture-text">“{currentScripture.text}”</p>
                  <div className="scripture-foot">
                    <span>{currentScripture.reference}</span>
                    <button
                      type="button"
                      className="text-action"
                      onClick={onNextScripture}
                    >
                      Next passage
                    </button>
                  </div>
                </div>
              </>
            )}
          </section>

          {/* Prayer & Meditation Timer */}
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
          </section>

          {/* Environment & Display */}
          <section className="sheet-section">
            <span className="section-label">Sanctuary Surface</span>
            <div className="chip-row">
              <button
                type="button"
                className={`mini-chip ${surface === 'stone' ? 'is-selected' : ''}`}
                onClick={() => onSelectSurface('stone')}
              >
                Dark Stone
              </button>
              <button
                type="button"
                className={`mini-chip ${surface === 'wood' ? 'is-selected' : ''}`}
                onClick={() => onSelectSurface('wood')}
              >
                Aged Wood
              </button>
            </div>

            <div className="section-row" style={{ marginTop: '0.65rem' }}>
              <span className="muted-label">
                <Eye size={13} /> Candle Remaining Time
              </span>
              <button
                type="button"
                className={`pill-toggle ${showTimer ? 'is-on' : ''}`}
                onClick={onToggleShowTimer}
              >
                {showTimer ? 'Shown' : 'Hidden'}
              </button>
            </div>

            <div className="section-row" style={{ marginTop: '0.35rem' }}>
              <span className="muted-label">
                <Sun size={13} /> Keep Screen Awake
              </span>
              {wakeLockSupported ? (
                <button
                  type="button"
                  className={`pill-toggle ${keepAwake ? 'is-on' : ''}`}
                  onClick={onToggleKeepAwake}
                >
                  {keepAwake ? 'On' : 'Off'}
                </button>
              ) : (
                <span className="muted-label">Browser managed</span>
              )}
            </div>
          </section>
        </div>
      </aside>
    </div>
  );
};
