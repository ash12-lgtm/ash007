import type {
  HomeDashboardData,
  Movie,
  MoviesSearchResponse,
  RecommendedMovie,
  UserProfile,
} from '../types';

// Keep Bearer session token strictly in JS memory (never in localStorage/sessionStorage)
let authToken: string | null = null;

export function setAuthToken(token: string | null): void {
  authToken = token;
}

export function getAuthToken(): string | null {
  return authToken;
}

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (authToken) {
    headers.set('Authorization', `Bearer ${authToken}`);
  }

  const res = await fetch(url, { ...options, headers });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };

  if (!res.ok) {
    throw new Error(data.error || `Request failed with status ${res.status}`);
  }
  return data;
}

export const api = {
  register(payload: {
    username: string;
    email: string;
    password: string;
    favoriteGenres?: string[];
  }) {
    return request<{ token: string; user: UserProfile }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  login(payload: { identifier: string; password: string }) {
    return request<{ token: string; user: UserProfile }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  logout() {
    return request<{ ok: boolean }>('/api/auth/logout', { method: 'POST' });
  },

  getMe() {
    return request<{ user: UserProfile }>('/api/auth/me');
  },

  getHome(guestGenres: string[] = []) {
    const params = new URLSearchParams();
    if (guestGenres.length > 0) params.set('genres', guestGenres.join(','));
    const qs = params.toString();
    return request<HomeDashboardData>(`/api/home${qs ? `?${qs}` : ''}`);
  },

  searchMovies(filters: {
    q?: string;
    genre?: string;
    language?: string;
    type?: string;
    yearFrom?: number;
    yearTo?: number;
    minRating?: number;
    sort?: string;
  }) {
    const params = new URLSearchParams();
    if (filters.q) params.set('q', filters.q);
    if (filters.genre && filters.genre !== 'All') params.set('genre', filters.genre);
    if (filters.language && filters.language !== 'All') params.set('language', filters.language);
    if (filters.type && filters.type !== 'All') params.set('type', filters.type);
    if (filters.yearFrom) params.set('yearFrom', String(filters.yearFrom));
    if (filters.yearTo) params.set('yearTo', String(filters.yearTo));
    if (filters.minRating) params.set('minRating', String(filters.minRating));
    if (filters.sort) params.set('sort', filters.sort);
    const qs = params.toString();
    return request<MoviesSearchResponse>(`/api/movies${qs ? `?${qs}` : ''}`);
  },

  getRandomMovie(genre?: string, excludeId?: number) {
    const params = new URLSearchParams();
    if (genre && genre !== 'All') params.set('genre', genre);
    if (excludeId) params.set('excludeId', String(excludeId));
    const qs = params.toString();
    return request<{ movie: Movie }>(`/api/movies/random${qs ? `?${qs}` : ''}`);
  },

  getMovieDetails(id: number) {
    return request<{ movie: Movie; similar: RecommendedMovie[] }>(`/api/movies/${id}`);
  },

  getPersonalized(guestGenres: string[] = [], limit = 12) {
    const params = new URLSearchParams({ limit: String(limit) });
    if (guestGenres.length > 0) params.set('genres', guestGenres.join(','));
    return request<{ basis: string; recommendations: RecommendedMovie[] }>(
      `/api/recommendations/personalized?${params.toString()}`
    );
  },

  getWatchlist() {
    return request<{ movies: Movie[] }>('/api/watchlist');
  },

  toggleWatchlist(movieId: number) {
    return request<{ inWatchlist: boolean; user: UserProfile }>('/api/watchlist/toggle', {
      method: 'POST',
      body: JSON.stringify({ movieId }),
    });
  },

  rateMovie(payload: { movieId: number; score?: number | null; liked?: number }) {
    return request<{ score: number | null; liked: number; user: UserProfile }>('/api/ratings', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updatePreferences(payload: { favoriteGenres: string[]; preferredLanguage: string }) {
    return request<{ user: UserProfile }>('/api/preferences', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },
};
