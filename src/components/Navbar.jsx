import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { token, user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/login");
  }

  return (
    <nav style={styles.nav}>
      <Link to="/" style={styles.logo}>
        <span className="display" style={{ fontSize: 26 }}>CINE</span>
        <span className="display" style={{ fontSize: 26, color: "var(--accent)" }}>BOOK</span>
      </Link>

      <div style={styles.links}>
        {token ? (
          <>
            {user && <span style={styles.userLabel}>{user.name}</span>}
            <button className="btn-secondary" onClick={handleLogout}>Log out</button>
          </>
        ) : (
          <>
            <Link to="/login" style={styles.linkItem}>Log in</Link>
            <Link to="/register">
              <button className="btn-primary">Sign up</button>
            </Link>
          </>
        )}
      </div>
    </nav>
  );
}

const styles = {
  nav: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "20px 32px",
    borderBottom: "1px solid var(--line)",
    marginBottom: 8,
  },
  logo: {
    display: "flex",
    alignItems: "baseline",
  },
  links: {
    display: "flex",
    alignItems: "center",
    gap: 14,
  },
  linkItem: {
    fontSize: 14,
    color: "var(--text-dim)",
  },
  userLabel: {
    fontSize: 14,
    color: "var(--text-dim)",
    marginRight: 4,
  },
};
