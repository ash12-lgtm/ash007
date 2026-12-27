import { useState } from 'react';
import { Bookmark, Check, ChevronLeft, ChevronRight, Shuffle, Sparkles, Star } from 'lucide-react';
import { ARTWORK_ASSETS } from '../lib/artwork';
import type { Movie } from '../types';

interface HeroSpotlightProps {
  featured: Movie[];
  onSelectMovie: (movieId: number) => void;
  onToggleWatchlist: (movieId: number) => void;
  onSurpriseMe: () => void;
  surpriseLoading: boolean;
}

export function HeroSpotlight({
  featured,
  onSelectMovie,
  onToggleWatchlist,
  onSurpriseMe,
  surpriseLoading,
}: HeroSpotlightProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [imgFailed, setImgFailed] = useState<Record<number, boolean>>({});

  if (featured.length === 0) return null;

  const safeIndex = activeIndex % featured.length;
  const current = featured[safeIndex];
  const artwork = ARTWORK_ASSETS[current.artworkKey] ?? ARTWORK_ASSETS.scifi;

  const goPrev = () => setActiveIndex((prev) => (prev - 1 + featured.length) % featured.length);
  const goNext = () => setActiveIndex((prev) => (prev + 1) % featured.length);

  return (
    <section
      aria-label="Featured film spotlight"
      className="relative w-full overflow-hidden border-b border-white/10 bg-[#070709]"
    >
      {/* 16:9 Cinema Backdrop with Measured Contrast Scrim */}
      <div className="relative mx-auto max-w-[1440px] min-h-[480px] lg:min-h-[560px] flex items-end">
        <div className="absolute inset-0">
          {!imgFailed[current.id] ? (
            <img
              key={current.id}
              src={artwork.backdrop}
              alt={`${current.title} widescreen cinema still`}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed((prev) => ({ ...prev, [current.id]: true }))}
              className="h-full w-full object-cover object-center opacity-70 transition-opacity duration-300"
            />
          ) : (
            <div className="h-full w-full bg-gradient-to-br from-zinc-900 via-[#120b0d] to-[#070709]" />
          )}
          <div className="absolute inset-0 bg-gradient-to-r from-[#070709] via-[#070709]/80 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#070709] via-[#070709]/35 to-black/30" />
        </div>

        {/* Hero Copy */}
        <div className="relative z-10 w-full px-4 py-12 sm:px-8 lg:py-16">
          <div className="max-w-2xl space-y-5">
            <div className="flex flex-wrap items-center gap-2.5 text-xs sm:text-sm text-zinc-300 tabular-nums">
              <span className="font-semibold text-[#F87171]">Featured Spotlight</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">{current.releaseYear}</span>
              <span aria-hidden="true">·</span>
              <span>{current.genres.join(' · ')}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">{current.runtime} min</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 text-amber-400 font-mono">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                {current.rating.toFixed(1)}
              </span>
            </div>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-white text-balance">
              {current.title}
            </h1>

            <p className="text-sm sm:text-base leading-relaxed text-zinc-300 max-w-xl">
              {current.overview}
            </p>

            <p className="text-xs sm:text-sm text-zinc-400">
              Directed by <span className="text-zinc-200 font-medium">{current.director}</span>
              <span aria-hidden="true"> · </span>
              Starring {current.cast.slice(0, 3).join(', ')}
            </p>

            {/* Primary CTA + Secondary Controls */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onSelectMovie(current.id)}
                className="inline-flex items-center gap-2 rounded-md bg-[#E50914] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#f41824] transition-colors whitespace-nowrap shrink-0"
              >
                <Sparkles className="h-4 w-4" />
                Inspect &amp; Similar Films
              </button>

              <button
                type="button"
                onClick={() => onToggleWatchlist(current.id)}
                className="inline-flex items-center gap-2 rounded-md border border-white/20 bg-black/55 px-4 py-2.5 text-sm font-medium text-white hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
              >
                {current.inWatchlist ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-400" />
                    In Watchlist
                  </>
                ) : (
                  <>
                    <Bookmark className="h-4 w-4" />
                    Add to Watchlist
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onSurpriseMe}
                disabled={surpriseLoading}
                className="inline-flex items-center gap-2 rounded-md border border-white/15 bg-[#14141A]/80 px-4 py-2.5 text-sm font-medium text-zinc-200 hover:text-white hover:border-white/30 transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                <Shuffle className="h-4 w-4" />
                {surpriseLoading ? 'Picking...' : 'Surprise Me'}
              </button>
            </div>
          </div>

          {/* Spotlight Switcher Controls */}
          {featured.length > 1 && (
            <div className="mt-8 flex items-center justify-between border-t border-white/10 pt-4">
              <div className="flex items-center gap-2">
                {featured.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    aria-label={`Show spotlight ${item.title}`}
                    className={`h-1.5 rounded-full transition-all duration-200 ${
                      idx === safeIndex ? 'w-8 bg-[#E50914]' : 'w-3 bg-white/25 hover:bg-white/45'
                    }`}
                  />
                ))}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Back to previous featured film"
                  className="inline-flex h-9 items-center gap-1.5 rounded-md border border-white/15 bg-black/55 px-3 text-xs sm:text-sm font-medium text-zinc-200 transition-colors hover:border-[#E50914] hover:bg-white/10 hover:text-white whitespace-nowrap shrink-0"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Back
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Next featured film"
                  className="inline-flex h-9 items-center gap-1.5 rounded-md border border-white/15 bg-black/55 px-3 text-xs sm:text-sm font-medium text-zinc-200 transition-colors hover:border-white/35 hover:bg-white/10 hover:text-white whitespace-nowrap shrink-0"
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
