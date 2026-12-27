import fs from 'fs';
import path from 'path';
import { DatabaseSync } from 'node:sqlite';
import type { Movie, UserProfile, UserRatingItem, ArtworkKey } from '../src/types.ts';
import { MOVIE_DATASET } from './dataset.ts';

const DB_DIR = path.resolve(process.cwd(), 'database');
const DB_PATH = path.join(DB_DIR, 'cinematch.db');

if (!fs.existsSync(DB_DIR)) {
  fs.mkdirSync(DB_DIR, { recursive: true });
}

export const db = new DatabaseSync(DB_PATH);

// Enable WAL mode and foreign key constraints for integrity
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

export function initializeDatabase(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS movies (
      id INTEGER PRIMARY KEY,
      title TEXT NOT NULL,
      release_year INTEGER NOT NULL,
      language TEXT NOT NULL,
      runtime INTEGER NOT NULL,
      genres_json TEXT NOT NULL,
      director TEXT NOT NULL,
      cast_json TEXT NOT NULL,
      keywords_json TEXT NOT NULL,
      overview TEXT NOT NULL,
      rating REAL NOT NULL,
      popularity REAL NOT NULL,
      is_featured INTEGER NOT NULL DEFAULT 0,
      is_recent INTEGER NOT NULL DEFAULT 0,
      poster_palette TEXT NOT NULL,
      artwork_key TEXT NOT NULL,
      content_type TEXT NOT NULL DEFAULT 'Movie',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS ratings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      movie_id INTEGER NOT NULL,
      score INTEGER,
      liked INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(user_id, movie_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (movie_id) REFERENCES movies(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS favorites (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      movie_id INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(user_id, movie_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (movie_id) REFERENCES movies(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS user_preferences (
      user_id INTEGER PRIMARY KEY,
      favorite_genres_json TEXT NOT NULL DEFAULT '[]',
      preferred_language TEXT NOT NULL DEFAULT 'All',
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  // Safely migrate existing database schema to include content_type
  try {
    db.exec("ALTER TABLE movies ADD COLUMN content_type TEXT NOT NULL DEFAULT 'Movie';");
  } catch {
    // Column already exists on initialized databases
  }

  // Seed or sync curated 386-title dataset (Movies + Bollywood + Web Series) idempotently
  const upsertMovie = db.prepare(`
    INSERT INTO movies (
      id, title, release_year, language, runtime, genres_json, director,
      cast_json, keywords_json, overview, rating, popularity,
      is_featured, is_recent, poster_palette, artwork_key, content_type
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      title = excluded.title,
      release_year = excluded.release_year,
      language = excluded.language,
      runtime = excluded.runtime,
      genres_json = excluded.genres_json,
      director = excluded.director,
      cast_json = excluded.cast_json,
      keywords_json = excluded.keywords_json,
      overview = excluded.overview,
      rating = excluded.rating,
      popularity = excluded.popularity,
      is_featured = excluded.is_featured,
      is_recent = excluded.is_recent,
      poster_palette = excluded.poster_palette,
      artwork_key = excluded.artwork_key,
      content_type = excluded.content_type
  `);

  function resolveArtworkKey(m: (typeof MOVIE_DATASET)[number]): ArtworkKey {
    if (m.isFeatured) return m.artworkKey;
    const kwText = m.keywords.join(' ').toLowerCase();
    const genres = new Set(m.genres);

    if (genres.has('Documentary')) return 'documentary';
    if (genres.has('Western') || kwText.includes('western') || kwText.includes('frontier')) return 'western';
    if (
      kwText.includes('cyberpunk') ||
      kwText.includes('artificial intelligence') ||
      kwText.includes('virtual reality') ||
      kwText.includes('cyborg') ||
      kwText.includes('hacker')
    ) {
      return 'cyberpunk';
    }
    if (genres.has('Horror')) return 'horror';
    if (genres.has('Animation')) return 'animation';
    if (genres.has('Sci-Fi')) return 'scifi';
    if (
      genres.has('Crime') &&
      (kwText.includes('mafia') ||
        kwText.includes('mob') ||
        kwText.includes('heist') ||
        kwText.includes('hitman') ||
        kwText.includes('cartel'))
    ) {
      return 'crime';
    }
    if (genres.has('Romance')) return 'romance';
    if (genres.has('Mystery') || genres.has('Thriller') || genres.has('Crime')) return 'noir';
    if (genres.has('Action') || genres.has('War') || genres.has('Adventure')) return 'epic';
    return 'classic';
  }

  db.exec('BEGIN;');
  try {
    for (const m of MOVIE_DATASET) {
      upsertMovie.run(
        m.id,
        m.title,
        m.releaseYear,
        m.language,
        m.runtime,
        JSON.stringify(m.genres),
        m.director,
        JSON.stringify(m.cast),
        JSON.stringify(m.keywords),
        m.overview,
        m.rating,
        m.popularity,
        m.isFeatured ? 1 : 0,
        m.isRecent ? 1 : 0,
        m.posterPalette,
        resolveArtworkKey(m),
        m.contentType ?? 'Movie'
      );
    }
    db.exec('COMMIT;');
  } catch (err) {
    db.exec('ROLLBACK;');
    throw err;
  }
}

interface RawMovieRow {
  id: number;
  title: string;
  release_year: number;
  language: string;
  runtime: number;
  genres_json: string;
  director: string;
  cast_json: string;
  keywords_json: string;
  overview: string;
  rating: number;
  popularity: number;
  is_featured: number;
  is_recent: number;
  poster_palette: string;
  artwork_key: string;
  content_type?: string;
}

export function mapMovieRow(row: RawMovieRow): Movie {
  return {
    id: Number(row.id),
    title: String(row.title),
    releaseYear: Number(row.release_year),
    language: String(row.language),
    runtime: Number(row.runtime),
    genres: JSON.parse(String(row.genres_json)) as string[],
    director: String(row.director),
    cast: JSON.parse(String(row.cast_json)) as string[],
    keywords: JSON.parse(String(row.keywords_json)) as string[],
    overview: String(row.overview),
    rating: Number(row.rating),
    popularity: Number(row.popularity),
    isFeatured: Number(row.is_featured) === 1,
    isRecent: Number(row.is_recent) === 1,
    posterPalette: String(row.poster_palette),
    artworkKey: String(row.artwork_key) as ArtworkKey,
    contentType: row.content_type === 'Web Series' ? 'Web Series' : 'Movie',
  };
}

export function getAllMoviesFromDb(): Movie[] {
  const rows = db
    .prepare('SELECT * FROM movies ORDER BY popularity DESC, rating DESC')
    .all() as unknown as RawMovieRow[];
  return rows.map(mapMovieRow);
}

export function getMovieByIdFromDb(id: number): Movie | null {
  const row = db
    .prepare('SELECT * FROM movies WHERE id = ?')
    .get(id) as unknown as RawMovieRow | undefined;
  return row ? mapMovieRow(row) : null;
}

export function enrichMoviesForUser(movies: Movie[], userId: number | null): Movie[] {
  if (!userId) {
    return movies;
  }

  const favRows = db
    .prepare('SELECT movie_id FROM favorites WHERE user_id = ?')
    .all(userId) as unknown as Array<{ movie_id: number }>;
  const favSet = new Set(favRows.map((r) => Number(r.movie_id)));

  const ratingRows = db
    .prepare('SELECT movie_id, score, liked FROM ratings WHERE user_id = ?')
    .all(userId) as unknown as Array<{ movie_id: number; score: number | null; liked: number }>;
  const ratingMap = new Map<number, { score: number | null; liked: number }>();
  for (const r of ratingRows) {
    ratingMap.set(Number(r.movie_id), {
      score: r.score !== null && r.score !== undefined ? Number(r.score) : null,
      liked: Number(r.liked),
    });
  }

  return movies.map((m) => {
    const ratingInfo = ratingMap.get(m.id);
    return {
      ...m,
      inWatchlist: favSet.has(m.id),
      userScore: ratingInfo ? ratingInfo.score : null,
      userLiked: ratingInfo ? ratingInfo.liked : 0,
    };
  });
}

export function getUserProfile(userId: number): UserProfile | null {
  const userRow = db
    .prepare('SELECT id, username, email, created_at FROM users WHERE id = ?')
    .get(userId) as unknown as
    | { id: number; username: string; email: string; created_at: string }
    | undefined;

  if (!userRow) return null;

  const prefRow = db
    .prepare('SELECT favorite_genres_json, preferred_language FROM user_preferences WHERE user_id = ?')
    .get(userId) as unknown as
    | { favorite_genres_json: string; preferred_language: string }
    | undefined;

  const favRows = db
    .prepare('SELECT movie_id FROM favorites WHERE user_id = ? ORDER BY created_at DESC')
    .all(userId) as unknown as Array<{ movie_id: number }>;

  const ratingRows = db
    .prepare(`
      SELECT r.movie_id, r.score, r.liked, r.updated_at,
             m.title, m.release_year, m.genres_json, m.poster_palette, m.artwork_key
      FROM ratings r
      JOIN movies m ON m.id = r.movie_id
      WHERE r.user_id = ?
      ORDER BY r.updated_at DESC
    `)
    .all(userId) as unknown as Array<{
    movie_id: number;
    score: number | null;
    liked: number;
    updated_at: string;
    title: string;
    release_year: number;
    genres_json: string;
    poster_palette: string;
    artwork_key: string;
  }>;

  const ratings: UserRatingItem[] = ratingRows.map((r) => ({
    movieId: Number(r.movie_id),
    title: String(r.title),
    releaseYear: Number(r.release_year),
    genres: JSON.parse(String(r.genres_json)) as string[],
    posterPalette: String(r.poster_palette),
    artworkKey: String(r.artwork_key) as ArtworkKey,
    score: r.score !== null && r.score !== undefined ? Number(r.score) : null,
    liked: Number(r.liked),
    updatedAt: String(r.updated_at),
  }));

  return {
    id: Number(userRow.id),
    username: String(userRow.username),
    email: String(userRow.email),
    createdAt: String(userRow.created_at),
    favoriteGenres: prefRow ? (JSON.parse(String(prefRow.favorite_genres_json)) as string[]) : [],
    preferredLanguage: prefRow ? String(prefRow.preferred_language) : 'All',
    watchlistIds: favRows.map((f) => Number(f.movie_id)),
    ratings,
  };
}
