import { useCallback, useEffect, useState } from 'react';
import { DiscoverView } from './components/DiscoverView';
import { GenresView } from './components/GenresView';
import { HomeDashboard } from './components/HomeDashboard';
import { MovieDetailModal } from './components/MovieDetailModal';
import { Navbar, type NavTab } from './components/Navbar';
import { ProfileView } from './components/ProfileView';
import { Toast, type ToastMessage } from './components/Toast';
import { WatchlistView } from './components/WatchlistView';
import { api, setAuthToken } from './lib/api';
import type { HomeDashboardData, UserProfile } from './types';

interface NavState {
  tab: NavTab;
  genre: string;
  language: string;
  type: string;
  query: string;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [discoverGenre, setDiscoverGenre] = useState<string>('All');
  const [discoverLanguage, setDiscoverLanguage] = useState<string>('All');
  const [discoverType, setDiscoverType] = useState<string>('All');
  const [discoverQuery, setDiscoverQuery] = useState<string>('');
  const [navHistory, setNavHistory] = useState<NavState[]>([]);

  const [user, setUser] = useState<UserProfile | null>(null);
  const [guestGenres, setGuestGenres] = useState<string[]>(['Sci-Fi', 'Thriller']);

  const [homeData, setHomeData] = useState<HomeDashboardData | null>(null);
  const [homeLoading, setHomeLoading] = useState(true);

  const [selectedMovieId, setSelectedMovieId] = useState<number | null>(null);
  const [movieHistory, setMovieHistory] = useState<number[]>([]);
  const [surpriseLoading, setSurpriseLoading] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const snapshotCurrentNav = useCallback((): NavState => {
    return {
      tab: activeTab,
      genre: discoverGenre,
      language: discoverLanguage,
      type: discoverType,
      query: discoverQuery,
    };
  }, [activeTab, discoverGenre, discoverLanguage, discoverType, discoverQuery]);

