import { useState, type FormEvent } from 'react';
import { Check, LogOut, Star, ThumbsDown, ThumbsUp, User } from 'lucide-react';
import { ARTWORK_ASSETS } from '../lib/artwork';
import type { UserProfile } from '../types';
import { BackButton } from './BackButton';

interface ProfileViewProps {
  user: UserProfile | null;
  onLogin: (identifier: string, password: string) => Promise<void>;
  onRegister: (payload: {
    username: string;
    email: string;
    password: string;
    favoriteGenres: string[];
  }) => Promise<void>;
  onLogout: () => Promise<void>;
  onUpdatePreferences: (favoriteGenres: string[], preferredLanguage: string) => Promise<void>;
  onSelectMovie: (movieId: number) => void;
  onBack: () => void;
}

const GENRE_OPTIONS = [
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
  'Mystery',
  'Romance',
  'Sci-Fi',
  'Thriller',
];

const LANGUAGE_OPTIONS = [
  'All',
  'English',
  'Korean',
  'Japanese',
  'French',
  'Hindi',
  'Spanish',
  'Italian',
  'German',
  'Mandarin',
];

export function ProfileView({
  user,
  onLogin,
  onRegister,
  onLogout,
  onUpdatePreferences,
  onSelectMovie,
  onBack,
}: ProfileViewProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [identifier, setIdentifier] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [regGenres, setRegGenres] = useState<string[]>(['Sci-Fi', 'Thriller']);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const toggleRegGenre = (g: string) => {
    setRegGenres((prev) => (prev.includes(g) ? prev.filter((x) => x !== g) : [...prev, g].slice(0, 6)));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);

    try {
      if (mode === 'login') {
        await onLogin(identifier, password);
      } else {
        await onRegister({
          username,
          email,
          password,
          favoriteGenres: regGenres,
        });
      }
      setPassword('');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!user) {
    return (
      <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-8 space-y-8">
        <div>
          <BackButton onClick={onBack} />
        </div>
        <div className="mx-auto max-w-md rounded-xl border border-white/10 bg-[#111116] p-6 sm:p-8 space-y-6">
          <div className="space-y-2">
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
              {mode === 'login' ? 'Sign in to CineMatch' : 'Create your account'}
            </h1>
            <p className="text-sm text-zinc-400">
              {mode === 'login'
                ? 'Access your saved watchlist, movie ratings, and personalized TF-IDF taste profile.'
                : 'Register a personal profile backed by SQLite to save ratings and customize recommendations.'}
            </p>
          </div>

          {/* Mode Toggle */}
          <div className="grid grid-cols-2 gap-1 rounded-lg bg-[#070709] p-1 border border-white/10">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setFormError(null);
              }}
              className={`rounded-md py-2 text-sm font-medium transition-colors ${
                mode === 'login' ? 'bg-[#E50914] text-white' : 'text-zinc-400 hover:text-white'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setFormError(null);
              }}
              className={`rounded-md py-2 text-sm font-medium transition-colors ${
                mode === 'register' ? 'bg-[#E50914] text-white' : 'text-zinc-400 hover:text-white'
              }`}
            >
              Register
            </button>
          </div>

          {formError && (
            <div className="rounded-md border border-red-500/40 bg-red-950/40 px-3.5 py-2.5 text-xs sm:text-sm text-red-200">
              {formError}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'login' ? (
              <div>
                <label htmlFor="login-identifier" className="block text-xs font-medium text-zinc-300 mb-1.5">
                  Email or Username
                </label>
                <input
                  id="login-identifier"
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-md border border-white/10 bg-[#070709] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-[#E50914] focus:outline-none"
                />
              </div>
            ) : (
              <>
                <div>
                  <label htmlFor="reg-username" className="block text-xs font-medium text-zinc-300 mb-1.5">
                    Username
                  </label>
                  <input
                    id="reg-username"
                    type="text"
                    required
                    minLength={2}
                    maxLength={32}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="alex_cinema"
                    className="w-full rounded-md border border-white/10 bg-[#070709] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-[#E50914] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="reg-email" className="block text-xs font-medium text-zinc-300 mb-1.5">
                    Email Address
                  </label>
                  <input
                    id="reg-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-md border border-white/10 bg-[#070709] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-[#E50914] focus:outline-none"
                  />
                </div>
              </>
            )}

            <div>
              <label htmlFor="auth-password" className="block text-xs font-medium text-zinc-300 mb-1.5">
                Password
              </label>
              <input
                id="auth-password"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full rounded-md border border-white/10 bg-[#070709] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-[#E50914] focus:outline-none"
              />
            </div>

            {mode === 'register' && (
              <div className="space-y-2 pt-1">
                <span className="block text-xs font-medium text-zinc-300">
                  Pick Starter Favourite Genres
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {GENRE_OPTIONS.map((g) => {
                    const active = regGenres.includes(g);
                    return (
                      <button
                        key={g}
                        type="button"
                        onClick={() => toggleRegGenre(g)}
                        className={`rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                          active
                            ? 'bg-[#E50914] text-white'
                            : 'bg-[#070709] text-zinc-400 border border-white/10 hover:text-white'
                        }`}
                      >
                        {g}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-md bg-[#E50914] py-2.5 text-sm font-semibold text-white hover:bg-[#f41824] transition-colors disabled:opacity-60"
            >
              {submitting
                ? 'Processing...'
                : mode === 'login'
                ? 'Sign In'
                : 'Create Account'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const likedCount = user.ratings.filter((r) => r.liked === 1).length;
  const ratedCount = user.ratings.filter((r) => r.score !== null).length;

  const handleGenreToggle = async (genre: string) => {
    const exists = user.favoriteGenres.includes(genre);
    const updated = exists
      ? user.favoriteGenres.filter((g) => g !== genre)
      : [...user.favoriteGenres, genre].slice(0, 8);
    await onUpdatePreferences(updated, user.preferredLanguage);
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-8 space-y-10">
      <div>
        <BackButton onClick={onBack} />
      </div>

      {/* Header Summary */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-full border border-white/15 bg-[#14141A] text-white">
            <User className="h-6 w-6" />
          </div>
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
              {user.username}
            </h1>
            <p className="text-sm text-zinc-400">
              {user.email}
              <span aria-hidden="true"> · </span>
              <span className="tabular-nums">{user.watchlistIds.length} in watchlist</span>
              <span aria-hidden="true"> · </span>
              <span className="tabular-nums">{ratedCount} rated</span>
              <span aria-hidden="true"> · </span>
              <span className="tabular-nums">{likedCount} liked</span>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="inline-flex items-center gap-2 rounded-md border border-white/15 bg-[#14141A] px-4 py-2 text-sm font-medium text-zinc-200 hover:border-white/30 hover:text-white"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>

      {/* Preferences Editor */}
      <section className="rounded-xl border border-white/10 bg-[#111116] p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-white">
              Taste Preferences
            </h2>
            <p className="mt-1 text-sm text-zinc-400">
              Stored in SQLite and applied directly to your personalized TF-IDF recommendation vector
            </p>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="pref-language" className="text-xs font-medium text-zinc-400">
              Preferred Language:
            </label>
            <select
              id="pref-language"
              value={user.preferredLanguage}
              onChange={(e) => onUpdatePreferences(user.favoriteGenres, e.target.value)}
              className="rounded-md border border-white/15 bg-[#070709] px-3 py-1.5 text-sm text-white focus:border-[#E50914] focus:outline-none"
            >
              {LANGUAGE_OPTIONS.map((lang) => (
                <option key={lang} value={lang}>
                  {lang}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {GENRE_OPTIONS.map((genre) => {
            const active = user.favoriteGenres.includes(genre);
            return (
              <button
                key={genre}
                type="button"
                onClick={() => handleGenreToggle(genre)}
                className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-[#E50914] text-white'
                    : 'border border-white/10 bg-[#070709] text-zinc-300 hover:text-white'
                }`}
              >
                {active && <Check className="h-3.5 w-3.5" />}
                {genre}
              </button>
            );
          })}
        </div>
      </section>

      {/* Ratings & Reactions History */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-semibold text-white">
          Your Ratings &amp; Feedback History
        </h2>

        {user.ratings.length === 0 ? (
          <div className="rounded-xl border border-white/10 bg-[#111116] p-8 text-center text-sm text-zinc-400">
            You haven&apos;t rated or liked any movies yet. Open any movie to leave a rating and refine your personalized feed.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-white/10 bg-[#111116]">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/10 text-xs text-zinc-400">
                <tr>
                  <th className="px-4 py-3 font-medium">Film</th>
                  <th className="px-4 py-3 font-medium">Year</th>
                  <th className="px-4 py-3 font-medium">Genres</th>
                  <th className="px-4 py-3 font-medium">Your Rating</th>
                  <th className="px-4 py-3 font-medium">Sentiment</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {user.ratings.map((item) => {
                  const thumb = (ARTWORK_ASSETS[item.artworkKey] ?? ARTWORK_ASSETS.classic).thumbnail;
                  return (
                    <tr key={item.movieId} className="hover:bg-white/[0.03] transition-colors">
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => onSelectMovie(item.movieId)}
                          className="flex items-center gap-3 font-medium text-white hover:text-[#F87171] text-left"
                        >
                          <img
                            src={thumb}
                            alt={`${item.title} thumbnail`}
                            referrerPolicy="no-referrer"
                            className="h-11 w-8 shrink-0 rounded object-cover border border-white/10"
                          />
                          <span>{item.title}</span>
                        </button>
                      </td>
                      <td className="px-4 py-3 font-mono text-zinc-400 tabular-nums">
                        {item.releaseYear}
                      </td>
                      <td className="px-4 py-3 text-zinc-400">{item.genres.join(' · ')}</td>
                      <td className="px-4 py-3 font-mono tabular-nums">
                        {item.score !== null ? (
                          <span className="inline-flex items-center gap-1 text-amber-400">
                            <Star className="h-3.5 w-3.5 fill-amber-400" />
                            {item.score}/5
                          </span>
                        ) : (
                          <span className="text-zinc-500">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {item.liked === 1 ? (
                          <span className="inline-flex items-center gap-1 text-emerald-400 text-xs font-medium">
                            <ThumbsUp className="h-3.5 w-3.5" />
                            Liked
                          </span>
                        ) : item.liked === -1 ? (
                          <span className="inline-flex items-center gap-1 text-red-400 text-xs font-medium">
                            <ThumbsDown className="h-3.5 w-3.5" />
                            Disliked
                          </span>
                        ) : (
                          <span className="text-zinc-500 text-xs">Neutral</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
