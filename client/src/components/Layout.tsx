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
} from "lucide-react";
import { useState } from "react";
import { useAuth } from "../hooks/useAuth";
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
            <small>Personal account</small>
          </div>
          <button
            className="icon-button"
            title="Log out"
            aria-label="Log out"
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
        <Outlet />
        <footer className="page-footer">
          A little more clarity. Every day.
          <span>DAYBOOK · PERSONAL FINANCE</span>
        </footer>
      </main>
    </div>
  );
}
