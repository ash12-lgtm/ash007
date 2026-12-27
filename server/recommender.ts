import type { Movie, RecommendationExplanation, RecommendedMovie } from '../src/types.ts';

/**
 * Content-Based Filtering Engine using TF-IDF Vectorization & Cosine Similarity.
 *
 * Pipeline:
 * 1. Text Preprocessing: Normalize case, strip punctuation, remove common English stopwords,
 *    and construct weighted feature tokens from genres, director, cast, keywords, and overview.
 * 2. TF-IDF Weighting:
 *    - Sublinear TF: 1 + log(term_count)
 *    - Smooth IDF: log((1 + N) / (1 + doc_freq)) + 1
 *    - L2 Vector Normalization so cosine similarity = dot(v_a, v_b).
 * 3. Cosine Similarity & Explainability:
 *    - Rank candidates by dot product against target movie or user taste vector.
 *    - Extract exact overlapping genres, cast, director, and thematic keywords.
 */

const STOPWORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with',
  'by', 'from', 'as', 'is', 'was', 'are', 'were', 'be', 'been', 'being', 'have', 'has',
  'had', 'do', 'does', 'did', 'will', 'would', 'should', 'could', 'can', 'may', 'might',
  'that', 'this', 'these', 'those', 'it', 'its', 'he', 'she', 'they', 'them', 'his',
  'her', 'their', 'who', 'whom', 'which', 'what', 'when', 'where', 'why', 'how', 'into',
  'after', 'before', 'while', 'during', 'about', 'against', 'between', 'through',
  'over', 'under', 'up', 'down', 'out', 'off', 'only', 'own', 'same', 'so', 'than',
  'too', 'very', 'just', 'now', 'also', 'must', 'life', 'world', 'story', 'young',
  'man', 'woman', 'two', 'one', 'new', 'finds', 'find', 'set', 'sets', 'takes',
]);

interface SparseVector {
  weights: Map<string, number>;
}

interface IndexedMovie {
  movie: Movie;
  vector: SparseVector;
  themeTokens: Set<string>;
}

function normalizePhraseToken(prefix: string, raw: string): string {
  const clean = raw
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .trim()
    .replace(/\s+/g, '_');
  return `${prefix}:${clean}`;
}

function tokenizeOverview(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOPWORDS.has(w));
}

function buildFeatureTokens(movie: Movie): { tokens: string[]; themeTokens: Set<string> } {
  const tokens: string[] = [];
  const themeTokens = new Set<string>();

  // Weight genres heavily (x3) for structural category cohesion
  for (const genre of movie.genres) {
    const gToken = normalizePhraseToken('genre', genre);
    tokens.push(gToken, gToken, gToken);
  }

  // Weight director (x2)
  const dirToken = normalizePhraseToken('dir', movie.director);
  tokens.push(dirToken, dirToken);

  // Weight lead cast members (x2)
  for (const actor of movie.cast) {
    const actorToken = normalizePhraseToken('cast', actor);
    tokens.push(actorToken, actorToken);
  }

  // Weight curated thematic keywords (x2) and retain for human-readable explanations
  for (const kw of movie.keywords) {
    const cleanKw = kw.toLowerCase().trim();
    const kwToken = normalizePhraseToken('kw', cleanKw);
    tokens.push(kwToken, kwToken);
    themeTokens.add(cleanKw);
  }

  // Overview tokens (x1)
  const overviewWords = tokenizeOverview(movie.overview);
  for (const w of overviewWords) {
    tokens.push(`txt:${w}`);
  }

  return { tokens, themeTokens };
}

function dotProduct(a: Map<string, number>, b: Map<string, number>): number {
  let sum = 0;
  // Iterate over smaller map for speed
  const [smaller, larger] = a.size <= b.size ? [a, b] : [b, a];
  for (const [term, val] of smaller.entries()) {
    const other = larger.get(term);
    if (other !== undefined) {
      sum += val * other;
    }
  }
  return sum;
}

function normalizeVector(raw: Map<string, number>): Map<string, number> {
  let normSq = 0;
  for (const val of raw.values()) {
    normSq += val * val;
  }
  const norm = Math.sqrt(normSq);
  const out = new Map<string, number>();
  if (norm > 0) {
    for (const [term, val] of raw.entries()) {
      out.set(term, val / norm);
    }
  }
  return out;
}

export class TfidfRecommender {
  private index = new Map<number, IndexedMovie>();
  private idf = new Map<string, number>();
  private movies: Movie[] = [];

  constructor(movies: Movie[]) {
    this.fit(movies);
  }