  const navigateTo = useCallback(
    (next: NavState) => {
      const current = snapshotCurrentNav();
      const unchanged =
        current.tab === next.tab &&
        current.genre === next.genre &&
        current.language === next.language &&
        current.type === next.type &&
        current.query === next.query;
      if (!unchanged) {
        setNavHistory((prev) => [...prev.slice(-24), current]);
      }
      setActiveTab(next.tab);
      setDiscoverGenre(next.genre);
      setDiscoverLanguage(next.language);
      setDiscoverType(next.type);
      setDiscoverQuery(next.query);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [snapshotCurrentNav]
  );

  const handleBack = useCallback(() => {
    if (navHistory.length > 0) {
      const prev = navHistory[navHistory.length - 1];
      setNavHistory((h) => h.slice(0, -1));
      setActiveTab(prev.tab);
      setDiscoverGenre(prev.genre);
      setDiscoverLanguage(prev.language);
      setDiscoverType(prev.type);
      setDiscoverQuery(prev.query);
    } else {
      setActiveTab('home');
      setDiscoverGenre('All');
      setDiscoverLanguage('All');
      setDiscoverType('All');
      setDiscoverQuery('');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [navHistory]);

  const handleOpenMovie = useCallback(
    (nextId: number) => {
      if (selectedMovieId !== null && selectedMovieId !== nextId) {
        setMovieHistory((prev) => [...prev.slice(-19), selectedMovieId]);
      }
      setSelectedMovieId(nextId);
    },
    [selectedMovieId]
  );

  const handleCloseMovieModal = useCallback(() => {
    setSelectedMovieId(null);
    setMovieHistory([]);
  }, []);

  const handleMovieModalBack = useCallback(() => {
    if (movieHistory.length > 0) {
      const prevId = movieHistory[movieHistory.length - 1];
      setMovieHistory((h) => h.slice(0, -1));
      setSelectedMovieId(prevId);
    } else {
      setSelectedMovieId(null);
    }
  }, [movieHistory]);

  const showToast = useCallback((type: 'success' | 'error', text: string) => {
    setToast({ id: Date.now(), type, text });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  const loadHome = useCallback(async () => {
    setHomeLoading(true);
    try {
      const data = await api.getHome(user ? [] : guestGenres);
      setHomeData(data);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Unable to load dashboard.');
    } finally {
      setHomeLoading(false);
    }
  }, [user, guestGenres, showToast]);

  useEffect(() => {
    loadHome();
  }, [loadHome]);

  const handleLogin = async (identifier: string, password: string) => {
    const res = await api.login({ identifier, password });
    setAuthToken(res.token);
    setUser(res.user);
    showToast('success', `Welcome back, ${res.user.username}.`);
    setActiveTab('home');
  };

  const handleRegister = async (payload: {
    username: string;
    email: string;
    password: string;
    favoriteGenres: string[];
  }) => {
    const res = await api.register(payload);
    setAuthToken(res.token);
    setUser(res.user);
    showToast('success', `Account created for ${res.user.username}.`);
    setActiveTab('home');
  };

  const handleLogout = async () => {
    try {
      await api.logout();
    } finally {
      setAuthToken(null);
      setUser(null);
      showToast('success', 'Signed out.');
    }
  };

  const handleToggleWatchlist = async (movieId: number) => {
    if (!user) {
      handleCloseMovieModal();
      navigateTo({ tab: 'profile', genre: 'All', language: 'All', type: 'All', query: '' });
      showToast('error', 'Please sign in to save movies to your watchlist.');
      return;
    }

    try {
      const res = await api.toggleWatchlist(movieId);
      setUser(res.user);
      showToast(
        'success',
        res.inWatchlist ? 'Added to My Watchlist.' : 'Removed from My Watchlist.'
      );
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Watchlist update failed.');
    }
  };

  const handleRateMovie = async (movieId: number, score?: number | null, liked?: number) => {
    try {
      const res = await api.rateMovie({ movieId, score, liked });
      setUser(res.user);
      showToast('success', 'Preference saved to your taste profile.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Could not save rating.');
    }
  };

  const handleUpdatePreferences = async (favoriteGenres: string[], preferredLanguage: string) => {
    try {
      const res = await api.updatePreferences({ favoriteGenres, preferredLanguage });
      setUser(res.user);
      showToast('success', 'Taste preferences updated.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to update preferences.');
    }
  };

  const handleSurpriseMe = async (genre?: string) => {
    setSurpriseLoading(true);
    try {
      const res = await api.getRandomMovie(genre, selectedMovieId ?? undefined);
      handleOpenMovie(res.movie.id);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Unable to pick a random movie.');
    } finally {
      setSurpriseLoading(false);
    }
  };

  const handleExploreGenre = (genre: string) => {
    navigateTo({ tab: 'discover', genre, language: 'All', type: 'All', query: '' });
  };

  const handleExploreBollywood = () => {
    navigateTo({ tab: 'discover', genre: 'All', language: 'Hindi', type: 'Movie', query: '' });
  };

  const handleExploreWebSeries = () => {
    navigateTo({ tab: 'discover', genre: 'All', language: 'All', type: 'Web Series', query: '' });
  };

  const handleSearchSubmit = (query: string) => {
    navigateTo({ tab: 'discover', genre: 'All', language: 'All', type: 'All', query });
  };

  const handleSelectTab = (tab: NavTab) => {
    if (tab !== 'discover') {
      navigateTo({ tab, genre: 'All', language: 'All', type: 'All', query: '' });
    } else {
      navigateTo({
        tab,
        genre: discoverGenre,
        language: discoverLanguage,
        type: discoverType,
        query: discoverQuery,
      });
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#070709] text-[#F4F4F5]">
      <Navbar activeTab={activeTab} onSelectTab={handleSelectTab} user={user} />

      <main className="flex-1">
        {activeTab === 'home' && (
          <HomeDashboard
            data={homeData}
            loading={homeLoading}
            onSelectMovie={handleOpenMovie}
            onToggleWatchlist={handleToggleWatchlist}
            onSurpriseMe={() => handleSurpriseMe()}
            surpriseLoading={surpriseLoading}
            onExploreGenre={handleExploreGenre}
            onExploreBollywood={handleExploreBollywood}
            onExploreWebSeries={handleExploreWebSeries}
            onSearchSubmit={handleSearchSubmit}
            onOpenDiscover={() => handleSelectTab('discover')}
            onBack={navHistory.length > 0 ? handleBack : undefined}
          />
        )}

        {activeTab === 'discover' && (
          <DiscoverView
            initialGenre={discoverGenre}
            initialLanguage={discoverLanguage}
            initialContentType={discoverType}
            initialQuery={discoverQuery}
            onSelectMovie={handleOpenMovie}
            onToggleWatchlist={handleToggleWatchlist}
            onSurpriseMe={handleSurpriseMe}
            onBack={handleBack}
          />
        )}

        {activeTab === 'genres' && (
          <GenresView
            user={user}
            guestGenres={guestGenres}
            onChangeGuestGenres={setGuestGenres}
            onSaveUserGenres={handleUpdatePreferences}
            onSelectMovie={handleOpenMovie}
            onToggleWatchlist={handleToggleWatchlist}
            onBack={handleBack}
          />
        )}

        {activeTab === 'watchlist' && (
          <WatchlistView
            user={user}
            onSelectMovie={handleOpenMovie}
            onToggleWatchlist={handleToggleWatchlist}
            onOpenProfile={() => handleSelectTab('profile')}
            onOpenDiscover={() => handleSelectTab('discover')}
            onBack={handleBack}
          />
        )}

        {activeTab === 'profile' && (
          <ProfileView
            user={user}
            onLogin={handleLogin}
            onRegister={handleRegister}
            onLogout={handleLogout}
            onUpdatePreferences={handleUpdatePreferences}
            onSelectMovie={handleOpenMovie}
            onBack={handleBack}
          />
        )}
      </main>

      <footer className="border-t border-white/10 bg-[#070709] py-8 px-4 sm:px-8">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 text-xs text-zinc-500">
          <p>
            CineMatch · Content-Based Movie Recommendation System (TF-IDF &amp; Cosine Similarity)
          </p>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => handleSelectTab('home')}
              className="hover:text-zinc-300 transition-colors"
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => handleSelectTab('discover')}
              className="hover:text-zinc-300 transition-colors"
            >
              Discover
            </button>
            <button
              type="button"
              onClick={() => handleSelectTab('genres')}
              className="hover:text-zinc-300 transition-colors"
            >
              Genres
            </button>
            <button
              type="button"
              onClick={() => handleSelectTab('watchlist')}
              className="hover:text-zinc-300 transition-colors"
            >
              Watchlist
            </button>
          </div>
        </div>
      </footer>

      <MovieDetailModal
        movieId={selectedMovieId}
        user={user}
        onClose={handleCloseMovieModal}
        onBack={handleMovieModalBack}
        backLabel={movieHistory.length > 0 ? 'Previous Movie' : 'Back'}
        onSelectMovie={handleOpenMovie}
        onToggleWatchlist={handleToggleWatchlist}
        onRateMovie={handleRateMovie}
        onRequireAuth={() => {
          handleCloseMovieModal();
          navigateTo({ tab: 'profile', genre: 'All', language: 'All', type: 'All', query: '' });
          showToast('error', 'Sign in or register to rate movies and save favorites.');
        }}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
