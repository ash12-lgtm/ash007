import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import express from 'express';
import {
  db,
  enrichMoviesForUser,
  getAllMoviesFromDb,
  getMovieByIdFromDb,
  getUserProfile,
  initializeDatabase,
} from './server/db.ts';
import {
  createSession,
  hashPassword,
  optionalAuth,
  requireAuth,
  revokeSession,
  verifyPassword,
  type AuthenticatedRequest,
} from './server/auth.ts';
import { TfidfRecommender } from './server/recommender.ts';
import type { GenreSummary, Movie, RecommendedMovie } from './src/types.ts';

initializeDatabase();

const allMovies = getAllMoviesFromDb();
const recommender = new TfidfRecommender(allMovies);

function computeFacets(movies: Movie[]) {
  const genreSet = new Set<string>();
  const langSet = new Set<string>();
  let minYear = 2026;
  let maxYear = 1900;

  for (const m of movies) {
    for (const g of m.genres) genreSet.add(g);
    langSet.add(m.language);
    if (m.releaseYear < minYear) minYear = m.releaseYear;
    if (m.releaseYear > maxYear) maxYear = m.releaseYear;
  }

  return {
    genres: Array.from(genreSet).sort(),
    languages: Array.from(langSet).sort(),
    minYear,
    maxYear,
  };
}

function getUserRecommendationSignals(userId: number | undefined, guestGenres: string[]) {
  if (!userId) {
    return {
      favoriteGenres: guestGenres,
      preferredLanguage: 'All',
      likedMovieIds: [] as number[],
      ratedHighMovies: [] as Array<{ movieId: number; score: number }>,
      dislikedMovieIds: [] as number[],
    };
  }

  const prefRow = db
    .prepare('SELECT favorite_genres_json, preferred_language FROM user_preferences WHERE user_id = ?')
    .get(userId) as unknown as { favorite_genres_json: string; preferred_language: string } | undefined;

  const savedGenres = prefRow ? (JSON.parse(String(prefRow.favorite_genres_json)) as string[]) : [];
  const preferredLanguage = prefRow ? String(prefRow.preferred_language) : 'All';

  const ratingRows = db
    .prepare('SELECT movie_id, score, liked FROM ratings WHERE user_id = ?')
    .all(userId) as unknown as Array<{ movie_id: number; score: number | null; liked: number }>;

  const likedMovieIds: number[] = [];
  const ratedHighMovies: Array<{ movieId: number; score: number }> = [];
  const dislikedMovieIds: number[] = [];

  for (const r of ratingRows) {
    const movieId = Number(r.movie_id);
    const liked = Number(r.liked);
    const score = r.score !== null && r.score !== undefined ? Number(r.score) : null;

    if (liked === 1) likedMovieIds.push(movieId);
    if (liked === -1 || (score !== null && score <= 2)) dislikedMovieIds.push(movieId);
    if (score !== null && score >= 4) ratedHighMovies.push({ movieId, score });
  }

  return {
    favoriteGenres: savedGenres.length > 0 ? savedGenres : guestGenres,
    preferredLanguage,
    likedMovieIds,
    ratedHighMovies,
    dislikedMovieIds,
  };
}

