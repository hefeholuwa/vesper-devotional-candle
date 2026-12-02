import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Flame,
  Volume2,
  VolumeX,
  SlidersHorizontal,
  EyeOff,
  Eye,
  Clock,
  Maximize2,
  Minimize2,
  BookOpen,
} from 'lucide-react';
import { CandleCanvas } from './components/CandleCanvas';
import { SanctuarySheet } from './components/SanctuarySheet';
import { WelcomeOverlay } from './components/WelcomeOverlay';
import { sanctuaryAudio } from './audio/sanctuaryAudio';
import { useWakeLock } from './hooks/useWakeLock';
import {
  VerseStep,
  expandReferenceToVerseSteps,
  fetchScripturePassage,
} from './services/bibleApi';
import {
  BURN_DURATIONS,
  CANDLE_VARIATIONS,
  SCRIPTURE_PASSAGES,
  formatDurationLabel,
} from './data/candles';
import {
  BibleTranslation,
  BurnDurationMinutes,
  CandleColorId,
  ScripturePaceMinutes,
  ScriptureTheme,
  SoundEnvironment,
  VigilHistoryItem,
  VigilState,
} from './types/devotional';
import {
  computeBurnProgress,
  formatRemainingTime,
  getRemainingSeconds,
  loadVigilHistory,
  loadVigilState,
  saveVigilHistory,
  saveVigilState,
} from './utils/storage';

const WELCOMED_KEY = 'vesper_welcomed_v1';

