import { useEffect, useState } from 'react';
import { Bookmark, Check, Sparkles, Star, ThumbsDown, ThumbsUp, X } from 'lucide-react';
import { api } from '../lib/api';
import { ARTWORK_ASSETS } from '../lib/artwork';
import type { Movie, RecommendedMovie, UserProfile } from '../types';
import { BackButton } from './BackButton';
import { MoviePoster } from './MoviePoster';

interface MovieDetailModalProps {
  movieId: number | null;
  user: UserProfile | null;
  onClose: () => void;
  onBack: () => void;
  backLabel?: string;
  onSelectMovie: (movieId: number) => void;
  onToggleWatchlist: (movieId: number) => void;
  onRateMovie: (movieId: number, score?: number | null, liked?: number) => Promise<void>;
  onRequireAuth: () => void;
}

export function MovieDetailModal({
  movieId,
  user,
  onClose,
  onBack,
  backLabel = 'Back',
  onSelectMovie,
  onToggleWatchlist,
  onRateMovie,
  onRequireAuth,
}: MovieDetailModalProps) {
  const [movie, setMovie] = useState<Movie | null>(null);
  const [similar, setSimilar] = useState<RecommendedMovie[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!movieId) return;

    let cancelled = false;
    setLoading(true);
    setError(null);

    api
      .getMovieDetails(movieId)
      .then((res) => {
        if (cancelled) return;
        setMovie(res.movie);
        setSimilar(res.similar);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'Unable to load film details.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [movieId, user?.watchlistIds.length, user?.ratings.length]);

  useEffect(() => {
    if (!movieId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [movieId, onClose]);

  if (!movieId) return null;

  const userRating = user?.ratings.find((r) => r.movieId === movieId);
  const currentScore = userRating?.score ?? movie?.userScore ?? null;
  const currentLiked = userRating?.liked ?? movie?.userLiked ?? 0;
  const isInWatchlist = user ? user.watchlistIds.includes(movieId) : Boolean(movie?.inWatchlist);

  const handleStarClick = async (star: number) => {
    if (!user) {
      onRequireAuth();
      return;
    }
    const nextScore = currentScore === star ? null : star;
    await onRateMovie(movieId, nextScore, undefined);
  };

  const handleLikeToggle = async (target: 1 | -1) => {
    if (!user) {
      onRequireAuth();
      return;
    }
    const nextLiked = currentLiked === target ? 0 : target;
    await onRateMovie(movieId, undefined, nextLiked);
  };

  const artwork = movie ? ARTWORK_ASSETS[movie.artworkKey] ?? ARTWORK_ASSETS.classic : ARTWORK_ASSETS.classic;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={movie ? `${movie.title} details` : 'Movie details'}
      className="fixed inset-0 z-50 overflow-y-auto bg-black/85 backdrop-blur-sm px-4 py-6 sm:px-6"
      onClick={onClose}
    >
      <div
        className="mx-auto max-w-5xl overflow-hidden rounded-xl border border-white/15 bg-[#0D0D11] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Backdrop Header */}
        <div className="relative h-56 sm:h-72 w-full overflow-hidden bg-[#111116]">
          <img
            src={artwork.backdrop}
            alt={movie ? `${movie.title} scene` : 'Cinema backdrop'}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0D0D11] via-[#0D0D11]/55 to-black/30" />

          <div className="absolute top-4 left-4 right-4 flex items-center justify-between gap-3">
            <BackButton onClick={onBack} label={backLabel} />

            <button
              type="button"
              onClick={onClose}
              aria-label="Close movie details"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-black/70 text-white hover:bg-black"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="px-5 pb-8 sm:px-8 -mt-20 relative z-10">
          {loading && !movie ? (
            <div className="space-y-4 py-10">
              <div className="h-8 w-2/3 animate-pulse rounded bg-white/10" />
              <div className="h-24 w-full animate-pulse rounded bg-white/10" />
            </div>
          ) : error ? (
            <div className="rounded-lg border border-red-500/30 bg-red-950/30 p-6 text-sm text-red-200">
              {error}
            </div>
          ) : movie ? (
            <>
              {/* Movie Metadata & Poster Thumbnail Header */}
              <div className="space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-end gap-5">
                  <div className="w-28 sm:w-36 shrink-0 overflow-hidden rounded-lg border border-white/15 bg-[#14141A] shadow-xl aspect-[3/4]">
                    <img
                      src={artwork.thumbnail}
                      alt={`${movie.title} poster thumbnail`}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-zinc-300 tabular-nums">
                      <span className="font-mono text-amber-400 inline-flex items-center gap-1">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                        {movie.rating.toFixed(1)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">{movie.releaseYear}</span>
                      <span aria-hidden="true">·</span>
                      <span>{movie.contentType === 'Web Series' ? 'Web Series' : 'Movie'}</span>
                      <span aria-hidden="true">·</span>
                      <span>{movie.language}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">
                        {movie.contentType === 'Web Series' ? `~${movie.runtime} min/ep` : `${movie.runtime} min`}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{movie.genres.join(' · ')}</span>
                    </div>

                    <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
                      {movie.title}
                    </h2>
                  </div>
                </div>

                <p className="text-sm sm:text-base leading-relaxed text-zinc-300 max-w-3xl">
                  {movie.overview}
                </p>

                {/* Credits Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-y border-white/10 py-4 text-sm">
                  <div>
                    <p className="text-xs text-zinc-400">Director</p>
                    <p className="mt-0.5 font-medium text-white">{movie.director}</p>
                  </div>
                  <div className="sm:col-span-2">
                    <p className="text-xs text-zinc-400">Cast</p>
                    <p className="mt-0.5 font-medium text-zinc-200">{movie.cast.join(', ')}</p>
                  </div>
                  <div className="sm:col-span-3">
                    <p className="text-xs text-zinc-400">Thematic Keywords</p>
                    <p className="mt-0.5 text-zinc-300">{movie.keywords.join(' · ')}</p>
                  </div>
                </div>

                {/* User Actions Bar */}
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-white/10 bg-[#14141A] p-4">
                  <div className="flex flex-wrap items-center gap-4">
                    {/* 5-star Rating */}
                    <div className="flex items-center gap-1.5">
                      <span className="mr-1 text-xs font-medium text-zinc-400">Your Rating:</span>
                      {[1, 2, 3, 4, 5].map((star) => {
                        const active = currentScore !== null && star <= currentScore;
                        return (
                          <button
                            key={star}
                            type="button"
                            onClick={() => handleStarClick(star)}
                            aria-label={`Rate ${star} out of 5 stars`}
                            className="p-1 rounded hover:bg-white/10 transition-colors"
                          >
                            <Star
                              className={`h-4 w-4 ${
                                active ? 'fill-amber-400 text-amber-400' : 'text-zinc-500 hover:text-zinc-300'
                              }`}
                            />
                          </button>
                        );
                      })}
                    </div>

                    {/* Like / Dislike */}
                    <div className="flex items-center gap-2 border-l border-white/10 pl-4">
                      <button
                        type="button"
                        onClick={() => handleLikeToggle(1)}
                        aria-label="Like this movie"
                        className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium border transition-colors ${
                          currentLiked === 1
                            ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300'
                            : 'border-white/10 text-zinc-300 hover:bg-white/5'
                        }`}
                      >
                        <ThumbsUp className="h-3.5 w-3.5" />
                        Like
                      </button>

                      <button
                        type="button"
                        onClick={() => handleLikeToggle(-1)}
                        aria-label="Dislike this movie"
                        className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium border transition-colors ${
                          currentLiked === -1
                            ? 'border-red-500/60 bg-red-500/15 text-red-300'
                            : 'border-white/10 text-zinc-300 hover:bg-white/5'
                        }`}
                      >
                        <ThumbsDown className="h-3.5 w-3.5" />
                        Dislike
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      if (!user) {
                        onRequireAuth();
                        return;
                      }
                      onToggleWatchlist(movie.id);
                    }}
                    className={`inline-flex items-center gap-2 rounded-md px-4 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      isInWatchlist
                        ? 'bg-white/15 text-white hover:bg-white/25'
                        : 'bg-[#E50914] text-white hover:bg-[#f41824]'
                    }`}
                  >
                    {isInWatchlist ? (
                      <>
                        <Check className="h-4 w-4 text-emerald-400" />
                        Saved in Watchlist
                      </>
                    ) : (
                      <>
                        <Bookmark className="h-4 w-4" />
                        Save to Watchlist
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Top 10 TF-IDF Similar Movie Recommendations */}
              <div className="mt-10 border-t border-white/10 pt-8">
                <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-xl sm:text-2xl font-semibold text-white flex items-center gap-2">
                      <Sparkles className="h-5 w-5 text-[#E50914]" />
                      {movie.contentType === 'Web Series' ? 'Top 10 Similar Series & Films' : 'Top 10 Similar Movies'}
                    </h3>
                    <p className="mt-1 text-xs sm:text-sm text-zinc-400">
                      Ranked using Content-Based Filtering (TF-IDF Vectorization &amp; Cosine Similarity across genres, overview, keywords, director &amp; cast)
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
                  {similar.map((sim) => (
                    <MoviePoster
                      key={sim.id}
                      movie={sim}
                      onSelect={onSelectMovie}
                      onToggleWatchlist={onToggleWatchlist}
                      similarityScore={sim.similarityScore}
                      explanationSummary={sim.explanation.summary}
                    />
                  ))}
                </div>
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