  public fit(movies: Movie[]): void {
    this.movies = movies;
    this.index.clear();
    this.idf.clear();

    const N = movies.length;
    if (N === 0) return;

    const docTermCounts = new Map<number, { tf: Map<string, number>; themeTokens: Set<string> }>();
    const docFreq = new Map<string, number>();

    for (const movie of movies) {
      const { tokens, themeTokens } = buildFeatureTokens(movie);
      const tf = new Map<string, number>();
      const seenInDoc = new Set<string>();

      for (const token of tokens) {
        tf.set(token, (tf.get(token) ?? 0) + 1);
        if (!seenInDoc.has(token)) {
          seenInDoc.add(token);
          docFreq.set(token, (docFreq.get(token) ?? 0) + 1);
        }
      }

      docTermCounts.set(movie.id, { tf, themeTokens });
    }

    // Smooth IDF matching scikit-learn TfidfVectorizer(smooth_idf=True)
    for (const [term, df] of docFreq.entries()) {
      this.idf.set(term, Math.log((1 + N) / (1 + df)) + 1);
    }

    // Compute sublinear TF * IDF and L2-normalize
    for (const movie of movies) {
      const entry = docTermCounts.get(movie.id)!;
      const rawVec = new Map<string, number>();
      for (const [term, count] of entry.tf.entries()) {
        const sublinearTf = 1 + Math.log(count);
        const weight = sublinearTf * (this.idf.get(term) ?? 1);
        rawVec.set(term, weight);
      }

      this.index.set(movie.id, {
        movie,
        vector: { weights: normalizeVector(rawVec) },
        themeTokens: entry.themeTokens,
      });
    }
  }

  private buildPairExplanation(target: Movie, candidate: Movie, similarity: number): RecommendationExplanation {
    const sharedGenres = candidate.genres.filter((g) => target.genres.includes(g));
    const sharedDirector = candidate.director === target.director;
    const sharedCast = candidate.cast.filter((c) => target.cast.includes(c));

    const targetThemes = new Set(target.keywords.map((k) => k.toLowerCase()));
    const sharedThemes = candidate.keywords
      .filter((k) => targetThemes.has(k.toLowerCase()))
      .slice(0, 3);

    const parts: string[] = [];
    if (sharedDirector) {
      parts.push(`Same director (${candidate.director})`);
    }
    if (sharedCast.length > 0) {
      parts.push(`Shared cast (${sharedCast.slice(0, 2).join(', ')})`);
    }
    if (sharedGenres.length > 0) {
      parts.push(`Genres: ${sharedGenres.join(', ')}`);
    }
    if (sharedThemes.length > 0) {
      parts.push(`Themes: ${sharedThemes.join(', ')}`);
    }

    if (parts.length === 0) {
      parts.push(
        similarity >= 0.15
          ? `Similar narrative tone & thematic vocabulary to ${target.title}`
          : `Complementary ${candidate.genres[0] ?? 'cinema'} pick`
      );
    }

    return {
      sharedGenres,
      sharedDirector,
      sharedCast,
      sharedThemes,
      summary: parts.join(' · '),
    };
  }

  public getSimilarMovies(movieId: number, limit = 10): RecommendedMovie[] {
    const targetEntry = this.index.get(movieId);
    if (!targetEntry) return [];

    const scored: Array<{ movie: Movie; rawSim: number }> = [];

    for (const [candidateId, candidateEntry] of this.index.entries()) {
      if (candidateId === movieId) continue;
      const sim = dotProduct(targetEntry.vector.weights, candidateEntry.vector.weights);
      scored.push({ movie: candidateEntry.movie, rawSim: sim });
    }

    // Sort by cosine similarity descending, break ties with dataset rating
    scored.sort((a, b) => {
      if (Math.abs(b.rawSim - a.rawSim) > 0.0001) return b.rawSim - a.rawSim;
      return b.movie.rating - a.movie.rating;
    });

    const top = scored.slice(0, limit);
    const maxSim = top[0]?.rawSim ?? 1;

    return top.map(({ movie, rawSim }) => {
      // Scale cosine similarity into an intuitive 55–99% match confidence while preserving order
      const normalizedPct = maxSim > 0 ? Math.min(99, Math.max(52, Math.round(50 + (rawSim / Math.max(maxSim, 0.35)) * 48))) : 60;
      return {
        ...movie,
        similarityScore: normalizedPct,
        explanation: this.buildPairExplanation(targetEntry.movie, movie, rawSim),
      };
    });
  }

