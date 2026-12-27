import { useEffect, useState } from 'react';
import { Check, Sparkles } from 'lucide-react';
import { api } from '../lib/api';
import type { Movie, RecommendedMovie, UserProfile } from '../types';
import { BackButton } from './BackButton';
import { MoviePoster } from './MoviePoster';

interface GenresViewProps {
  user: UserProfile | null;
  guestGenres: string[];
  onChangeGuestGenres: (genres: string[]) => void;
  onSaveUserGenres: (genres: string[], preferredLanguage: string) => Promise<void>;
  onSelectMovie: (movieId: number) => void;
  onToggleWatchlist: (movieId: number) => void;
  onBack: () => void;
}

const ALL_GENRES = [
  'Action',
  'Adventure',
  'Animation',
  'Comedy',
  'Crime',
  'Documentary',
  'Drama',
  'Fantasy',
  'History',
  'Horror',
  'Musical',
  'Mystery',
  'Romance',
  'Sci-Fi',
  'Thriller',
  'War',
  'Western',
];

export function GenresView({
  user,
  guestGenres,
  onChangeGuestGenres,
  onSaveUserGenres,
  onSelectMovie,
  onToggleWatchlist,
  onBack,
}: GenresViewProps) {
  const activeFavGenres = user ? user.favoriteGenres : guestGenres;
  const [selectedBrowseGenre, setSelectedBrowseGenre] = useState<string>(
    activeFavGenres[0] ?? 'Sci-Fi'
  );
  const [genreMovies, setGenreMovies] = useState<Movie[]>([]);
  const [personalized, setPersonalized] = useState<RecommendedMovie[]>([]);
  const [basis, setBasis] = useState('');
  const [saving, setSaving] = useState(false);

  const toggleFavoriteGenre = async (genre: string) => {
    const exists = activeFavGenres.includes(genre);
    const updated = exists
      ? activeFavGenres.filter((g) => g !== genre)
      : [...activeFavGenres, genre].slice(0, 8);

    if (user) {
      setSaving(true);
      try {
        await onSaveUserGenres(updated, user.preferredLanguage);
      } finally {
        setSaving(false);
      }
    } else {
      onChangeGuestGenres(updated);
    }
  };

  useEffect(() => {
    api
      .searchMovies({ genre: selectedBrowseGenre, sort: 'rating' })
      .then((res) => setGenreMovies(res.movies))
      .catch(() => setGenreMovies([]));
  }, [selectedBrowseGenre]);

  useEffect(() => {
    api
      .getPersonalized(activeFavGenres, 10)
      .then((res) => {
        setPersonalized(res.recommendations);
        setBasis(res.basis);
      })
      .catch(() => {});
  }, [activeFavGenres.join(','), user?.ratings.length]);

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-8 space-y-12">
      <div>
        <BackButton onClick={onBack} />
      </div>

      {/* Favourite Genres Configurator */}
      <section className="rounded-xl border border-white/10 bg-[#111116] p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-white">
              Favourite Genres &amp; Taste Engine
            </h1>
            <p className="mt-1.5 text-sm text-zinc-400">
              Select up to 8 genres to weight your TF-IDF taste profile.{' '}
              {user
                ? 'Changes automatically save to your SQLite profile.'
                : 'Sign in on the Profile tab to persist preferences across sessions.'}
            </p>
          </div>
          {saving && (
            <span className="text-xs font-mono text-zinc-400">Saving preferences...</span>
          )}
        </div>

        <div className="flex flex-wrap gap-2.5">
          {ALL_GENRES.map((genre) => {
            const selected = activeFavGenres.includes(genre);
            return (
              <button
                key={genre}
                type="button"
                onClick={() => toggleFavoriteGenre(genre)}
                className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  selected
                    ? 'bg-[#E50914] text-white'
                    : 'border border-white/10 bg-[#070709] text-zinc-300 hover:border-white/30 hover:text-white'
                }`}
              >
                {selected && <Check className="h-3.5 w-3.5" />}
                {genre}
              </button>
            );
          })}
        </div>
      </section>

      {/* Personalized Genre-Driven Recommendations */}
      <section aria-labelledby="genre-personalized-heading" className="space-y-5">
        <div>
          <h2 id="genre-personalized-heading" className="font-display text-2xl font-semibold text-white flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-[#E50914]" />
            Recommendations From Your Preferences
          </h2>
          <p className="mt-1 text-sm text-zinc-400">{basis}</p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5">
          {personalized.map((movie) => (
            <MoviePoster
              key={movie.id}
              movie={movie}
              onSelect={onSelectMovie}
              onToggleWatchlist={onToggleWatchlist}
              similarityScore={movie.similarityScore}
              explanationSummary={movie.explanation.summary}
            />
          ))}
        </div>
      </section>

      {/* Genre Catalog Explorer */}
      <section aria-labelledby="genre-explorer-heading" className="space-y-5 border-t border-white/10 pt-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 id="genre-explorer-heading" className="font-display text-2xl font-semibold text-white">
              Browse by Genre: {selectedBrowseGenre}
            </h2>
            <p className="mt-1 text-sm text-zinc-400 tabular-nums">
              {genreMovies.length} acclaimed titles sorted by rating
            </p>
          </div>

          <select
            value={selectedBrowseGenre}
            onChange={(e) => setSelectedBrowseGenre(e.target.value)}
            aria-label="Select genre to browse"
            className="rounded-md border border-white/15 bg-[#111116] px-4 py-2 text-sm text-white focus:border-[#E50914] focus:outline-none"
          >
            {ALL_GENRES.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5">
          {genreMovies.map((movie) => (
            <MoviePoster
              key={movie.id}
              movie={movie}
              onSelect={onSelectMovie}
              onToggleWatchlist={onToggleWatchlist}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
