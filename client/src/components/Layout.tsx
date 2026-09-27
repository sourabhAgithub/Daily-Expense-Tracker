import { api } from "../services/api";
import { useLoad } from "../hooks/useLoad";
import { Link } from "react-router-dom";
import { NavLink, Outlet } from "react-router-dom";
import {
  LayoutDashboard,
  ArrowLeftRight,
  ChartNoAxesCombined,
  Tags,
  Wallet,
  LogOut,
  Menu,
  X,
  Leaf,
  Shield,
} from "lucide-react";
import { useState } from "react";
import { useAuth } from "../hooks/useAuth";
import { OnboardingTour, REPLAY_ONBOARDING_EVENT } from "./OnboardingTour";
export function Layout() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const links = [
    { to: "/", label: "Overview", icon: LayoutDashboard },
    { to: "/expenses", label: "Expenses", icon: ArrowLeftRight },
    { to: "/budgets", label: "Budgets", icon: Wallet },
    { to: "/analytics", label: "Analytics", icon: ChartNoAxesCombined },
    { to: "/categories", label: "Categories", icon: Tags },
    ...(!user?.isGuest
      ? [{ to: "/security", label: "Account security", icon: Shield }]
      : []),
  ];
  return (
    <div className="app-shell">
      <button
        className="mobile-toggle icon-button"
        aria-label="Toggle navigation"
        onClick={() => setOpen(!open)}
      >
        {open ? <X /> : <Menu />}
      </button>
      <aside className={`sidebar ${open ? "open" : ""}`}>
        <NavLink to="/" className="brand">
          <span className="brand-mark">
            <Leaf size={24} />
          </span>
          daybook<span className="brand-dot">.</span>
        </NavLink>
        <p className="sidebar-label">YOUR MONEY, IN FOCUS</p>
        <nav>
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              end={to === "/"}
              to={to}
              onClick={() => setOpen(false)}
            >
              <Icon size={19} />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-note">
          <span>
            Small habits.
            <br />A bigger picture.
          </span>
          <p>A little clarity goes a long way.</p>
        </div>
        <div className="account">
          <div className="avatar">{user?.name.charAt(0).toUpperCase()}</div>
          <div className="account-name">
            <strong>{user?.name}</strong>
            <small>
              {user?.isGuest ? "Guest · this browser only" : "Personal account"}
            </small>
          </div>
          <button
            className="icon-button"
            title={user?.isGuest ? "Exit guest mode" : "Log out"}
            aria-label={user?.isGuest ? "Exit guest mode" : "Log out"}
            onClick={() => {
              void logout().catch((e) => setError(e.message));
            }}
          >
            <LogOut size={18} />
          </button>
        </div>
        {error && (
          <p role="alert" className="logout-error">
            {error}
          </p>
        )}
      </aside>
      {open && (
        <div className="sidebar-backdrop" onClick={() => setOpen(false)} />
      )}
      <main className="main-content">
        {user?.isGuest && (
          <div className="guest-banner">
            <div>
              <strong>You’re trying Daybook as a guest.</strong>
              <p>
                Data stays in this browser and won’t be added to your account.
                Sign in to access your saved account data.
              </p>
            </div>
            <div className="guest-banner-actions">
              <button
                className="button secondary"
                onClick={() =>
                  window.dispatchEvent(new Event(REPLAY_ONBOARDING_EVENT))
                }
              >
                Replay app tour
              </button>
              <button
                className="button secondary"
                onClick={() => {
                  void logout().catch((e) => setError(e.message));
                }}
              >
                Exit guest mode and sign in
              </button>
            </div>
          </div>
        )}
        {!user?.isGuest && <RecoverySetupNotice />}
        <Outlet key={user?.id} />
        <footer className="page-footer">
          A little more clarity. Every day.
          <span>DAYBOOK · PERSONAL FINANCE</span>
        </footer>
      </main>
      <OnboardingTour />
    </div>
  );
}

function RecoverySetupNotice() {
  const { recoveryCode } = useAuth();
  const status = useLoad(api.recoveryStatus, recoveryCode ? 1 : 0);
  return status.data?.hasRecoveryCode === false ? (
    <div className="guest-banner">
      <p>
        Protect your account: add a recovery code in case you forget your
        password.
      </p>
      <Link className="button secondary" to="/security">
        Add recovery code
      </Link>
    </div>
  ) : null;
}