  public getPersonalizedRecommendations(options: {
    favoriteGenres: string[];
    preferredLanguage?: string;
    likedMovieIds: number[];
    ratedHighMovies: Array<{ movieId: number; score: number }>;
    dislikedMovieIds: number[];
    limit?: number;
  }): { recommendations: RecommendedMovie[]; basis: string } {
    const limit = options.limit ?? 12;
    const excludedIds = new Set<number>([
      ...options.likedMovieIds,
      ...options.ratedHighMovies.map((r) => r.movieId),
      ...options.dislikedMovieIds,
    ]);

    // Construct user taste TF-IDF vector
    const tasteRaw = new Map<string, number>();
    const positiveAnchorMovies: Movie[] = [];

    // 1. Add signals from movies user liked or rated >= 4
    const positiveWeights = new Map<number, number>();
    for (const id of options.likedMovieIds) {
      positiveWeights.set(id, (positiveWeights.get(id) ?? 0) + 1.0);
    }
    for (const r of options.ratedHighMovies) {
      if (r.score >= 4) {
        const weight = r.score === 5 ? 1.5 : 1.0;
        positiveWeights.set(r.movieId, Math.max(positiveWeights.get(r.movieId) ?? 0, weight));
      }
    }

    for (const [movieId, weight] of positiveWeights.entries()) {
      const entry = this.index.get(movieId);
      if (!entry) continue;
      positiveAnchorMovies.push(entry.movie);
      for (const [term, val] of entry.vector.weights.entries()) {
        tasteRaw.set(term, (tasteRaw.get(term) ?? 0) + val * weight);
      }
    }

    // 2. Subtract negative signals from disliked films
    for (const id of options.dislikedMovieIds) {
      const entry = this.index.get(id);
      if (!entry) continue;
      for (const [term, val] of entry.vector.weights.entries()) {
        tasteRaw.set(term, (tasteRaw.get(term) ?? 0) - val * 0.45);
      }
    }

    // 3. Inject favourite genre weights into taste vector
    for (const genre of options.favoriteGenres) {
      const gToken = normalizePhraseToken('genre', genre);
      const idfVal = this.idf.get(gToken) ?? 1.5;
      tasteRaw.set(gToken, (tasteRaw.get(gToken) ?? 0) + idfVal * 0.65);
    }

    // Keep positive entries only before normalizing
    for (const [term, val] of tasteRaw.entries()) {
      if (val <= 0) tasteRaw.delete(term);
    }

    const tasteVector = normalizeVector(tasteRaw);
    const hasPersonalSignal = tasteVector.size > 0;

    let basis = 'Popular & Top-Rated Cinema';
    if (positiveAnchorMovies.length > 0 && options.favoriteGenres.length > 0) {
      basis = `Based on ${positiveAnchorMovies
        .slice(0, 2)
        .map((m) => m.title)
        .join(' & ')} + ${options.favoriteGenres.slice(0, 3).join(', ')}`;
    } else if (positiveAnchorMovies.length > 0) {
      basis = `Inspired by your ratings for ${positiveAnchorMovies
        .slice(0, 3)
        .map((m) => m.title)
        .join(', ')}`;
    } else if (options.favoriteGenres.length > 0) {
      basis = `Curated for your favourite genres: ${options.favoriteGenres.join(', ')}`;
    }

    const scored: Array<{
      movie: Movie;
      finalScore: number;
      sim: number;
      anchor: Movie | null;
    }> = [];

    for (const [id, entry] of this.index.entries()) {
      if (excludedIds.has(id)) continue;

      const movie = entry.movie;
      const sim = hasPersonalSignal ? dotProduct(tasteVector, entry.vector.weights) : 0;

      // Blend TF-IDF Cosine Similarity with normalized film quality & language match
      const qualityBoost = (movie.rating / 10) * 0.14 + (movie.popularity / 100) * 0.08;
      const langBoost =
        options.preferredLanguage &&
        options.preferredLanguage !== 'All' &&
        movie.language === options.preferredLanguage
          ? 0.08
          : 0;

      const finalScore = hasPersonalSignal ? sim * 0.78 + qualityBoost + langBoost : qualityBoost * 4;

      // Find closest anchor movie for human-readable attribution
      let bestAnchor: Movie | null = null;
      let bestAnchorSim = 0;
      for (const anchor of positiveAnchorMovies) {
        const anchorVec = this.index.get(anchor.id)?.vector.weights;
        if (!anchorVec) continue;
        const aSim = dotProduct(anchorVec, entry.vector.weights);
        if (aSim > bestAnchorSim) {
          bestAnchorSim = aSim;
          bestAnchor = anchor;
        }
      }

      scored.push({ movie, finalScore, sim, anchor: bestAnchor });
    }

    scored.sort((a, b) => b.finalScore - a.finalScore);
    const top = scored.slice(0, limit);
    const maxScore = top[0]?.finalScore ?? 1;

    return {
      basis,
      recommendations: top.map(({ movie, finalScore, anchor }) => {
        const pct = maxScore > 0 ? Math.min(99, Math.max(60, Math.round(58 + (finalScore / maxScore) * 40))) : 80;

        let explanation: RecommendationExplanation;
        if (anchor) {
          const base = this.buildPairExplanation(anchor, movie, finalScore);
          explanation = {
            ...base,
            summary: `Similar to ${anchor.title} · ${base.summary}`,
          };
        } else {
          const matchedGenres = movie.genres.filter((g) => options.favoriteGenres.includes(g));
          explanation = {
            sharedGenres: matchedGenres,
            sharedDirector: false,
            sharedCast: [],
            sharedThemes: movie.keywords.slice(0, 3),
            summary:
              matchedGenres.length > 0
                ? `Matches ${matchedGenres.join(', ')} · Themes: ${movie.keywords.slice(0, 2).join(', ')}`
                : `Acclaimed ${movie.genres.join(' · ')} (${movie.rating.toFixed(1)} rating)`,
          };
        }

        return {
          ...movie,
          similarityScore: pct,
          explanation,
        };
      }),
    };
  }
}