function enrichRecommended(items: RecommendedMovie[], userId: number | undefined): RecommendedMovie[] {
  if (!userId) return items;
  const enriched = enrichMoviesForUser(items, userId);
  return items.map((item, idx) => ({
    ...enriched[idx],
    similarityScore: item.similarityScore,
    explanation: item.explanation,
  }));
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Health endpoint
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, moviesCount: allMovies.length });
  });

  // Auth routes
  app.post('/api/auth/register', (req, res) => {
    const rawUsername = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    const rawEmail = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const rawPassword = typeof req.body?.password === 'string' ? req.body.password : '';
    const favoriteGenres = Array.isArray(req.body?.favoriteGenres)
      ? req.body.favoriteGenres.filter((g: unknown): g is string => typeof g === 'string').slice(0, 8)
      : [];

    if (rawUsername.length < 2 || rawUsername.length > 32) {
      res.status(400).json({ error: 'Username must be between 2 and 32 characters.' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }
    if (rawPassword.length < 6 || rawPassword.length > 128) {
      res.status(400).json({ error: 'Password must be at least 6 characters.' });
      return;
    }

    const existing = db
      .prepare('SELECT id FROM users WHERE lower(email) = ? OR lower(username) = ?')
      .get(rawEmail, rawUsername.toLowerCase()) as unknown as { id: number } | undefined;

    if (existing) {
      res.status(409).json({ error: 'An account with that email or username already exists.' });
      return;
    }

    const passwordHash = hashPassword(rawPassword);
    const result = db
      .prepare('INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)')
      .run(rawUsername, rawEmail, passwordHash);

    const userId = Number(result.lastInsertRowid);
    db.prepare(
      'INSERT INTO user_preferences (user_id, favorite_genres_json, preferred_language) VALUES (?, ?, ?)'
    ).run(userId, JSON.stringify(favoriteGenres), 'All');

    const token = createSession(userId);
    const profile = getUserProfile(userId);
    res.status(201).json({ token, user: profile });
  });

  app.post('/api/auth/login', (req, res) => {
    const identifier = typeof req.body?.identifier === 'string' ? req.body.identifier.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!identifier || !password) {
      res.status(400).json({ error: 'Email/username and password are required.' });
      return;
    }

    const userRow = db
      .prepare('SELECT id, password_hash FROM users WHERE lower(email) = ? OR lower(username) = ?')
      .get(identifier, identifier) as unknown as { id: number; password_hash: string } | undefined;

    if (!userRow || !verifyPassword(password, String(userRow.password_hash))) {
      res.status(401).json({ error: 'Invalid credentials. Check your email/username and password.' });
      return;
    }

    const userId = Number(userRow.id);
    const token = createSession(userId);
    const profile = getUserProfile(userId);
    res.json({ token, user: profile });
  });

  app.post('/api/auth/logout', (req, res) => {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      revokeSession(authHeader.slice(7).trim());
    }
    res.json({ ok: true });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
    const profile = getUserProfile(req.userId!);
    if (!profile) {
      res.status(404).json({ error: 'User profile not found.' });
      return;
    }
    res.json({ user: profile });
  });

  // Home Dashboard payload
  app.get('/api/home', optionalAuth, (req: AuthenticatedRequest, res) => {
    const guestGenresRaw = typeof req.query.genres === 'string' ? req.query.genres : '';
    const guestGenres = guestGenresRaw
      ? guestGenresRaw
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      : [];

    const userId = req.userId;
    const enrichedAll = enrichMoviesForUser(allMovies, userId ?? null);

    const featured = enrichedAll.filter((m) => m.isFeatured).slice(0, 5);
    const trending = [...enrichedAll]
      .sort((a, b) => b.popularity - a.popularity || b.rating - a.rating)
      .slice(0, 12);
    const topRated = [...enrichedAll]
      .sort((a, b) => b.rating - a.rating || b.popularity - a.popularity)
      .slice(0, 10);
    const recentlyAdded = [...enrichedAll]
      .filter((m) => m.isRecent || m.releaseYear >= 2022)
      .sort((a, b) => b.releaseYear - a.releaseYear || b.popularity - a.popularity)
      .slice(0, 12);
    const bollywood = [...enrichedAll]
      .filter((m) => m.language === 'Hindi' && m.contentType !== 'Web Series')
      .sort((a, b) => b.popularity - a.popularity || b.rating - a.rating)
      .slice(0, 12);
    const webSeries = [...enrichedAll]
      .filter((m) => m.contentType === 'Web Series')
      .sort((a, b) => b.popularity - a.popularity || b.rating - a.rating)
      .slice(0, 12);

    const genreCountMap = new Map<string, { count: number; topMovie: Movie }>();
    for (const m of enrichedAll) {
      for (const g of m.genres) {
        const current = genreCountMap.get(g);
        if (!current) {
          genreCountMap.set(g, { count: 1, topMovie: m });
        } else {
          current.count += 1;
          if (m.popularity > current.topMovie.popularity) {
            current.topMovie = m;
          }
        }
      }
    }

    const popularGenres: GenreSummary[] = Array.from(genreCountMap.entries())
      .map(([name, info]) => ({
        name,
        count: info.count,
        topMovieTitle: info.topMovie.title,
        artworkKey: info.topMovie.artworkKey,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    const signals = getUserRecommendationSignals(userId, guestGenres);
    const { recommendations, basis } = recommender.getPersonalizedRecommendations({
      ...signals,
      limit: 10,
    });

    res.json({
      featured,
      trending,
      topRated,
      recentlyAdded,
      bollywood,
      webSeries,
      popularGenres,
      personalized: enrichRecommended(recommendations, userId),
      personalizedBasis: basis,
    });
  });

  // Search & Multi-Facet Filter endpoint
  app.get('/api/movies', optionalAuth, (req: AuthenticatedRequest, res) => {
    const rawQ = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
    const q = rawQ
      .replace(/\bdevgan\b/g, 'devgn')
      .replace(/\bemran\b/g, 'emraan')
      .replace(/\bshahrukh\b/g, 'shah rukh')
      .replace(/\bsrk\b/g, 'shah rukh khan');
    const genre = typeof req.query.genre === 'string' ? req.query.genre.trim() : 'All';
    const language = typeof req.query.language === 'string' ? req.query.language.trim() : 'All';
    const type = typeof req.query.type === 'string' ? req.query.type.trim() : 'All';
    const yearFrom = Number(req.query.yearFrom) || 1900;
    const yearTo = Number(req.query.yearTo) || 2030;
    const minRating = Number(req.query.minRating) || 0;
    const sort = typeof req.query.sort === 'string' ? req.query.sort : 'popularity';

    let filtered = allMovies.filter((m) => {
      if (q) {
        const haystack = [
          m.title,
          m.director,
          ...m.cast,
          ...m.genres,
          ...m.keywords,
          m.overview,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      if (genre !== 'All' && !m.genres.includes(genre)) return false;
      if (language !== 'All' && m.language !== language) return false;
      if (type !== 'All' && (m.contentType ?? 'Movie') !== type) return false;
      if (m.releaseYear < yearFrom || m.releaseYear > yearTo) return false;
      if (m.rating < minRating) return false;
      return true;
    });

    filtered = [...filtered].sort((a, b) => {
      switch (sort) {
        case 'rating':
          return b.rating - a.rating || b.popularity - a.popularity;
        case 'year_desc':
          return b.releaseYear - a.releaseYear || b.rating - a.rating;
        case 'year_asc':
          return a.releaseYear - b.releaseYear || b.rating - a.rating;
        case 'title':
          return a.title.localeCompare(b.title);
        default:
          return b.popularity - a.popularity || b.rating - a.rating;
      }
    });

    const enriched = enrichMoviesForUser(filtered, req.userId ?? null);
    res.json({
      movies: enriched,
      total: enriched.length,
      facets: computeFacets(allMovies),
    });
  });

  // Random movie suggestion ("Surprise Me")
  app.get('/api/movies/random', optionalAuth, (req: AuthenticatedRequest, res) => {
    const genre = typeof req.query.genre === 'string' ? req.query.genre.trim() : 'All';
    const excludeId = Number(req.query.excludeId) || 0;
    let pool = allMovies.filter((m) => (genre === 'All' ? true : m.genres.includes(genre)));
    if (pool.length > 1 && excludeId) {
      pool = pool.filter((m) => m.id !== excludeId);
    }
    if (pool.length === 0) pool = allMovies;

    const pick = pool[Math.floor(Math.random() * pool.length)];
    const [enriched] = enrichMoviesForUser([pick], req.userId ?? null);
    res.json({ movie: enriched });
  });

  // Movie detail + Top 10 TF-IDF Similar movies
  app.get('/api/movies/:id', optionalAuth, (req: AuthenticatedRequest, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid movie ID.' });
      return;
    }

    const movie = getMovieByIdFromDb(id);
    if (!movie) {
      res.status(404).json({ error: 'Movie not found.' });
      return;
    }

    const [enrichedMovie] = enrichMoviesForUser([movie], req.userId ?? null);
    const similar = enrichRecommended(recommender.getSimilarMovies(id, 10), req.userId);

    res.json({ movie: enrichedMovie, similar });
  });

  // Explicit TF-IDF similar movies endpoint
  app.get('/api/recommendations/similar/:id', optionalAuth, (req: AuthenticatedRequest, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid movie ID.' });
      return;
    }

    const movie = getMovieByIdFromDb(id);
    if (!movie) {
      res.status(404).json({ error: 'Movie not found.' });
      return;
    }

    const similar = enrichRecommended(recommender.getSimilarMovies(id, 10), req.userId);
    res.json({
      sourceMovie: { id: movie.id, title: movie.title },
      algorithm: 'TF-IDF Vectorization + L2-Normalized Cosine Similarity',
      recommendations: similar,
    });
  });

  // Personalized recommendations endpoint
  app.get('/api/recommendations/personalized', optionalAuth, (req: AuthenticatedRequest, res) => {
    const guestGenresRaw = typeof req.query.genres === 'string' ? req.query.genres : '';
    const guestGenres = guestGenresRaw
      ? guestGenresRaw
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      : [];

    const limit = Math.min(24, Math.max(4, Number(req.query.limit) || 12));
    const signals = getUserRecommendationSignals(req.userId, guestGenres);
    const { recommendations, basis } = recommender.getPersonalizedRecommendations({
      ...signals,
      limit,
    });

    res.json({
      basis,
      recommendations: enrichRecommended(recommendations, req.userId),
    });
  });

  // Watchlist / Favorites endpoints
  app.get('/api/watchlist', requireAuth, (req: AuthenticatedRequest, res) => {
    const rows = db
      .prepare(`
        SELECT m.*
        FROM favorites f
        JOIN movies m ON m.id = f.movie_id
        WHERE f.user_id = ?
        ORDER BY f.created_at DESC
      `)
      .all(req.userId!) as unknown as Parameters<typeof enrichMoviesForUser>[0];

    // Query raw rows cleanly via getAllMoviesFromDb filter to guarantee identical mapping
    const favIds = new Set(
      (
        db
          .prepare('SELECT movie_id FROM favorites WHERE user_id = ? ORDER BY created_at DESC')
          .all(req.userId!) as unknown as Array<{ movie_id: number }>
      ).map((r) => Number(r.movie_id))
    );

    const movieMap = new Map(allMovies.map((m) => [m.id, m]));
    const ordered: Movie[] = [];
    for (const id of favIds) {
      const m = movieMap.get(id);
      if (m) ordered.push(m);
    }

    void rows;
    res.json({ movies: enrichMoviesForUser(ordered, req.userId!) });
  });

  app.post('/api/watchlist/toggle', requireAuth, (req: AuthenticatedRequest, res) => {
    const movieId = Number(req.body?.movieId);
    if (!Number.isInteger(movieId) || !getMovieByIdFromDb(movieId)) {
      res.status(400).json({ error: 'Valid movieId is required.' });
      return;
    }

    const existing = db
      .prepare('SELECT id FROM favorites WHERE user_id = ? AND movie_id = ?')
      .get(req.userId!, movieId) as unknown as { id: number } | undefined;

    let inWatchlist = false;
    if (existing) {
      db.prepare('DELETE FROM favorites WHERE user_id = ? AND movie_id = ?').run(req.userId!, movieId);
      inWatchlist = false;
    } else {
      db.prepare('INSERT INTO favorites (user_id, movie_id) VALUES (?, ?)').run(req.userId!, movieId);
      inWatchlist = true;
    }

    const profile = getUserProfile(req.userId!);
    res.json({ inWatchlist, user: profile });
  });

  // Ratings & Like/Dislike endpoints
  app.post('/api/ratings', requireAuth, (req: AuthenticatedRequest, res) => {
    const movieId = Number(req.body?.movieId);
    if (!Number.isInteger(movieId) || !getMovieByIdFromDb(movieId)) {
      res.status(400).json({ error: 'Valid movieId is required.' });
      return;
    }

    const scoreRaw = req.body?.score;
    let score: number | null = null;
    if (scoreRaw !== null && scoreRaw !== undefined) {
      const parsed = Number(scoreRaw);
      if (!Number.isInteger(parsed) || parsed < 1 || parsed > 5) {
        res.status(400).json({ error: 'Score must be an integer between 1 and 5.' });
        return;
      }
      score = parsed;
    }

    const likedRaw = req.body?.liked;
    let liked = 0;
    if (likedRaw !== undefined && likedRaw !== null) {
      const parsedLiked = Number(likedRaw);
      if (![-1, 0, 1].includes(parsedLiked)) {
        res.status(400).json({ error: 'Liked must be -1, 0, or 1.' });
        return;
      }
      liked = parsedLiked;
    }

    const existing = db
      .prepare('SELECT id, score, liked FROM ratings WHERE user_id = ? AND movie_id = ?')
      .get(req.userId!, movieId) as unknown as { id: number; score: number | null; liked: number } | undefined;

    const finalScore = req.body?.score !== undefined ? score : existing?.score ?? null;
    const finalLiked = req.body?.liked !== undefined ? liked : existing?.liked ?? 0;

    if (finalScore === null && finalLiked === 0) {
      db.prepare('DELETE FROM ratings WHERE user_id = ? AND movie_id = ?').run(req.userId!, movieId);
    } else {
      db.prepare(`
        INSERT INTO ratings (user_id, movie_id, score, liked, updated_at)
        VALUES (?, ?, ?, ?, datetime('now'))
        ON CONFLICT(user_id, movie_id) DO UPDATE SET
          score = excluded.score,
          liked = excluded.liked,
          updated_at = datetime('now')
      `).run(req.userId!, movieId, finalScore, finalLiked);
    }

    const profile = getUserProfile(req.userId!);
    res.json({ score: finalScore, liked: finalLiked, user: profile });
  });

  // User Preferences (Favourite Genres & Language)
  app.put('/api/preferences', requireAuth, (req: AuthenticatedRequest, res) => {
    const favoriteGenres = Array.isArray(req.body?.favoriteGenres)
      ? Array.from(
          new Set(
            req.body.favoriteGenres
              .filter((g: unknown): g is string => typeof g === 'string' && g.trim().length > 0)
              .map((g: string) => g.trim())
          )
        ).slice(0, 10)
      : [];

    const preferredLanguage =
      typeof req.body?.preferredLanguage === 'string' && req.body.preferredLanguage.trim()
        ? req.body.preferredLanguage.trim()
        : 'All';

    db.prepare(`
      INSERT INTO user_preferences (user_id, favorite_genres_json, preferred_language, updated_at)
      VALUES (?, ?, ?, datetime('now'))
      ON CONFLICT(user_id) DO UPDATE SET
        favorite_genres_json = excluded.favorite_genres_json,
        preferred_language = excluded.preferred_language,
        updated_at = datetime('now')
    `).run(req.userId!, JSON.stringify(favoriteGenres), preferredLanguage);

    const profile = getUserProfile(req.userId!);
    res.json({ user: profile });
  });

  // Frontend serving: Vite middleware in development, static dist/ in production
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`CineMatch server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start CineMatch server:', err);
  process.exit(1);
});