export function App() {
  const [vigil, setVigil] = useState<VigilState>(() => loadVigilState());
  const [history, setHistory] = useState<VigilHistoryItem[]>(() => loadVigilHistory());
  const [showWelcome, setShowWelcome] = useState<boolean>(() => {
    try {
      return localStorage.getItem(WELCOMED_KEY) !== '1';
    } catch {
      return false;
    }
  });
  const [now, setNow] = useState<number>(() => Date.now());
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [isQuietMode, setIsQuietMode] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isEditingCustomDuration, setIsEditingCustomDuration] = useState(false);
  const [customDurationInput, setCustomDurationInput] = useState(() =>
    String(vigil.durationMinutes),
  );
  const [keepAwake, setKeepAwake] = useState(true);

  // Secondary optional meditation & scripture state
  const [showScripture, setShowScripture] = useState(false);
  const [scriptureIndex, setScriptureIndex] = useState(0);
  const [meditationEndAt, setMeditationEndAt] = useState<number | null>(null);
  const [meditationDone, setMeditationDone] = useState(false);
  const lastChimeStepRef = useRef<number>(0);

  const { supported: wakeLockSupported } = useWakeLock(keepAwake, vigil.isLit);

  // Persist vigil state & history across refreshes
  useEffect(() => {
    saveVigilState(vigil);
  }, [vigil]);

  useEffect(() => {
    saveVigilHistory(history);
  }, [history]);

  // Sync Web Audio engine (never auto-plays without user interaction)
  useEffect(() => {
    sanctuaryAudio.update(vigil.soundEnvironment, vigil.audioEnabled, vigil.volume);
  }, [vigil.soundEnvironment, vigil.audioEnabled, vigil.volume]);

  // Track Fullscreen API state
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // 1-second tick for accurate timestamp-based burn, interval chimes, & meditation timer
  useEffect(() => {
    if (!vigil.isLit && meditationEndAt === null) return;

    const timer = window.setInterval(() => {
      const current = Date.now();
      setNow(current);

      if (vigil.isLit && vigil.litAt) {
        const remaining = getRemainingSeconds(
          vigil.litAt,
          vigil.durationMinutes,
          current,
        );

        // Optional interval sanctuary chime
        if (vigil.chimeIntervalMinutes > 0 && remaining > 0) {
          const elapsedMinutes = Math.floor((current - vigil.litAt) / 60000);
          const step = Math.floor(elapsedMinutes / vigil.chimeIntervalMinutes);
          if (step > lastChimeStepRef.current) {
            lastChimeStepRef.current = step;
            sanctuaryAudio.playBellChime();
          }
        }

        if (remaining <= 0) {
          const completedItem: VigilHistoryItem = {
            id: `vigil-${current}`,
            color: vigil.color,
            durationMinutes: vigil.durationMinutes,
            dedication: vigil.dedication.trim(),
            completedAt: current,
          };
          setHistory((prev) => [completedItem, ...prev]);
          setVigil((prev) => ({
            ...prev,
            isLit: false,
            litAt: null,
            completedAt: current,
          }));
        }
      }

      if (meditationEndAt !== null && current >= meditationEndAt) {
        setMeditationEndAt(null);
        setMeditationDone(true);
        if (vigil.audioEnabled) {
          sanctuaryAudio.playBellChime();
        }
      }
    }, 1000);

    return () => window.clearInterval(timer);
  }, [
    vigil.isLit,
    vigil.litAt,
    vigil.durationMinutes,
    vigil.color,
    vigil.dedication,
    vigil.chimeIntervalMinutes,
    vigil.audioEnabled,
    meditationEndAt,
  ]);

  const handleDismissWelcome = () => {
    try {
      localStorage.setItem(WELCOMED_KEY, '1');
    } catch {
      // Ignore storage errors
    }
    setShowWelcome(false);
  };

  const handleToggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
        setIsQuietMode(true);
      } else if (document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen();
        setIsQuietMode(false);
      } else {
        setIsQuietMode((q) => !q);
      }
    } catch {
      setIsQuietMode((q) => !q);
    }
  };

  const handleLightCandle = useCallback(() => {
    const ts = Date.now();
    lastChimeStepRef.current = 0;
    setNow(ts);
    setVigil((prev) => ({
      ...prev,
      isLit: true,
      litAt: ts,
      completedAt: null,
    }));
  }, []);

  const handleExtinguish = useCallback(() => {
    setVigil((prev) => ({
      ...prev,
      isLit: false,
      litAt: null,
    }));
  }, []);

  const handleToggleCandle = useCallback(() => {
    if (vigil.isLit) {
      handleExtinguish();
    } else {
      handleLightCandle();
    }
  }, [vigil.isLit, handleExtinguish, handleLightCandle]);

  const handleSelectColor = (color: CandleColorId) => {
    setVigil((prev) => ({
      ...prev,
      color,
      isLit: false,
      litAt: null,
      completedAt: null,
    }));
  };

  const handleSelectDuration = (durationMinutes: BurnDurationMinutes) => {
    setIsEditingCustomDuration(false);
    setVigil((prev) => ({
      ...prev,
      durationMinutes,
      completedAt: null,
    }));
  };

  const handleApplyCustomDuration = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number.parseInt(customDurationInput, 10);
    if (!Number.isFinite(parsed)) return;
    const clamped = Math.max(1, Math.min(1440, parsed));
    handleSelectDuration(clamped);
    setCustomDurationInput(String(clamped));
  };

  const handleToggleAudio = () => {
    setVigil((prev) => {
      const nextEnabled = !prev.audioEnabled;
      const nextEnv =
        nextEnabled && prev.soundEnvironment === 'silence'
          ? 'crackle'
          : prev.soundEnvironment;
      return { ...prev, audioEnabled: nextEnabled, soundEnvironment: nextEnv };
    });
  };

  const handleSelectEnvironment = (env: SoundEnvironment) => {
    setVigil((prev) => ({
      ...prev,
      soundEnvironment: env,
      audioEnabled: env !== 'silence',
    }));
  };

  const handleStartMeditation = (minutes: number | null) => {
    setMeditationDone(false);
    if (minutes === null) {
      setMeditationEndAt(null);
    } else {
      const ts = Date.now();
      setNow(ts);
      setMeditationEndAt(ts + minutes * 60 * 1000);
    }
  };

  const burnProgress = vigil.isLit
    ? computeBurnProgress(vigil.litAt, vigil.durationMinutes, now)
    : vigil.completedAt
      ? 1
      : 0;

  const remainingSeconds = vigil.isLit
    ? getRemainingSeconds(vigil.litAt, vigil.durationMinutes, now)
    : vigil.durationMinutes * 60;

  const meditationSecondsLeft =
    meditationEndAt !== null ? Math.max(0, Math.ceil((meditationEndAt - now) / 1000)) : null;

  const customSteps: VerseStep[] = vigil.customVerses.flatMap((ref) =>
    expandReferenceToVerseSteps(ref),
  );

  const curatedSteps: VerseStep[] = SCRIPTURE_PASSAGES.filter(
    (p) => p.theme === (vigil.scriptureTheme === 'custom' ? 'peace' : vigil.scriptureTheme),
  ).flatMap((p) => {
    const end = p.verseEnd ?? p.verseStart;
    const steps: VerseStep[] = [];
    for (let v = p.verseStart; v <= end; v++) {
      const bookName = p.reference.replace(/\s+\d+:.*$/, '');
      steps.push({
        bookId: p.bookId,
        chapter: p.chapter,
        verse: v,
        reference: `${bookName} ${p.chapter}:${v}`,
        fallbackText: v === p.verseStart ? p.text : undefined,
        reflection: p.reflection,
      });
    }
    return steps;
  });

  const activeSteps =
    vigil.scriptureTheme === 'custom' && customSteps.length > 0 ? customSteps : curatedSteps;
  const currentStep = activeSteps[scriptureIndex % activeSteps.length];

  const [liveVerseText, setLiveVerseText] = useState<string | null>(null);

  useEffect(() => {
    if (!showScripture && !isSheetOpen) return;
    let cancelled = false;
    setLiveVerseText(null);
    void fetchScripturePassage(
      vigil.bibleTranslation,
      currentStep.bookId,
      currentStep.chapter,
      currentStep.verse,
      currentStep.verse,
    ).then((fetched) => {
      if (!cancelled && fetched) {
        setLiveVerseText(fetched);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [
    showScripture,
    isSheetOpen,
    vigil.bibleTranslation,
    currentStep.bookId,
    currentStep.chapter,
    currentStep.verse,
  ]);

  useEffect(() => {
    if (!showScripture || vigil.scripturePace <= 0) return;
    const id = window.setInterval(
      () => setScriptureIndex((i) => i + 1),
      vigil.scripturePace * 60 * 1000,
    );
    return () => window.clearInterval(id);
  }, [showScripture, vigil.scripturePace]);

  const activeReference = currentStep.reference;
  const activeReflection = currentStep.reflection;
  const activeScriptureText =
    liveVerseText ||
    currentStep.fallbackText ||
    'Rest in quiet contemplation of this verse.';

  const selectedCandle =
    CANDLE_VARIATIONS.find((c) => c.id === vigil.color) || CANDLE_VARIATIONS[0];
  const isCustomDuration = !BURN_DURATIONS.some((d) => d.value === vigil.durationMinutes);
  const selectedDurationLabel = formatDurationLabel(vigil.durationMinutes);

  return (
    <main
      className={`sanctuary-shell mood-${vigil.roomMood} ${vigil.isLit ? 'is-lit' : ''} ${
        isQuietMode ? 'is-quiet' : ''
      }`}
    >
      <div className="sanctuary-grain" aria-hidden="true" />
      {showWelcome && <WelcomeOverlay onEnter={handleDismissWelcome} />}

      {/* Full-viewport 3D Candle Stage */}
      <div className="candle-stage">
        <CandleCanvas
          color={vigil.color}
          surface={vigil.surface}
          isLit={vigil.isLit}
          breathPacer={vigil.breathPacer}
          burnProgress={burnProgress}
          remainingSeconds={remainingSeconds}
          onIgniteOrExtinguish={handleToggleCandle}
        />
      </div>

      {/* Minimal Top Bar */}
      <header className="sanctuary-header">
        <div className="status-group">
          {!vigil.isLit && meditationSecondsLeft === null && (
            <span className="brand-whisper">Vesper</span>
          )}
          {vigil.isLit && vigil.showTimer && (
            <button
              type="button"
              className="timer-pill"
              onClick={() => setVigil((p) => ({ ...p, showTimer: false }))}
              title="Click to hide remaining time"
              aria-label="Remaining burn time, click to hide"
            >
              <Clock size={13} />
              <span>{formatRemainingTime(remainingSeconds)}</span>
            </button>
          )}
          {vigil.isLit && !vigil.showTimer && (
            <button
              type="button"
              className="timer-pill is-hidden-toggle"
              onClick={() => setVigil((p) => ({ ...p, showTimer: true }))}
              title="Show remaining time"
              aria-label="Show remaining burn time"
            >
              <Clock size={13} />
            </button>
          )}
          {meditationSecondsLeft !== null && (
            <div className="timer-pill is-meditation">
              <span>Prayer · {formatRemainingTime(meditationSecondsLeft)}</span>
            </div>
          )}
        </div>

        <div className="header-actions">
          <button
            type="button"
            className={`icon-btn ${showScripture ? 'is-active' : ''}`}
            onClick={() => setShowScripture((s) => !s)}
            aria-label={showScripture ? 'Hide meditative scripture' : 'Show meditative scripture'}
            aria-pressed={showScripture}
            title="Meditative scripture"
          >
            <BookOpen size={17} />
          </button>

          <button
            type="button"
            className={`icon-btn ${vigil.audioEnabled && vigil.soundEnvironment !== 'silence' ? 'is-active' : ''}`}
            onClick={handleToggleAudio}
            aria-label={vigil.audioEnabled ? 'Mute ambient audio' : 'Enable ambient audio'}
            title="Toggle ambient audio"
          >
            {vigil.audioEnabled && vigil.soundEnvironment !== 'silence' ? (
              <Volume2 size={17} />
            ) : (
              <VolumeX size={17} />
            )}
          </button>

          <button
            type="button"
            className="icon-btn"
            onClick={() => setIsQuietMode(true)}
            aria-label="Enter quiet reflection mode"
            title="Quiet reflection mode"
          >
            <EyeOff size={17} />
          </button>

          <button
            type="button"
            className="icon-btn"
            onClick={() => void handleToggleFullscreen()}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            title="Fullscreen"
          >
            {isFullscreen ? <Minimize2 size={17} /> : <Maximize2 size={17} />}
          </button>

          <button
            type="button"
            className="icon-btn"
            onClick={() => setIsSheetOpen(true)}
            aria-label="Open sanctuary settings"
            title="Sanctuary settings"
          >
            <SlidersHorizontal size={17} />
          </button>
        </div>
      </header>

      {/* Restore UI button in Quiet Reflection / Fullscreen Mode */}
      {isQuietMode && (
        <button
          type="button"
          className="icon-btn restore-btn"
          onClick={() => {
            setIsQuietMode(false);
            if (document.fullscreenElement && document.exitFullscreen) {
              void document.exitFullscreen().catch(() => {});
            }
          }}
          aria-label="Exit quiet reflection mode"
        >
          <Eye size={17} />
        </button>
      )}

      {/* Bottom Sanctuary Controls */}
      <footer className="sanctuary-footer">
        {vigil.dedication.trim() && (
          <p className="dedication-etch">“{vigil.dedication.trim()}”</p>
        )}

        {showScripture && (
          <button
            key={`${activeReference}-${vigil.bibleTranslation}`}
            type="button"
            className="scripture-banner"
            onClick={() => setScriptureIndex((i) => i + 1)}
            title="Click for next meditative verse"
            aria-label={`Scripture ${activeReference}, click for next verse`}
          >
            <p className="scripture-banner-text">“{activeScriptureText}”</p>
            <span className="scripture-banner-ref">
              {activeReference} · {vigil.bibleTranslation}
            </span>
            {activeReflection && <span className="scripture-reflection">{activeReflection}</span>}
          </button>
        )}

        {meditationDone && (
          <p className="quiet-notice">Your prayer timer has concluded in peace.</p>
        )}

        {!vigil.isLit && vigil.completedAt && (
          <div className="completion-message" role="status">
            <p className="completion-title">Your vigil is complete.</p>
            <p className="completion-sub">May quietness and peace remain with you.</p>
          </div>
        )}

        {!vigil.isLit ? (
          <div className="setup-dock">
            <p className="setup-caption">
              {selectedCandle.name} <span aria-hidden="true">·</span> {selectedDurationLabel}
            </p>
            <div className="swatch-row" role="radiogroup" aria-label="Select candle color">
              {CANDLE_VARIATIONS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  role="radio"
                  aria-checked={vigil.color === c.id}
                  aria-label={`${c.name} candle`}
                  title={c.name}
                  className={`wax-swatch ${vigil.color === c.id ? 'is-selected' : ''}`}
                  style={{ backgroundColor: c.waxHighlight }}
                  onClick={() => handleSelectColor(c.id)}
                />
              ))}
            </div>

            <div className="duration-row" role="radiogroup" aria-label="Select burn duration">
              {BURN_DURATIONS.map((d) => (
                <button
                  key={d.value}
                  type="button"
                  role="radio"
                  aria-checked={vigil.durationMinutes === d.value}
                  className={`duration-chip ${
                    vigil.durationMinutes === d.value ? 'is-selected' : ''
                  }`}
                  onClick={() => handleSelectDuration(d.value)}
                >
                  {d.label}
                </button>
              ))}
              <button
                type="button"
                role="radio"
                aria-checked={isCustomDuration}
                aria-label="Custom burn duration"
                className={`duration-chip ${
                  isCustomDuration || isEditingCustomDuration ? 'is-selected' : ''
                }`}
                onClick={() => {
                  setCustomDurationInput(String(vigil.durationMinutes));
                  setIsEditingCustomDuration((v) => !v);
                }}
              >
                {isCustomDuration ? selectedDurationLabel : 'Custom'}
              </button>
            </div>

            {isEditingCustomDuration && (
              <form className="custom-duration-form" onSubmit={handleApplyCustomDuration}>
                <label htmlFor="custom-duration-minutes" className="sr-only">
                  Custom burn duration in minutes
                </label>
                <input
                  id="custom-duration-minutes"
                  type="number"
                  min={1}
                  max={1440}
                  step={1}
                  value={customDurationInput}
                  onChange={(e) => setCustomDurationInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      setIsEditingCustomDuration(false);
                    }
                  }}
                  className="custom-duration-input"
                  placeholder="Minutes (1-1440)"
                  autoFocus
                />
                <span className="custom-duration-unit">min</span>
                <button type="submit" className="custom-duration-apply">
                  Set
                </button>
              </form>
            )}

            <button
              type="button"
              className="light-btn"
              onClick={handleLightCandle}
            >
              <Flame size={17} />
              <span>{vigil.completedAt ? 'Light New Candle' : 'Light Candle'}</span>
            </button>
          </div>
        ) : (
          <div className="burning-dock">
            <button
              type="button"
              className="extinguish-btn"
              onClick={handleExtinguish}
            >
              Extinguish Candle
            </button>
          </div>
        )}
      </footer>

      <SanctuarySheet
        isOpen={isSheetOpen}
        onClose={() => setIsSheetOpen(false)}
        soundEnvironment={vigil.soundEnvironment}
        audioEnabled={vigil.audioEnabled}
        volume={vigil.volume}
        onToggleAudio={handleToggleAudio}
        onSelectEnvironment={handleSelectEnvironment}
        onChangeVolume={(volume) => setVigil((prev) => ({ ...prev, volume }))}
        surface={vigil.surface}
        onSelectSurface={(surface) => setVigil((prev) => ({ ...prev, surface }))}
        roomMood={vigil.roomMood}
        onSelectRoomMood={(roomMood) => setVigil((prev) => ({ ...prev, roomMood }))}
        breathPacer={vigil.breathPacer}
        onToggleBreathPacer={() =>
          setVigil((prev) => ({ ...prev, breathPacer: !prev.breathPacer }))
        }
        chimeIntervalMinutes={vigil.chimeIntervalMinutes}
        onSelectChimeInterval={(chimeIntervalMinutes) =>
          setVigil((prev) => ({ ...prev, chimeIntervalMinutes }))
        }
        showTimer={vigil.showTimer}
        onToggleShowTimer={() =>
          setVigil((prev) => ({ ...prev, showTimer: !prev.showTimer }))
        }
        showScripture={showScripture}
        onToggleScripture={() => setShowScripture((s) => !s)}
        scriptureTheme={vigil.scriptureTheme}
        onSelectScriptureTheme={(scriptureTheme: ScriptureTheme) => {
          setScriptureIndex(0);
          setVigil((prev) => ({ ...prev, scriptureTheme }));
        }}
        onNextScripture={() => setScriptureIndex((i) => i + 1)}
        bibleTranslation={vigil.bibleTranslation}
        onSelectTranslation={(bibleTranslation: BibleTranslation) =>
          setVigil((prev) => ({ ...prev, bibleTranslation }))
        }
        scripturePace={vigil.scripturePace}
        onSelectScripturePace={(scripturePace: ScripturePaceMinutes) =>
          setVigil((prev) => ({ ...prev, scripturePace }))
        }
        customVerses={vigil.customVerses}
        onAddCustomVerse={(ref: string) => {
          setScriptureIndex(0);
          setVigil((prev) => ({
            ...prev,
            scriptureTheme: 'custom',
            customVerses: prev.customVerses.includes(ref)
              ? prev.customVerses
              : [...prev.customVerses, ref],
          }));
        }}
        onRemoveCustomVerse={(ref: string) =>
          setVigil((prev) => {
            const next = prev.customVerses.filter((v) => v !== ref);
            return {
              ...prev,
              customVerses: next,
              scriptureTheme:
                next.length === 0 && prev.scriptureTheme === 'custom'
                  ? 'peace'
                  : prev.scriptureTheme,
            };
          })
        }
        activeScriptureText={activeScriptureText}
        activeScriptureRef={activeReference}
        meditationSecondsLeft={meditationSecondsLeft}
        onStartMeditation={handleStartMeditation}
        keepAwake={keepAwake}
        wakeLockSupported={wakeLockSupported}
        onToggleKeepAwake={() => setKeepAwake((k) => !k)}
        dedication={vigil.dedication}
        onChangeDedication={(dedication) =>
          setVigil((prev) => ({ ...prev, dedication }))
        }
        history={history}
        onClearHistory={() => setHistory([])}
      />
    </main>
  );
}

export default App;
