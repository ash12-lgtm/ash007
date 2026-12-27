# CineMatch — AI-Powered Movie Recommendation System

CineMatch is a full-stack, cinematic movie discovery and recommendation platform powered by **Content-Based Filtering (TF-IDF Vectorization & Cosine Similarity)** and persistent **SQLite** user taste profiles.

---

## 1. Project Overview & College Submission Summary

### Problem Statement
Modern streaming catalogs contain thousands of films across languages, eras, and genres, making discovery overwhelming. Users often receive opaque recommendations without knowing *why* a film was suggested or how their explicit genre and rating feedback shapes results.

### Solution
CineMatch combines a dark, responsive streaming interface with a transparent, mathematically grounded **Content-Based Filtering** engine:
- **128-Film Curated Dataset**: Enriched with genres, directors, cast, thematic keywords, synopses, languages, release years, and dataset ratings/popularity.
- **Real TF-IDF & Cosine Similarity Engine**: Preprocesses movie metadata into weighted term vectors, computes smoothed TF-IDF weights, L2-normalizes every movie vector, and ranks the **Top 10 Most Similar Movies** with explicit match percentages and human-readable overlap explanations.
- **Personalized Taste Vector**: Combines a user's star ratings (1–5), likes/dislikes, and favourite genres saved in SQLite into a dynamic user profile vector.

---

## 2. Technology Stack

- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Lucide Icons
- **Backend**: Node.js + Express REST API (`server.ts`)
- **Database**: SQLite via built-in `node:sqlite` (`database/cinematch.db`)
- **Machine Learning Engine**: Custom Content-Based Filtering (`server/recommender.ts`) implementing Stopword Filtering, Weighted Feature Tokenization, Sublinear TF-IDF, L2 Normalization, and Cosine Similarity
- **Security**: Salted `crypto.scryptSync` password hashing, timing-safe comparison, parameterized SQL statements, and server-verified `Authorization: Bearer` sessions

---

## 3. System Architecture & Flowchart

### System Architecture
```text
┌────────────────────────────────────────────────────────────────────────────┐
│                        React + Tailwind Client (SPA)                       │
│  Home Dashboard  │  Discover & Filters  │  Genres  │  Watchlist │ Profile  │
└────────────────────────────────────┬───────────────────────────────────────┘
                                     │ REST JSON (/api/*)
┌────────────────────────────────────▼───────────────────────────────────────┐
│                         Express API Server (Port 3000)                     │
│  ┌────────────────────┐  ┌─────────────────────┐  ┌─────────────────────┐  │
│  │ Auth & Session     │  │ Catalog & Search    │  │ TF-IDF Recommender  │  │
│  │ (scrypt + Bearer)  │  │ Facet Filtering     │  │ Cosine Similarity   │  │
│  └─────────┬──────────┘  └──────────┬──────────┘  └──────────┬──────────┘  │
│            └────────────────────────┼────────────────────────┘             │
│                                     ▼                                      │
│                    SQLite Database (database/cinematch.db)                 │
│      [users] [sessions] [movies] [ratings] [favorites] [user_preferences]  │
└────────────────────────────────────────────────────────────────────────────┘
```

### Recommendation Engine Flowchart
```text
[Movie Dataset (128 Films)]
        │
        ▼
[1. Feature Engineering & Cleaning]
  • Lowercase, strip punctuation, filter stopwords
  • Weighted Tokens: Genres (x3), Director (x2), Cast (x2), Keywords (x2), Overview (x1)
        │
        ▼
[2. TF-IDF Vectorization]
  • TF(t,d)  = 1 + log(count(t, d))
  • IDF(t)   = log((1 + N) / (1 + df(t))) + 1
  • W(t,d)   = TF(t,d) * IDF(t)
  • L2-Normalize vector v_d so ||v_d|| = 1
        │
        ├──────────────────────────────────────┐
        ▼                                      ▼
[Item-to-Item Similarity]             [Personalized User Profile]
  • Target Movie Vector v_q             • Sum(v_liked * weight) - 0.45*Sum(v_disliked)
  • CosineSim = v_q · v_c               • Boost favorite genre TF-IDF terms
  • Sort descending -> Top 10           • CosineSim(v_user, v_candidate) + quality blend
        │                                      │
        └──────────────────┬───────────────────┘
                           ▼
      [Return Ranked Movies + Match % + Shared Feature Explanation]
```

