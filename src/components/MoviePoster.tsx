import { useState } from 'react';
import { Bookmark, Check, Film, Star } from 'lucide-react';
import { ARTWORK_ASSETS, POSTER_PALETTES } from '../lib/artwork';
import type { Movie } from '../types';

interface MoviePosterProps {
  movie: Movie;
  onSelect: (movieId: number) => void;
  onToggleWatchlist?: (movieId: number) => void;
  rankIndex?: number;
  similarityScore?: number;
  explanationSummary?: string;
}

export function MoviePoster({
  movie,
  onSelect,
  onToggleWatchlist,
  rankIndex,
  similarityScore,
  explanationSummary,
}: MoviePosterProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const artwork = ARTWORK_ASSETS[movie.artworkKey] ?? ARTWORK_ASSETS.classic;
  const palette = POSTER_PALETTES[movie.posterPalette] ?? POSTER_PALETTES.slate;

  return (
    <article className="group flex flex-col">
      <div className="relative aspect-[3/4] w-full overflow-hidden rounded-lg bg-[#111116] border border-white/10 transition-transform duration-200 ease-out group-hover:-translate-y-1">
        {/* Clickable poster surface */}
        <button
          type="button"
          onClick={() => onSelect(movie.id)}
          className="block h-full w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914]"
          aria-label={`View details for ${movie.title}`}
        >
          {/* Fallback gradient mesh always beneath */}
          <div className={`absolute inset-0 bg-gradient-to-br ${palette}`} />

          {!imgFailed ? (
            <img
              src={artwork.thumbnail}
              alt={`${movie.title} movie thumbnail`}
              referrerPolicy="no-referrer"
              loading="lazy"
              onError={() => setImgFailed(true)}
              className="absolute inset-0 h-full w-full object-cover opacity-80 transition-transform duration-300 ease-out group-hover:scale-105 group-hover:opacity-95"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center opacity-20">
              <Film className="h-14 w-14 text-white" />
            </div>
          )}

          {/* Theatrical scrim & film grain */}
          <div className={`absolute inset-0 bg-gradient-to-t ${artwork.gradient}`} />
          <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/30 to-transparent" />
          <div className="film-grain pointer-events-none absolute inset-0" />

          {/* Top-left rank or similarity metric (clean unboxed mono text) */}
          <div className="absolute top-3 left-3 right-12 flex items-center justify-between text-xs font-mono tabular-nums">
            {rankIndex !== undefined ? (
              <span className="font-semibold text-white/95 bg-black/70 px-2 py-0.5 rounded">
                {String(rankIndex).padStart(2, '0')}
              </span>
            ) : similarityScore !== undefined ? (
              <span className="font-semibold text-[#F87171] bg-black/75 px-2 py-0.5 rounded">
                {similarityScore}% Match
              </span>
            ) : (
              <span className="text-zinc-300/90 bg-black/60 px-1.5 py-0.5 rounded">
                {movie.contentType === 'Web Series' ? 'Series' : movie.language}
              </span>
            )}
          </div>

          {/* Bottom editorial poster title lockup */}
          <div className="absolute inset-x-0 bottom-0 p-3.5 space-y-1">
            <p className="text-[11px] font-medium tracking-wide text-zinc-300/90 truncate">
              {movie.director}
            </p>
            <h3 className="font-display text-base sm:text-lg font-semibold leading-snug text-white line-clamp-2">
              {movie.title}
            </h3>
            <div className="flex items-center gap-2 text-xs text-zinc-300 tabular-nums">
              <span className="inline-flex items-center gap-1 text-amber-400 font-mono">
                <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                {movie.rating.toFixed(1)}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">{movie.releaseYear}</span>
              <span aria-hidden="true">·</span>
              <span className="truncate">{movie.genres[0]}</span>
            </div>
          </div>
        </button>

        {/* Quick watchlist toggle */}
        {onToggleWatchlist && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleWatchlist(movie.id);
            }}
            aria-label={movie.inWatchlist ? `Remove ${movie.title} from watchlist` : `Add ${movie.title} to watchlist`}
            className={`absolute top-2.5 right-2.5 inline-flex h-9 w-9 items-center justify-center rounded-md border transition-colors ${
              movie.inWatchlist
                ? 'border-[#E50914] bg-[#E50914] text-white'
                : 'border-white/15 bg-black/65 text-zinc-200 hover:border-white/40 hover:bg-black/85'
            }`}
          >
            {movie.inWatchlist ? <Check className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
          </button>
        )}
      </div>

      {/* Optional explanation line underneath card for recommendation views */}
      {explanationSummary && (
        <p className="mt-2 text-xs leading-relaxed text-zinc-400 line-clamp-2">
          {explanationSummary}
        </p>
      )}
    </article>
  );
}
