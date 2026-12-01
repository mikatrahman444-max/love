import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Globe,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { CountryAtlasDrawer } from './components/CountryAtlasDrawer';
import { LoveSphereCanvas } from './components/LoveSphereCanvas';
import { LOVE_PHRASES_120, type LovePhrase } from './data/loveLanguages';

export default function App() {
  const prefersReducedMotion = useMemo(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
    [],
  );

  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isAutoCycling, setIsAutoCycling] = useState(!prefersReducedMotion);
  const [rotationSpeed, setRotationSpeed] = useState(prefersReducedMotion ? 0.35 : 1);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [atlasOpen, setAtlasOpen] = useState(false);
  const [cameraResetTick, setCameraResetTick] = useState(0);

  const activePhrase = LOVE_PHRASES_120[activeIndex] ?? LOVE_PHRASES_120[0];
  const displayPhrase = activePhrase;

  const stepCountry = useCallback((delta: number) => {
    setActiveIndex((prev) => (prev + delta + LOVE_PHRASES_120.length) % LOVE_PHRASES_120.length);
  }, []);

  const handleSelectCountry = useCallback((phrase: LovePhrase) => {
    const idx = LOVE_PHRASES_120.findIndex((p) => p.id === phrase.id);
    if (idx >= 0) {
      setActiveIndex(idx);
    }
  }, []);

  // Smooth auto-cycle transition across all 120 countries
  useEffect(() => {
    if (!isAutoCycling || isPaused) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % LOVE_PHRASES_120.length);
    }, 3200);
    return () => window.clearInterval(timer);
  }, [isAutoCycling, isPaused]);

  // Keyboard shortcuts: Left/Right step countries, H toggles HUD, Space pauses
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.key === 'ArrowRight') {
        stepCountry(1);
      } else if (e.key === 'ArrowLeft') {
        stepCountry(-1);
      } else if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((prev) => !prev);
      } else if (e.code === 'Space') {
        e.preventDefault();
        setIsPaused((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [stepCountry]);

  const speedOptions = [
    { label: 'Slow', short: '0.5×', value: 0.45 },
    { label: 'Normal', short: '1×', value: 1 },
    { label: 'Fast', short: '1.8×', value: 1.85 },
  ];

  const cycleSpeed = useCallback(() => {
    setRotationSpeed((curr) => {
      if (curr < 0.7) return 1;
      if (curr < 1.4) return 1.85;
      return 0.45;
    });
  }, []);

  const currentSpeedOpt =
    speedOptions.find((o) => Math.abs(rotationSpeed - o.value) < 0.15) ?? speedOptions[1];

  return (
    <div className="relative h-dvh w-full overflow-hidden select-none bg-[#050207]">
      {/* Dedicated WebGL 3D Viewport Container */}
      <LoveSphereCanvas
        activeCountryId={activePhrase.id}
        rotationSpeed={rotationSpeed}
        isPaused={isPaused}
        cameraResetTick={cameraResetTick}
      />

      {/* Minimal Top Bar: Brand wordmark + 120 Countries Atlas trigger */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-center justify-between gap-4 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 sm:gap-8 sm:px-6 sm:py-4">
        <span className="pointer-events-auto truncate font-display text-xl font-semibold tracking-wide text-pink-grade sm:text-2xl">
          Eternal Love Sphere
        </span>

        <button
          type="button"
          onClick={() => setAtlasOpen(true)}
          className="pointer-events-auto flex h-11 items-center gap-2 rounded-lg border border-pink-400/25 bg-[#120618]/90 px-3.5 text-xs font-medium text-pink-100 whitespace-nowrap shrink-0 transition-colors hover:border-pink-400/55 hover:bg-[#1e0b27] focus-visible:outline-2 focus-visible:outline-pink-400 sm:h-10 sm:px-4"
        >
          <Globe className="h-3.5 w-3.5 text-pink-400" />
          <span>120 Countries</span>
        </button>
      </header>

      {/* Collapsible Bottom Control Dock (Mobile + Desktop Ergonomic) */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex flex-col items-center px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6 sm:pb-5">
        <button
          type="button"
          onClick={() => setDockCollapsed((prev) => !prev)}
          className="pointer-events-auto mb-1.5 flex h-9 items-center gap-1.5 rounded-md border border-pink-400/20 bg-[#120618]/90 px-3 text-xs font-medium text-pink-300 whitespace-nowrap shrink-0 transition-colors hover:border-pink-400/45 hover:text-pink-100 focus-visible:outline-2 focus-visible:outline-pink-400 sm:mb-2 sm:h-8"
        >
          {dockCollapsed ? (
            <>
              <ChevronUp className="h-3.5 w-3.5 text-pink-400" />
              <span>Show Controls</span>
            </>
          ) : (
            <>
              <ChevronDown className="h-3.5 w-3.5 text-pink-400" />
              <span>Hide Controls</span>
            </>
          )}
        </button>

        <motion.section
          initial={false}
          animate={{
            opacity: dockCollapsed ? 0 : 1,
            y: dockCollapsed ? 24 : 0,
            pointerEvents: dockCollapsed ? 'none' : 'auto',
          }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-[880px] rounded-xl border border-pink-400/20 bg-[#110517]/92 px-3.5 py-3 shadow-2xl sm:px-5 sm:py-4"
          aria-label="Language spotlight and rotation controls"
        >
          <div className="flex flex-col gap-2.5 md:flex-row md:items-center md:justify-between md:gap-4">
            {/* Smoothly transitioning 120-language pink spotlight */}
            <div className="min-w-0 flex-1">
              <AnimatePresence mode="wait">
                <motion.div
                  key={displayPhrase.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
                  className="min-w-0"
                >
                  <div className="truncate font-display text-xl font-semibold tracking-wide text-pink-grade sm:text-2xl md:text-3xl">
                    {displayPhrase.phrase}
                  </div>
                  <div className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-pink-200/80 sm:mt-1 sm:gap-2">
                    <span className="font-medium text-pink-100 shrink-0">{displayPhrase.country}</span>
                    <span aria-hidden="true" className="text-pink-400/60">·</span>
                    <span className="truncate text-pink-300/90">{displayPhrase.language}</span>
                    {displayPhrase.romanization && (
                      <>
                        <span aria-hidden="true" className="hidden text-pink-400/60 sm:inline">·</span>
                        <span className="hidden truncate italic text-pink-300/70 sm:inline">
                          {displayPhrase.romanization}
                        </span>
                      </>
                    )}
                    <span aria-hidden="true" className="text-pink-400/60">·</span>
                    <span className="font-mono tabular-nums text-pink-400/90 shrink-0">
                      {String(displayPhrase.id).padStart(3, '0')}/120
                    </span>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Unified Interactive Controls: Single crisp row on both mobile and desktop */}
            <div className="flex items-center justify-between gap-2 shrink-0 md:justify-end">
              <div className="flex items-center gap-1 rounded-lg border border-pink-400/15 bg-[#1b0923] p-1">
                <button
                  type="button"
                  onClick={() => stepCountry(-1)}
                  className="flex h-9 w-9 items-center justify-center rounded-md text-pink-200 transition-colors hover:bg-pink-500/20 hover:text-pink-50 sm:h-8 sm:w-8"
                  aria-label="Previous country"
                  title="Previous country"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsPaused((prev) => !prev);
                    setIsAutoCycling(true);
                  }}
                  className="flex h-9 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium text-pink-100 whitespace-nowrap shrink-0 transition-colors hover:bg-pink-500/20 sm:h-8 sm:px-3"
                  aria-label={isPaused ? 'Resume rotation' : 'Pause rotation'}
                >
                  {isPaused ? (
                    <>
                      <Play className="h-3.5 w-3.5 text-pink-400" />
                      <span>Play</span>
                    </>
                  ) : (
                    <>
                      <Pause className="h-3.5 w-3.5 text-pink-400" />
                      <span>Pause</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => stepCountry(1)}
                  className="flex h-9 w-9 items-center justify-center rounded-md text-pink-200 transition-colors hover:bg-pink-500/20 hover:text-pink-50 sm:h-8 sm:w-8"
                  aria-label="Next country"
                  title="Next country"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              {/* Compact speed cycler on mobile (< sm) */}
              <button
                type="button"
                onClick={cycleSpeed}
                className="flex h-11 items-center rounded-lg border border-pink-400/15 bg-[#1b0923] px-3 font-mono text-xs tabular-nums font-medium text-pink-100 whitespace-nowrap shrink-0 transition-colors hover:border-pink-400/45 sm:hidden"
                aria-label="Cycle rotation speed"
              >
                {currentSpeedOpt.short}
              </button>

              {/* Segmented speed selector on tablet & desktop (sm+) */}
              <div
                className="hidden items-center gap-1 rounded-lg border border-pink-400/15 bg-[#1b0923] p-1 sm:flex"
                role="group"
                aria-label="Rotation speed"
              >
                {speedOptions.map((opt) => (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => setRotationSpeed(opt.value)}
                    className={`h-8 rounded-md px-2.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                      Math.abs(rotationSpeed - opt.value) < 0.1
                        ? 'bg-pink-500/30 text-pink-50'
                        : 'text-pink-300/75 hover:text-pink-100'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setCameraResetTick((t) => t + 1)}
                className="flex h-11 items-center gap-1.5 rounded-lg border border-pink-400/20 bg-[#1b0923] px-3 text-xs font-medium text-pink-200 whitespace-nowrap shrink-0 transition-colors hover:border-pink-400/45 hover:text-pink-50 sm:h-10"
                aria-label="Reset camera view"
                title="Reset camera view"
              >
                <RotateCcw className="h-3.5 w-3.5 text-pink-400" />
                <span>Reset</span>
              </button>
            </div>
          </div>
        </motion.section>
      </div>

      {/* 120 Countries Searchable Drawer */}
      <CountryAtlasDrawer
        isOpen={atlasOpen}
        onClose={() => setAtlasOpen(false)}
        activeCountryId={activePhrase.id}
        onSelectCountry={handleSelectCountry}
      />
    </div>
  );
}
