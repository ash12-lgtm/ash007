import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowRight, Search, Star, X } from 'lucide-react';
import { api } from '../lib/api';
import { ARTWORK_ASSETS } from '../lib/artwork';
import type { HomeDashboardData, Movie } from '../types';
import { BackButton } from './BackButton';
import { HeroSpotlight } from './HeroSpotlight';
import { MoviePoster } from './MoviePoster';

interface HomeDashboardProps {
  data: HomeDashboardData | null;
  loading: boolean;
  onSelectMovie: (movieId: number) => void;
  onToggleWatchlist: (movieId: number) => void;
  onSurpriseMe: () => void;
  surpriseLoading: boolean;
  onExploreGenre: (genre: string) => void;
  onExploreBollywood: () => void;
  onExploreWebSeries: () => void;
  onSearchSubmit: (query: string) => void;
  onOpenDiscover: () => void;
  onBack?: () => void;
}

export function HomeDashboard({
  data,
  loading,
  onSelectMovie,
  onToggleWatchlist,
  onSurpriseMe,
  surpriseLoading,
  onExploreGenre,
  onExploreBollywood,
  onExploreWebSeries,
  onSearchSubmit,
  onOpenDiscover,
  onBack,
}: HomeDashboardProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [liveResults, setLiveResults] = useState<Movie[]>([]);
  const [searching, setSearching] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const trimmed = searchTerm.trim();
    if (!trimmed) {
      setLiveResults([]);
      setSearching(false);
      return;
    }

    const timer = setTimeout(() => {
      setSearching(true);
      api
        .searchMovies({ q: trimmed, sort: 'popularity' })
        .then((res) => {
          setLiveResults(res.movies.slice(0, 6));
          setDropdownOpen(true);
        })
        .catch(() => setLiveResults([]))
        .finally(() => setSearching(false));
    }, 150);

    return () => clearTimeout(timer);
  }, [searchTerm]);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = searchTerm.trim();
    if (!trimmed) return;
    setDropdownOpen(false);
    onSearchSubmit(trimmed);
  };

  if (loading && !data) {
    return (
      <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-8 space-y-10">
        <div className="h-[460px] w-full animate-pulse rounded-xl bg-[#111116]" />
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="aspect-[3/4] animate-pulse rounded-lg bg-[#111116]" />
          ))}
        </div>
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="pb-16">
      {onBack && (
        <div className="mx-auto max-w-[1440px] px-4 pt-4 pb-2 sm:px-8">
          <BackButton onClick={onBack} />
        </div>
      )}

      <HeroSpotlight
        featured={data.featured}
        onSelectMovie={onSelectMovie}
        onToggleWatchlist={onToggleWatchlist}
        onSurpriseMe={onSurpriseMe}
        surpriseLoading={surpriseLoading}
      />

      <div className="mx-auto max-w-[1440px] px-4 sm:px-8 space-y-14 pt-8">
        {/* Quick Movie Search Bar */}
        <section aria-label="Quick movie search" className="relative z-30" ref={searchBoxRef}>
          <form
            onSubmit={handleSubmit}
            className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 rounded-xl border border-white/10 bg-[#111116] p-3 sm:p-4"
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
              <input
                type="search"
                value={searchTerm}
                onFocus={() => {
                  if (searchTerm.trim()) setDropdownOpen(true);
                }}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search any movie, Bollywood hit, web series, director, actor, or theme..."
                aria-label="Search movies and web series from home"
                className="w-full rounded-md border border-white/10 bg-[#070709] py-2.5 pl-10 pr-9 text-sm text-white placeholder:text-zinc-500 focus:border-[#E50914] focus:outline-none"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchTerm('');
                    setLiveResults([]);
                    setDropdownOpen(false);
                  }}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 rounded-md bg-[#E50914] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#f41824] transition-colors whitespace-nowrap shrink-0"
            >
              <Search className="h-4 w-4" />
              Search Catalog
            </button>
          </form>

          {/* Instant Live Search Results Dropdown */}
          {dropdownOpen && searchTerm.trim() !== '' && (
            <div className="absolute left-0 right-0 mt-2 overflow-hidden rounded-xl border border-white/15 bg-[#111116] shadow-2xl">
              {searching ? (
                <div className="px-4 py-5 text-sm text-zinc-400">Searching movies...</div>
              ) : liveResults.length === 0 ? (
                <div className="px-4 py-5 text-sm text-zinc-400">
                  No direct matches for &ldquo;{searchTerm}&rdquo;. Press Enter to explore full filters.
                </div>
              ) : (
                <div>
                  <div className="divide-y divide-white/10">
                    {liveResults.map((movie) => {
                      const thumb = (ARTWORK_ASSETS[movie.artworkKey] ?? ARTWORK_ASSETS.classic).thumbnail;
                      return (
                        <button
                          key={movie.id}
                          type="button"
                          onClick={() => {
                            setDropdownOpen(false);
                            onSelectMovie(movie.id);
                          }}
                          className="flex w-full items-center gap-3.5 px-4 py-3 text-left hover:bg-white/[0.04] transition-colors"
                        >
                          <img
                            src={thumb}
                            alt={`${movie.title} thumbnail`}
                            referrerPolicy="no-referrer"
                            className="h-14 w-10 shrink-0 rounded object-cover border border-white/10"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="font-display text-sm font-semibold text-white truncate">
                              {movie.title}
                            </p>
                            <p className="mt-0.5 text-xs text-zinc-400 truncate tabular-nums">
                              {movie.releaseYear} · {movie.contentType === 'Web Series' ? 'Web Series' : movie.language} · {movie.director} · {movie.genres.join(', ')}
                            </p>
                          </div>
                          <span className="inline-flex items-center gap-1 font-mono text-xs text-amber-400 tabular-nums shrink-0">
                            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                            {movie.rating.toFixed(1)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setDropdownOpen(false);
                      onSearchSubmit(searchTerm.trim());
                    }}
                    className="flex w-full items-center justify-between border-t border-white/10 bg-[#0D0D11] px-4 py-2.5 text-xs font-medium text-[#F87171] hover:text-white transition-colors"
                  >
                    <span>See all results for &ldquo;{searchTerm.trim()}&rdquo; in Discover</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
          )}
        </section>

        {/* Personalized Recommendations Row */}
        <section aria-labelledby="heading-personalized">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 id="heading-personalized" className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-white">
                Recommended For You
              </h2>
              <p className="mt-1 text-sm text-zinc-400">
                {data.personalizedBasis}
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenDiscover}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-300 hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Browse full catalog
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5">
            {data.personalized.slice(0, 10).map((movie) => (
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

        {/* Bollywood Movies Section */}
        {data.bollywood && data.bollywood.length > 0 && (
          <section aria-labelledby="heading-bollywood">
            <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 id="heading-bollywood" className="font-display text-2xl font-semibold tracking-tight text-white">
                  Bollywood Movies
                </h2>
                <p className="mt-1 text-sm text-zinc-400">
                  Acclaimed Hindi cinema classics, blockbusters, thrillers, romances, and modern hits
                </p>
                <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-400">
                  <span className="text-zinc-500">Filmographies:</span>
                  {[
                    'Shah Rukh Khan',
                    'Salman Khan',
                    'Ajay Devgn',
                    'Akshay Kumar',
                    'Emraan Hashmi',
                  ].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => onSearchSubmit(star)}
                      className="text-zinc-300 hover:text-[#F87171] underline decoration-white/20 underline-offset-4 transition-colors"
                    >
                      {star}
                    </button>
                  ))}
                </div>
              </div>
              <button
                type="button"
                onClick={onExploreBollywood}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-300 hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                View all Bollywood
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-5">
              {data.bollywood.slice(0, 12).map((movie) => (
                <MoviePoster
                  key={movie.id}
                  movie={movie}
                  onSelect={onSelectMovie}
                  onToggleWatchlist={onToggleWatchlist}
                />
              ))}
            </div>
          </section>
        )}

        {/* Bollywood & Indian Web Series Section */}
        {data.webSeries && data.webSeries.length > 0 && (
          <section aria-labelledby="heading-web-series">
            <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 id="heading-web-series" className="font-display text-2xl font-semibold tracking-tight text-white">
                  Bollywood &amp; Indian Web Series
                </h2>
                <p className="mt-1 text-sm text-zinc-400">
                  Binge-worthy crime thrillers, campus dramas, spy sagas, and slice-of-life series
                </p>
              </div>
              <button
                type="button"
                onClick={onExploreWebSeries}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-300 hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                View all Web Series
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-5">
              {data.webSeries.slice(0, 12).map((series) => (
                <MoviePoster
                  key={series.id}
                  movie={series}
                  onSelect={onSelectMovie}
                  onToggleWatchlist={onToggleWatchlist}
                />
              ))}
            </div>
          </section>
        )}

        {/* Trending Now */}
        <section aria-labelledby="heading-trending">
          <div className="mb-5 flex items-end justify-between gap-4">
            <div>
              <h2 id="heading-trending" className="font-display text-2xl font-semibold tracking-tight text-white">
                Trending Now
              </h2>
              <p className="mt-1 text-sm text-zinc-400">
                High-momentum cinema across global audiences
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-5">
            {data.trending.slice(0, 6).map((movie) => (
              <MoviePoster
                key={movie.id}
                movie={movie}
                onSelect={onSelectMovie}
                onToggleWatchlist={onToggleWatchlist}
              />
            ))}
          </div>
        </section>

        {/* Top 10 Highest Rated */}
        <section aria-labelledby="heading-top-rated">
          <div className="mb-5 flex items-end justify-between gap-4">
            <div>
              <h2 id="heading-top-rated" className="font-display text-2xl font-semibold tracking-tight text-white">
                Top 10 Highest Rated
              </h2>
              <p className="mt-1 text-sm text-zinc-400">
                Critically acclaimed landmark films ranked by dataset score
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5">
            {data.topRated.map((movie, idx) => (
              <MoviePoster
                key={movie.id}
                movie={movie}
                rankIndex={idx + 1}
                onSelect={onSelectMovie}
                onToggleWatchlist={onToggleWatchlist}
              />
            ))}
          </div>
        </section>

        {/* Recently Added */}
        <section aria-labelledby="heading-recent">
          <div className="mb-5 flex items-end justify-between gap-4">
            <div>
              <h2 id="heading-recent" className="font-display text-2xl font-semibold tracking-tight text-white">
                Recently Added
              </h2>
              <p className="mt-1 text-sm text-zinc-400">
                Modern cinema highlights from recent release years
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-5">
            {data.recentlyAdded.slice(0, 6).map((movie) => (
              <MoviePoster
                key={movie.id}
                movie={movie}
                onSelect={onSelectMovie}
                onToggleWatchlist={onToggleWatchlist}
              />
            ))}
          </div>
        </section>

        {/* Popular Genres */}
        <section aria-labelledby="heading-genres">
          <div className="mb-5">
            <h2 id="heading-genres" className="font-display text-2xl font-semibold tracking-tight text-white">
              Popular Genres
            </h2>
            <p className="mt-1 text-sm text-zinc-400">
              Jump directly into a curated genre collection
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
            {data.popularGenres.map((genre) => {
              const thumb = (ARTWORK_ASSETS[genre.artworkKey] ?? ARTWORK_ASSETS.classic).thumbnail;
              return (
                <button
                  key={genre.name}
                  type="button"
                  onClick={() => onExploreGenre(genre.name)}
                  className="group flex items-center gap-3 rounded-lg border border-white/10 bg-[#111116] p-3 text-left transition-colors hover:border-[#E50914]/70 hover:bg-[#16161d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914]"
                >
                  <div className="h-14 w-10 shrink-0 overflow-hidden rounded bg-[#070709] border border-white/10">
                    <img
                      src={thumb}
                      alt={`${genre.name} genre thumbnail`}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover opacity-85 group-hover:scale-105 transition-transform duration-200"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-1">
                      <span className="font-display text-base font-semibold text-white group-hover:text-[#F87171] transition-colors truncate">
                        {genre.name}
                      </span>
                    </div>
                    <p className="mt-0.5 font-mono text-[11px] text-zinc-400 tabular-nums">
                      {genre.count} films
                    </p>
                    <p className="mt-0.5 text-xs text-zinc-500 truncate">
                      {genre.topMovieTitle}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
