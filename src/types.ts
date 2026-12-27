export type ArtworkKey =
  | 'scifi'
  | 'noir'
  | 'epic'
  | 'animation'
  | 'classic'
  | 'horror'
  | 'crime'
  | 'romance'
  | 'cyberpunk'
  | 'western'
  | 'documentary';

export interface Movie {
  id: number;
  title: string;
  releaseYear: number;
  language: string;
  runtime: number;
  genres: string[];
  director: string;
  cast: string[];
  keywords: string[];
  overview: string;
  rating: number;
  popularity: number;
  isFeatured: boolean;
  isRecent: boolean;
  posterPalette: string;
  artworkKey: ArtworkKey;
  contentType?: 'Movie' | 'Web Series';
  userScore?: number | null;
  userLiked?: number; // -1, 0, 1
  inWatchlist?: boolean;
}

export interface RecommendationExplanation {
  sharedGenres: string[];
  sharedDirector: boolean;
  sharedCast: string[];
  sharedThemes: string[];
  summary: string;
}

export interface RecommendedMovie extends Movie {
  similarityScore: number; // 0 to 100
  explanation: RecommendationExplanation;
}

export interface GenreSummary {
  name: string;
  count: number;
  topMovieTitle: string;
  artworkKey: ArtworkKey;
}

export interface UserRatingItem {
  movieId: number;
  title: string;
  releaseYear: number;
  genres: string[];
  posterPalette: string;
  artworkKey: ArtworkKey;
  score: number | null;
  liked: number;
  updatedAt: string;
}

export interface UserProfile {
  id: number;
  username: string;
  email: string;
  createdAt: string;
  favoriteGenres: string[];
  preferredLanguage: string;
  watchlistIds: number[];
  ratings: UserRatingItem[];
}

export interface HomeDashboardData {
  featured: Movie[];
  trending: Movie[];
  topRated: Movie[];
  recentlyAdded: Movie[];
  bollywood: Movie[];
  webSeries: Movie[];
  popularGenres: GenreSummary[];
  personalized: RecommendedMovie[];
  personalizedBasis: string;
}

export interface FilterFacets {
  genres: string[];
  languages: string[];
  minYear: number;
  maxYear: number;
}

export interface MoviesSearchResponse {
  movies: Movie[];
  total: number;
  facets: FilterFacets;
}
