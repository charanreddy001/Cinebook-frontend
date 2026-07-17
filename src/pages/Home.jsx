import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";

export default function Home() {
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .getMovies()
      .then(setMovies)
      .catch((err) => setError(err.message || "Could not load movies."))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="page-container">
      <div style={styles.hero}>
        <h1 className="display" style={styles.heroTitle}>NOW SHOWING</h1>
        <p style={styles.heroSubtitle}>Pick a movie, pick your seats, done.</p>
      </div>

      {error && <div className="error-banner">{error}</div>}

      {loading && <p style={{ color: "var(--text-dim)" }}>Loading movies...</p>}

      {!loading && !error && movies.length === 0 && (
        <div style={styles.empty}>
          <p style={{ color: "var(--text-dim)" }}>
            No movies yet. An admin needs to add movies and shows first.
          </p>
        </div>
      )}

      <div style={styles.grid}>
        {movies.map((movie) => (
          <Link to={`/movies/${movie.id}`} key={movie.id} style={styles.cardLink}>
            <div className="movie-card" style={styles.card}>
              <div style={styles.poster}>
                <span className="display" style={styles.posterInitial}>
                  {movie.title?.charAt(0) || "?"}
                </span>
              </div>
              <div style={styles.cardBody}>
                <h3 style={styles.movieTitle}>{movie.title}</h3>
                <p style={styles.movieMeta}>{movie.genre}</p>
                <p style={styles.movieMeta}>{movie.durationMinutes} min · {movie.language}</p>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

const styles = {
  hero: { padding: "40px 0 32px" },
  heroTitle: { fontSize: 44, lineHeight: 1 },
  heroSubtitle: { color: "var(--text-dim)", marginTop: 8, fontSize: 15 },
  empty: {
    border: "1px dashed var(--line)",
    borderRadius: 12,
    padding: 40,
    textAlign: "center",
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))",
    gap: 20,
  },
  cardLink: { display: "block" },
  card: {
    background: "var(--surface)",
    border: "1px solid var(--line)",
    borderRadius: 12,
    overflow: "hidden",
    transition: "transform 0.15s ease, border-color 0.15s ease",
    cursor: "pointer",
  },
  poster: {
    aspectRatio: "2 / 3",
    background: "linear-gradient(160deg, #1D1C24, #0B0B0F)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  posterInitial: { fontSize: 64, color: "var(--line)" },
  cardBody: { padding: 14 },
  movieTitle: { fontSize: 15, marginBottom: 4 },
  movieMeta: { fontSize: 12, color: "var(--text-dim)" },
};