---

## 4. SQLite Database Schema

The database is initialized automatically at `database/cinematch.db` on server startup:

1. **`users`**: `id`, `username`, `email`, `password_hash`, `created_at`
2. **`sessions`**: `token`, `user_id`, `expires_at`, `created_at`
3. **`movies`**: `id`, `title`, `release_year`, `language`, `runtime`, `genres_json`, `director`, `cast_json`, `keywords_json`, `overview`, `rating`, `popularity`, `is_featured`, `is_recent`, `poster_palette`, `artwork_key`
4. **`ratings`**: `id`, `user_id`, `movie_id`, `score` (1–5), `liked` (-1, 0, 1), `updated_at`
5. **`favorites`**: `id`, `user_id`, `movie_id`, `created_at` (Watchlist)
6. **`user_preferences`**: `user_id`, `favorite_genres_json`, `preferred_language`, `updated_at`

---

## 5. Setup & Installation Instructions

### Prerequisites
- Node.js `v22+` (includes native `node:sqlite`)
- npm

### Installation & Local Run
```bash
# 1. Install dependencies
npm install

# 2. Start full-stack Express + Vite dev server on port 3000
npm run dev

# 3. Type-check and production build
npm run lint
npm run build
npm start
```

Open `http://localhost:3000` in your browser.

---

## 6. Key API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Health check and loaded catalog size |
| `GET` | `/api/home` | Featured hero, trending, top 10, recent, genres, personalized feed |
| `GET` | `/api/movies` | Search (`q`) & filter by `genre`, `language`, `yearFrom`, `yearTo`, `minRating`, `sort` |
| `GET` | `/api/movies/random` | Random movie suggestion ("Surprise Me") |
| `GET` | `/api/movies/:id` | Full film metadata + Top 10 TF-IDF similar movies |
| `GET` | `/api/recommendations/similar/:id` | Top 10 content-based similar movies with explanations |
| `GET` | `/api/recommendations/personalized` | Personalized recommendations from user SQLite profile or guest genres |
| `POST` | `/api/auth/register` | Create user account with salted `scrypt` hash |
| `POST` | `/api/auth/login` | Authenticate user and issue session Bearer token |
| `POST` | `/api/watchlist/toggle` | Add/remove film from user watchlist |
| `POST` | `/api/ratings` | Save 1–5 star rating and like/dislike reaction |
| `PUT` | `/api/preferences` | Update favourite genres and preferred language |

---

## 7. Testing Instructions

1. **Home Dashboard**: Verify Featured Hero Spotlight cycles cleanly, **Surprise Me** opens a random film, and **Top 10 Highest Rated** displays numbered films `01`–`10`.
2. **Search & Multi-Facet Filter**: Open **Discover**, search `"Nolan"` or `"space"`, filter by `Sci-Fi`, `English`, `2010–2019`, and `8.0+`, then test an impossible query (e.g., `zzzzzz`) to verify empty-state recovery.
3. **TF-IDF Similarity Engine**: Click **Interstellar** and confirm Top 10 similar films include space/Nolan/Villeneuve titles (*Arrival*, *The Martian*, *Gravity*, *Inception*, *Blade Runner 2049*, *2001: A Space Odyssey*) with match percentages and shared-theme explanations.
4. **Authentication & Personalization**: Open **Profile**, register a new account, pick favourite genres, rate a movie 5 stars, add a film to **My Watchlist**, and verify **Recommended For You** updates dynamically and persists in `database/cinematch.db`.
