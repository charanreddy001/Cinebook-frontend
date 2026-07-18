import { useEffect, useState, useCallback } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { api } from "../api/client";
import { useAuth } from "../context/AuthContext";

const LOCK_WINDOW_SECONDS = 600; // must match backend's lock expiry window

export default function SeatSelection() {
  const { showId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [show, setShow] = useState(null);
  const [seats, setSeats] = useState([]);
  const [selected, setSelected] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [phase, setPhase] = useState("selecting"); // selecting | locked | confirming | booked | failed
  const [secondsLeft, setSecondsLeft] = useState(LOCK_WINDOW_SECONDS);
  const [bookingResult, setBookingResult] = useState(null);

  const loadSeats = useCallback(() => {
    Promise.all([api.getShows(), api.getShowSeats(showId)])
      .then(([shows, showSeats]) => {
        setShow(shows.find((s) => String(s.id) === String(showId)) || null);
        setSeats(showSeats);
      })
      .catch((err) => setError(err.message || "Could not load seat map."))
      .finally(() => setLoading(false));
  }, [showId]);

  useEffect(() => {
    loadSeats();
  }, [loadSeats]);

  // Countdown timer once seats are locked
  useEffect(() => {
    if (phase !== "locked") return;
    if (secondsLeft <= 0) {
      setError("Your seat lock expired. Please select seats again.");
      setPhase("selecting");
      setSelected([]);
      loadSeats();
      return;
    }
    const t = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [phase, secondsLeft, loadSeats]);

  function toggleSeat(seat) {
    if (seat.status !== "AVAILABLE") return;
    setSelected((prev) =>
      prev.includes(seat.id) ? prev.filter((id) => id !== seat.id) : [...prev, seat.id]
    );
  }

  async function handleLockAndBook() {
    if (selected.length === 0) return;
    setError("");
    try {
      await api.lockSeats(showId, selected);
      setPhase("locked");
      setSecondsLeft(LOCK_WINDOW_SECONDS);
    } catch (err) {
      setError(err.message || "Could not lock these seats — someone may have just taken one.");
      loadSeats();
    }
  }

  async function handleConfirmPayment() {
    setPhase("confirming");
    setError("");
    try {
      const totalAmount = selected.length * (show?.price || 0);
      const result = await api.confirmBooking({
        showSeatIds: selected,
        user: { id: user.id },
        totalAmount,
        idempotencyKey: crypto.randomUUID(),
      });
      setBookingResult(result);
      setPhase(result.status === "CONFIRMED" ? "booked" : "failed");
    } catch (err) {
      setError(err.message || "Booking failed. Please try again.");
      setPhase("locked");
    }
  }

  if (loading) return <div className="page-container"><p style={{ color: "var(--text-dim)" }}>Loading seat map...</p></div>;
  if (!show) return <div className="page-container"><div className="error-banner">Show not found.</div></div>;

  const rows = groupByRow(seats);
  const totalPrice = selected.length * (show.price || 0);

  return (
    <div className="page-container">
      <Link to={`/movies/${show.movie?.id}`} style={styles.back}>&larr; Back to showtimes</Link>

      <div style={styles.header}>
        <h1 className="display" style={styles.title}>{show.movie?.title?.toUpperCase()}</h1>
        <p style={styles.meta}>{show.screen?.name} · {show.screen?.theatre?.name}</p>
      </div>

      {error && <div className="error-banner">{error}</div>}

      {phase === "booked" && (
        <div className="success-banner" style={{ fontSize: 15, padding: 20 }}>
          Booking confirmed! Your booking ID is #{bookingResult.id}. Enjoy the show.
        </div>
      )}

      {phase === "failed" && (
        <div className="error-banner" style={{ fontSize: 15, padding: 20 }}>
          Payment didn't go through, so this booking was cancelled. No seats were charged — try locking seats again.
        </div>
      )}

      {(phase === "selecting" || phase === "locked" || phase === "confirming") && (
        <>
          <div style={styles.screenWrap}>
            <div style={styles.screen} />
            <div style={styles.screenLabel}>SCREEN</div>
          </div>

          <div style={styles.seatMap}>
            {rows.map(([rowLabel, rowSeats]) => (
              <div style={styles.row} key={rowLabel}>
                <div style={styles.rowLabel}>{rowLabel}</div>
                <div style={styles.seats}>
                  {rowSeats.map((s) => (
                    <button
                      key={s.id}
                      disabled={s.status !== "AVAILABLE" || phase !== "selecting"}
                      onClick={() => toggleSeat(s)}
                      title={`${s.seat?.seatNumber} (${s.seat?.type})`}
                      style={{
                        ...styles.seat,
                        ...(s.seat?.type === "PREMIUM" ? styles.seatPremium : {}),
                        ...(selected.includes(s.id) ? styles.seatSelected : {}),
                        ...(s.status !== "AVAILABLE" ? styles.seatTaken : {}),
                      }}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div style={styles.legend}>
            <LegendItem color="var(--seat-available)" label="Available" />
            <LegendItem color="#4A3D1F" label="Premium" />
            <LegendItem color="var(--accent)" label="Selected" />
            <LegendItem color="var(--seat-booked)" label="Taken" dim />
          </div>
        </>
      )}

      {(phase === "selecting" || phase === "locked" || phase === "confirming") && (
        <div style={styles.summaryBar}>
          <div>
            <div style={styles.summarySeats}>
              {selected.length === 0 ? "No seats selected" : `${selected.length} seat(s) selected`}
            </div>
            <div className="display" style={styles.summaryPrice}>₹{totalPrice}</div>
          </div>

          {phase === "locked" && (
            <div style={styles.timer}>
              Locked — {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, "0")} left
            </div>
          )}

          {phase === "selecting" && (
            <button className="btn-primary" disabled={selected.length === 0} onClick={handleLockAndBook}>
              Select seats
            </button>
          )}
          {phase === "locked" && (
            <button className="btn-primary" onClick={handleConfirmPayment}>
              Pay & confirm
            </button>
          )}
          {phase === "confirming" && (
            <button className="btn-primary" disabled>Processing payment...</button>
          )}
        </div>
      )}
    </div>
  );
}

function LegendItem({ color, label, dim }) {
  return (
    <div style={styles.legendItem}>
      <span style={{ ...styles.legendSwatch, background: color, opacity: dim ? 0.6 : 1 }} />
      {label}
    </div>
  );
}

function groupByRow(seats) {
  const map = {};
  seats.forEach((s) => {
    const row = s.seat?.seatRow || "?";
    if (!map[row]) map[row] = [];
    map[row].push(s);
  });

  // Sort seats within each row by their numeric seat number (A1, A2, ... A10)
  Object.values(map).forEach((rowSeats) => {
    rowSeats.sort((a, b) => {
      const numA = parseInt(a.seat?.seatNumber?.replace(/\D/g, ""), 10) || 0;
      const numB = parseInt(b.seat?.seatNumber?.replace(/\D/g, ""), 10) || 0;
      return numA - numB;
    });
  });

  return Object.entries(map).sort(([a], [b]) => a.localeCompare(b));
}

const styles = {
  back: { display: "inline-block", color: "var(--text-dim)", fontSize: 13, margin: "20px 0" },
  header: { marginBottom: 24 },
  title: { fontSize: 32 },
  meta: { color: "var(--text-dim)", marginTop: 4, fontSize: 14 },
  screenWrap: { textAlign: "center", margin: "20px 0 32px" },
  screen: {
    height: 6,
    background: "linear-gradient(90deg, transparent, var(--accent), transparent)",
    borderRadius: 4,
    maxWidth: 500,
    margin: "0 auto",
  },
  screenLabel: { fontSize: 11, letterSpacing: "0.3em", color: "var(--text-dim)", marginTop: 8 },
  seatMap: { display: "flex", flexDirection: "column", gap: 8, alignItems: "center", marginBottom: 24 },
  row: { display: "flex", alignItems: "center", gap: 14 },
  rowLabel: { width: 18, fontSize: 12, color: "var(--text-dim)", fontWeight: 600, textAlign: "center" },
  seats: { display: "flex", gap: 8 },
  seat: {
    width: 26, height: 26,
    borderRadius: "6px 6px 8px 8px",
    background: "var(--seat-available)",
    border: "none",
    cursor: "pointer",
  },
  seatPremium: { background: "#4A3D1F" },
  seatSelected: { background: "var(--accent)", boxShadow: "0 0 0 3px rgba(230,57,80,0.25)" },
  seatTaken: { background: "var(--seat-booked)", opacity: 0.5, cursor: "not-allowed" },
  legend: { display: "flex", justifyContent: "center", gap: 24, marginBottom: 100, flexWrap: "wrap" },
  legendItem: { display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "var(--text-dim)" },
  legendSwatch: { width: 14, height: 14, borderRadius: 4 },
  summaryBar: {
    position: "fixed", bottom: 0, left: 0, right: 0,
    background: "var(--surface)", borderTop: "1px solid var(--line)",
    padding: "16px 32px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 20,
  },
  summarySeats: { fontSize: 13, color: "var(--text-dim)" },
  summaryPrice: { fontSize: 24 },
  timer: { color: "var(--gold)", fontSize: 14 },
};
