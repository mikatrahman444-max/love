import { Search, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useMemo, useState } from 'react';
import { LOVE_PHRASES_120, type LovePhrase, type WorldRegion } from '../data/loveLanguages';

interface CountryAtlasDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  activeCountryId: number;
  onSelectCountry: (phrase: LovePhrase) => void;
}

const REGIONS: Array<'All' | WorldRegion> = [
  'All',
  'Asia',
  'Europe',
  'Americas',
  'Africa',
  'Oceania',
];

export function CountryAtlasDrawer({
  isOpen,
  onClose,
  activeCountryId,
  onSelectCountry,
}: CountryAtlasDrawerProps) {
  const [query, setQuery] = useState('');
  const [region, setRegion] = useState<'All' | WorldRegion>('All');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return LOVE_PHRASES_120.filter((item) => {
      const matchesRegion = region === 'All' || item.region === region;
      if (!matchesRegion) return false;
      if (!q) return true;
      return (
        item.country.toLowerCase().includes(q) ||
        item.language.toLowerCase().includes(q) ||
        item.phrase.toLowerCase().includes(q) ||
        (item.romanization?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [query, region]);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 z-30 bg-black/55"
            aria-hidden="true"
          />

          <motion.aside
            initial={{ opacity: 0, x: 32 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 32 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-y-0 right-0 z-40 flex w-full flex-col border-l border-pink-400/20 bg-[#0d0512] shadow-2xl sm:max-w-md"
            aria-label="120 Countries Atlas"
          >
            <div className="flex items-center justify-between border-b border-pink-400/15 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-3.5 sm:px-6 sm:py-4">
              <div className="min-w-0">
                <h2 className="font-display text-xl font-semibold text-pink-grade sm:text-2xl">
                  120 Countries Atlas
                </h2>
                <p className="mt-0.5 text-xs text-pink-300/75">
                  Tap any country to spotlight its translation
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="flex h-11 w-11 items-center justify-center rounded-lg border border-pink-400/20 bg-pink-950/30 text-pink-200 shrink-0 transition-colors hover:border-pink-400/45 hover:text-pink-50 focus-visible:outline-2 focus-visible:outline-pink-400"
                aria-label="Close country atlas"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 border-b border-pink-400/15 px-4 py-3.5 sm:px-6 sm:py-4">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-pink-300/60" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search country, language, or phrase..."
                  className="h-11 w-full rounded-lg border border-pink-400/20 bg-[#170920] pr-4 pl-10 text-sm text-pink-100 placeholder-pink-300/45 focus:border-pink-400/60 focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-1 overflow-x-auto rounded-lg bg-[#170920] p-1">
                {REGIONS.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRegion(r)}
                    className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors sm:min-h-[32px] sm:px-2.5 ${
                      region === r
                        ? 'bg-pink-500/25 text-pink-100'
                        : 'text-pink-300/70 hover:text-pink-100'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            <div className="rose-scroll flex-1 overflow-y-auto px-3 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-4 sm:py-3">
              {filtered.length === 0 ? (
                <div className="px-4 py-12 text-center text-sm text-pink-300/70">
                  No matching countries found for "{query}".
                </div>
              ) : (
                <ul className="divide-y divide-pink-400/10">
                  {filtered.map((item) => {
                    const isActive = item.id === activeCountryId;
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => {
                            onSelectCountry(item);
                            onClose();
                          }}
                          className={`flex min-h-[56px] w-full items-center justify-between gap-4 rounded-lg px-3 py-3 text-left transition-colors ${
                            isActive
                              ? 'bg-pink-500/18'
                              : 'hover:bg-pink-500/10'
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="truncate font-display text-xl font-semibold text-pink-grade-soft">
                              {item.phrase}
                            </div>
                            {item.romanization && (
                              <div className="mt-0.5 truncate text-xs italic text-pink-300/65">
                                {item.romanization}
                              </div>
                            )}
                            <div className="mt-1 flex items-center gap-2 text-xs text-pink-300/80">
                              <span className="truncate">{item.country}</span>
                              <span aria-hidden="true">·</span>
                              <span className="truncate text-pink-400/80">{item.language}</span>
                            </div>
                          </div>
                          <span className="font-mono text-xs tabular-nums text-pink-400/75 shrink-0">
                            {String(item.id).padStart(3, '0')}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
