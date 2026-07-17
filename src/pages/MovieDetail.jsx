import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { api } from "../api/client";
import { useAuth } from "../context/AuthContext";

function formatDateTime(iso) {
  const d = new Date(iso);
  return d.toLocaleString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function MovieDetail() {
  const { movieId } = useParams();
  const { token } = useAuth();
  const navigate = useNavigate();

  const [movie, setMovie] = useState(null);
  const [shows, setShows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([api.getMovies(), api.getShows()])
      .then(([movies, allShows]) => {
        const found = movies.find((m) => String(m.id) === String(movieId));
        setMovie(found || null);
        setShows(allShows.filter((s) => String(s.movie?.id) === String(movieId)));
      })
      .catch((err) => setError(err.message || "Could not load showtimes."))
      .finally(() => setLoading(false));
  }, [movieId]);

  function handleSelectShow(showId) {
    if (!token) {
      navigate("/login");
      return;
    }
    navigate(`/shows/${showId}/seats`);
  }

  if (loading) return <div className="page-container"><p style={{ color: "var(--text-dim)" }}>Loading...</p></div>;
  if (error) return <div className="page-container"><div className="error-banner">{error}</div></div>;
  if (!movie) return <div className="page-container"><p style={{ color: "var(--text-dim)" }}>Movie not found.</p></div>;

  return (
    <div className="page-container">
      <Link to="/" style={styles.back}>&larr; Back to movies</Link>

      <div style={styles.header}>
        <h1 className="display" style={styles.title}>{movie.title.toUpperCase()}</h1>
        <p style={styles.meta}>{movie.genre} · {movie.durationMinutes} min · {movie.language}</p>
      </div>

      <h2 style={styles.sectionTitle}>Showtimes</h2>

      {shows.length === 0 ? (
        <p style={{ color: "var(--text-dim)" }}>No shows scheduled for this movie yet.</p>
      ) : (
        <div style={styles.showList}>
          {shows.map((show) => (
            <button
              key={show.id}
              onClick={() => handleSelectShow(show.id)}
              style={styles.showCard}
            >
              <div>
                <div style={styles.showScreen}>{show.screen?.name} · {show.screen?.theatre?.name}</div>
                <div style={styles.showTime}>{formatDateTime(show.startTime)}</div>
              </div>
              <div style={styles.showPrice}>₹{show.price}</div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

const styles = {
  back: { display: "inline-block", color: "var(--text-dim)", fontSize: 13, margin: "20px 0" },
  header: { marginBottom: 32 },
  title: { fontSize: 38 },
  meta: { color: "var(--text-dim)", marginTop: 6, fontSize: 14 },
  sectionTitle: { fontSize: 16, marginBottom: 14, color: "var(--text-dim)", textTransform: "uppercase", letterSpacing: "0.08em" },
  showList: { display: "flex", flexDirection: "column", gap: 10 },
  showCard: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    background: "var(--surface)",
    border: "1px solid var(--line)",
    borderRadius: 10,
    padding: "16px 20px",
    cursor: "pointer",
    color: "var(--text)",
    textAlign: "left",
    width: "100%",
    transition: "border-color 0.15s ease",
  },
  showScreen: { fontSize: 13, color: "var(--text-dim)", marginBottom: 4 },
  showTime: { fontSize: 16, fontWeight: 600 },
  showPrice: { fontSize: 18, color: "var(--gold)", fontFamily: "'Bebas Neue', sans-serif", letterSpacing: "0.02em" },
};
