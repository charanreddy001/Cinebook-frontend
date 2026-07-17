import { API_BASE_URL } from "./config";

function getToken() {
  return localStorage.getItem("cinebook_token");
}

async function request(path, { method = "GET", body, auth = false, plainTextResponse = false } = {}) {
  const headers = { "Content-Type": "application/json" };

  if (auth) {
    const token = getToken();
    if (token) headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const text = await res.text();
      // Backend sometimes returns plain error strings, sometimes JSON with a "message" field
      try {
        const parsed = JSON.parse(text);
        message = parsed.message || parsed.error || text || message;
      } catch {
        message = text || message;
      }
    } catch {
      // ignore
    }
    throw new Error(message);
  }

  if (plainTextResponse) {
    return res.text();
  }

  const contentType = res.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    return res.json();
  }
  // Fallback: some endpoints (like login) return a raw string, not JSON
  return res.text();
}

export const api = {
  // ---- Auth ----
  register: (name, email, password) =>
    request("/api/auth/register", { method: "POST", body: { name, email, password }, plainTextResponse: true }),

  login: (email, password) =>
    request("/api/auth/login", { method: "POST", body: { email, password }, plainTextResponse: true }),

  getCurrentUser: () => request("/api/auth/me", { auth: true }),

  // ---- Movies ----
  getMovies: () => request("/api/movies"),

  // ---- Shows ----
  getShows: () => request("/api/shows"),
  getShowSeats: (showId) => request(`/api/shows/${showId}/seats`),

  // ---- Seat locking ----
  lockSeats: (showId, showSeatIds) =>
    request(`/api/shows/${showId}/seats/lock`, {
      method: "POST",
      body: showSeatIds,
      auth: true,
      plainTextResponse: true,
    }),

  // ---- Booking ----
  confirmBooking: (payload) =>
    request("/api/bookings/confirm", { method: "POST", body: payload, auth: true }),
};

export { getToken };
