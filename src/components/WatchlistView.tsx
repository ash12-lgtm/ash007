import { useEffect, useState } from 'react';
import { Bookmark, Compass } from 'lucide-react';
import { api } from '../lib/api';
import type { Movie, UserProfile } from '../types';
import { BackButton } from './BackButton';
import { MoviePoster } from './MoviePoster';

interface WatchlistViewProps {
  user: UserProfile | null;
  onSelectMovie: (movieId: number) => void;
  onToggleWatchlist: (movieId: number) => void;
  onOpenProfile: () => void;
  onOpenDiscover: () => void;
  onBack: () => void;
}

export function WatchlistView({
  user,
  onSelectMovie,
  onToggleWatchlist,
  onOpenProfile,
  onOpenDiscover,
  onBack,
}: WatchlistViewProps) {
  const [movies, setMovies] = useState<Movie[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!user) {
      setMovies([]);
      return;
    }
    setLoading(true);
    api
      .getWatchlist()
      .then((res) => setMovies(res.movies))
      .catch(() => setMovies([]))
      .finally(() => setLoading(false));
  }, [user, user?.watchlistIds.join(',')]);

  if (!user) {
    return (
      <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-8 space-y-8">
        <div>
          <BackButton onClick={onBack} />
        </div>
        <div className="mx-auto max-w-lg rounded-xl border border-white/10 bg-[#111116] p-8 text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#E50914]/15 text-[#E50914]">
            <Bookmark className="h-6 w-6" />
          </div>
          <h1 className="font-display text-2xl font-bold text-white">
            Sign in to access My Watchlist
          </h1>
          <p className="text-sm leading-relaxed text-zinc-400">
            Save films to your personal watchlist, rate titles from 1 to 5 stars, and store your taste profile in SQLite.
          </p>
          <button
            type="button"
            onClick={onOpenProfile}
            className="inline-flex items-center justify-center rounded-md bg-[#E50914] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#f41824] transition-colors"
          >
            Sign In or Create Account
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-8 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-6">
        <div className="space-y-3">
          <BackButton onClick={onBack} />
          <div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
              My Watchlist
            </h1>
            <p className="mt-1.5 text-sm text-zinc-400 tabular-nums">
              {movies.length} saved {movies.length === 1 ? 'film' : 'films'} in your personal queue
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenDiscover}
          className="inline-flex items-center gap-2 rounded-md border border-white/15 bg-[#14141A] px-4 py-2 text-sm font-medium text-white hover:border-white/30"
        >
          <Compass className="h-4 w-4 text-[#E50914]" />
          Discover More Films
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="aspect-[3/4] animate-pulse rounded-lg bg-[#111116]" />
          ))}
        </div>
      ) : movies.length === 0 ? (
        <div className="rounded-xl border border-white/10 bg-[#111116] px-6 py-16 text-center space-y-4">
          <h2 className="font-display text-xl font-semibold text-white">
            Your watchlist is currently empty
          </h2>
          <p className="mx-auto max-w-md text-sm text-zinc-400">
            Click the bookmark icon on any movie card or inside Movie Details to build your personal viewing queue.
          </p>
          <button
            type="button"
            onClick={onOpenDiscover}
            className="rounded-md bg-[#E50914] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#f41824] transition-colors"
          >
            Explore Catalog
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5">
          {movies.map((movie) => (
            <MoviePoster
              key={movie.id}
              movie={movie}
              onSelect={onSelectMovie}
              onToggleWatchlist={onToggleWatchlist}
            />
          ))}
        </div>
      )}
    </div>
  );
}
