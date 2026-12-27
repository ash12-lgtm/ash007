import { useEffect, useState } from 'react';
import { RotateCcw, Search, Shuffle } from 'lucide-react';
import { api } from '../lib/api';
import type { FilterFacets, Movie } from '../types';
import { BackButton } from './BackButton';
import { MoviePoster } from './MoviePoster';

interface DiscoverViewProps {
  initialGenre?: string;
  initialLanguage?: string;
  initialContentType?: string;
  initialQuery?: string;
  onSelectMovie: (movieId: number) => void;
  onToggleWatchlist: (movieId: number) => void;
  onSurpriseMe: (genre?: string) => void;
  onBack: () => void;
}

const YEAR_RANGES = [
  { id: 'all', label: 'All Years', from: 1900, to: 2030 },
  { id: '2020s', label: '2020 – Present', from: 2020, to: 2030 },
  { id: '2010s', label: '2010 – 2019', from: 2010, to: 2019 },
  { id: '2000s', label: '2000 – 2009', from: 2000, to: 2009 },
  { id: '1990s', label: '1990 – 1999', from: 1990, to: 1999 },
  { id: 'classic', label: 'Before 1990', from: 1900, to: 1989 },
];

export function DiscoverView({
  initialGenre = 'All',
  initialLanguage = 'All',
  initialContentType = 'All',
  initialQuery = '',
  onSelectMovie,
  onToggleWatchlist,
  onSurpriseMe,
  onBack,
}: DiscoverViewProps) {
  const [query, setQuery] = useState(initialQuery);
  const [genre, setGenre] = useState(initialGenre);
  const [language, setLanguage] = useState(initialLanguage);
  const [contentType, setContentType] = useState(initialContentType);
  const [yearRangeId, setYearRangeId] = useState('all');
  const [minRating, setMinRating] = useState(0);
  const [sort, setSort] = useState('popularity');

  const [movies, setMovies] = useState<Movie[]>([]);
  const [facets, setFacets] = useState<FilterFacets>({
    genres: [],
    languages: [],
    minYear: 1954,
    maxYear: 2024,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setGenre(initialGenre);
  }, [initialGenre]);

  useEffect(() => {
    setLanguage(initialLanguage);
  }, [initialLanguage]);

  useEffect(() => {
    setContentType(initialContentType);
  }, [initialContentType]);

  useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    const timer = setTimeout(() => {
      const range = YEAR_RANGES.find((r) => r.id === yearRangeId) ?? YEAR_RANGES[0];
      setLoading(true);
      setError(null);

      api
        .searchMovies({
          q: query,
          genre,
          language,
          type: contentType,
          yearFrom: range.from,
          yearTo: range.to,
          minRating,
          sort,
        })
        .then((res) => {
          setMovies(res.movies);
          setFacets(res.facets);
        })
        .catch((err) => {
          setError(err instanceof Error ? err.message : 'Unable to search movies.');
        })
        .finally(() => setLoading(false));
    }, 150);

    return () => clearTimeout(timer);
  }, [query, genre, language, contentType, yearRangeId, minRating, sort]);

  const handleReset = () => {
    setQuery('');
    setGenre('All');
    setLanguage('All');
    setContentType('All');
    setYearRangeId('all');
    setMinRating(0);
    setSort('popularity');
  };

  const hasActiveFilters =
    query.trim() !== '' ||
    genre !== 'All' ||
    language !== 'All' ||
    contentType !== 'All' ||
    yearRangeId !== 'all' ||
    minRating > 0;

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-8 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-6">
        <div className="space-y-3">
          <BackButton onClick={onBack} />
          <div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
              Discover Movies
            </h1>
            <p className="mt-1.5 text-sm text-zinc-400">
              Search across {facets.genres.length || 16} genres, multiple languages, directors, cast, and release eras
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onSurpriseMe(genre)}
          className="inline-flex items-center gap-2 rounded-md border border-white/15 bg-[#14141A] px-4 py-2.5 text-sm font-medium text-white hover:border-[#E50914] transition-colors whitespace-nowrap shrink-0"
        >
          <Shuffle className="h-4 w-4 text-[#E50914]" />
          Surprise Me{genre !== 'All' ? ` (${genre})` : ''}
        </button>
      </div>

      {/* Search & Multi-Facet Filter Bar */}
      <div className="rounded-xl border border-white/10 bg-[#111116] p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
          {/* Search Input */}
          <div className="lg:col-span-4 relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search title, director, actor, or theme..."
              aria-label="Search movies"
              className="w-full rounded-md border border-white/10 bg-[#070709] py-2.5 pl-10 pr-3 text-sm text-white placeholder:text-zinc-500 focus:border-[#E50914] focus:outline-none"
            />
          </div>

          {/* Genre Filter */}
          <div className="lg:col-span-2">
            <select
              value={genre}
              onChange={(e) => setGenre(e.target.value)}
              aria-label="Filter by genre"
              className="w-full rounded-md border border-white/10 bg-[#070709] px-3 py-2.5 text-sm text-white focus:border-[#E50914] focus:outline-none"
            >
              <option value="All">All Genres</option>
              {facets.genres.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>

          {/* Language Filter */}
          <div className="lg:col-span-2">
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              aria-label="Filter by language"
              className="w-full rounded-md border border-white/10 bg-[#070709] px-3 py-2.5 text-sm text-white focus:border-[#E50914] focus:outline-none"
            >
              <option value="All">All Languages</option>
              {facets.languages.map((lang) => (
                <option key={lang} value={lang}>
                  {lang}
                </option>
              ))}
            </select>
          </div>

          {/* Release Year Range */}
          <div className="lg:col-span-2">
            <select
              value={yearRangeId}
              onChange={(e) => setYearRangeId(e.target.value)}
              aria-label="Filter by release year"
              className="w-full rounded-md border border-white/10 bg-[#070709] px-3 py-2.5 text-sm text-white focus:border-[#E50914] focus:outline-none"
            >
              {YEAR_RANGES.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>

          {/* Sort */}
          <div className="lg:col-span-2">
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              aria-label="Sort results"
              className="w-full rounded-md border border-white/10 bg-[#070709] px-3 py-2.5 text-sm text-white focus:border-[#E50914] focus:outline-none"
            >
              <option value="popularity">Sort: Popularity</option>
              <option value="rating">Sort: Highest Rated</option>
              <option value="year_desc">Sort: Newest First</option>
              <option value="year_asc">Sort: Oldest First</option>
              <option value="title">Sort: Title A–Z</option>
            </select>
          </div>
        </div>

        {/* Format + Minimum Rating Segmented Buttons + Result Counter */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-zinc-400 mr-1">Format:</span>
              {(['All', 'Movie', 'Web Series'] as const).map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => setContentType(fmt)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    contentType === fmt
                      ? 'bg-[#E50914] text-white'
                      : 'bg-[#070709] text-zinc-300 border border-white/10 hover:text-white'
                  }`}
                >
                  {fmt === 'All' ? 'All Formats' : fmt === 'Movie' ? 'Movies' : 'Web Series'}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-zinc-400 mr-1">Minimum Rating:</span>
              {[0, 7.5, 8.0, 8.5].map((score) => (
                <button
                  key={score}
                  type="button"
                  onClick={() => setMinRating(score)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    minRating === score
                      ? 'bg-[#E50914] text-white'
                      : 'bg-[#070709] text-zinc-300 border border-white/10 hover:text-white'
                  }`}
                >
                  {score === 0 ? 'Any Rating' : `${score.toFixed(1)}+`}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs text-zinc-400 tabular-nums">
            <span>{loading ? 'Searching...' : `${movies.length} titles found`}</span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1 text-[#F87171] hover:text-white font-medium"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Popular Bollywood Stars Quick Filter */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/10">
          <span className="text-xs font-medium text-zinc-400 mr-1">Popular Stars:</span>
          {[
            'Shah Rukh Khan',
            'Salman Khan',
            'Ajay Devgn',
            'Akshay Kumar',
            'Emraan Hashmi',
          ].map((star) => {
            const active = query.trim().toLowerCase() === star.toLowerCase();
            return (
              <button
                key={star}
                type="button"
                onClick={() => setQuery(active ? '' : star)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#E50914] text-white'
                    : 'bg-[#070709] text-zinc-300 border border-white/10 hover:text-white'
                }`}
              >
                {star}
              </button>
            );
          })}
        </div>
      </div>

      {/* Results Grid / Error / Empty States */}
      {error ? (
        <div className="rounded-xl border border-red-500/30 bg-red-950/25 p-6 text-sm text-red-200">
          {error}
        </div>
      ) : loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5">
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="aspect-[3/4] animate-pulse rounded-lg bg-[#111116]" />
          ))}
        </div>
      ) : movies.length === 0 ? (
        <div className="rounded-xl border border-white/10 bg-[#111116] px-6 py-16 text-center space-y-4">
          <h2 className="font-display text-xl font-semibold text-white">
            No films matched your filters
          </h2>
          <p className="mx-auto max-w-md text-sm text-zinc-400">
            Try clearing your search query, lowering the minimum rating threshold, or letting the engine pick a surprise film for you.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={handleReset}
              className="rounded-md bg-[#E50914] px-4 py-2 text-sm font-semibold text-white hover:bg-[#f41824] transition-colors"
            >
              Reset All Filters
            </button>
            <button
              type="button"
              onClick={() => onSurpriseMe('All')}
              className="rounded-md border border-white/15 bg-[#070709] px-4 py-2 text-sm font-medium text-zinc-200 hover:text-white"
            >
              Surprise Me
            </button>
          </div>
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
