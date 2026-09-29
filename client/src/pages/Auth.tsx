import { useState } from "react";
import type { FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { Leaf, ArrowUpRight, Check, Eye, EyeOff } from "lucide-react";
import { api } from "../services/api";
import { useAuth } from "../hooks/useAuth";
import { ErrorMessage, Loading } from "../components/ui";
export function Auth({ register = false }: { register?: boolean }) {
  const { user, setUser, startGuest, loading, setRecoveryCode } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  if (loading) return <Loading />;
  if (user) return <Navigate to="/" replace />;
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const data = new FormData(e.currentTarget);
    setBusy(true);
    try {
      const result = register
        ? await api.register(
            String(data.get("name")).trim(),
            String(data.get("email")).trim(),
            String(data.get("password")),
          )
        : await api.login(
            String(data.get("email")).trim(),
            String(data.get("password")),
          );
      if ("recoveryCode" in result && typeof result.recoveryCode === "string")
        setRecoveryCode(result.recoveryCode);
      setUser(result.user);
      navigate("/", { replace: true });
    } catch {
      setError(
        register
          ? "Unable to create your account. Check your details or try again later."
          : "Unable to sign in. Check your email and password, or try again later.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="auth-page">
      <section className="auth-story">
        <div className="brand">
          <span className="brand-mark">
            <Leaf />
          </span>
          daybook.
        </div>
        <div>
          <p className="eyebrow">MAKE ROOM FOR WHAT MATTERS</p>
          <h1>
            Know your spending.
            <br />
            <em>Own your everyday.</em>
          </h1>
          <p>
            Bring your expenses, budgets, and everyday decisions into one clear
            picture.
          </p>
          <div className="auth-check">
            <Check size={18} /> Every expense, accounted for
          </div>
          <div className="auth-check">
            <Check size={18} /> Budgets that keep you grounded
          </div>
          <div className="auth-check">
            <Check size={18} /> Insights that make sense
          </div>
        </div>
        <small>A calmer way to manage your money.</small>
      </section>
      <section className="auth-form-wrap">
        <div className="auth-form">
          <span className="auth-icon">
            <ArrowUpRight size={30} />
          </span>
          <h2>{register ? "Start your next chapter." : "Welcome back."}</h2>
          <p className="muted">
            {register
              ? "Create your account. Find your financial rhythm."
              : "Your everyday finances, all in one place."}
          </p>
          <ErrorMessage message={error} />
          <form onSubmit={submit}>
            {register && (
              <label>
                Your name
                <input
                  name="name"
                  autoComplete="name"
                  minLength={1}
                  maxLength={100}
                  required
                  placeholder="Your full name"
                />
              </label>
            )}
            <label>
              Email address
              <input
                name="email"
                type="email"
                autoComplete="email"
                maxLength={254}
                required
                placeholder="you@example.com"
              />
            </label>
            <label htmlFor="auth-password">Password</label>
            <div className="password-input-wrap">
              <input
                id="auth-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete={register ? "new-password" : "current-password"}
                minLength={register ? 8 : 1}
                maxLength={128}
                required
                placeholder={
                  register ? "At least 8 characters" : "Enter your password"
                }
              />
              <button
                type="button"
                className="password-visibility"
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-controls="auth-password"
                onClick={() => setShowPassword((visible) => !visible)}
              >
                {showPassword ? (
                  <EyeOff size={20} aria-hidden="true" />
                ) : (
                  <Eye size={20} aria-hidden="true" />
                )}
              </button>
            </div>
            {!register && (
              <Link
                className="text-link forgot-password-link"
                to="/forgot-password"
              >
                Forgot password?
              </Link>
            )}
            {register && (
              <p className="field-help">
                Use at least 8 characters for a strong password.
              </p>
            )}
            <button className="button primary full" disabled={busy}>
              {busy ? "Please wait…" : register ? "Create account" : "Sign in"}
              <ArrowUpRight size={18} />
            </button>
          </form>
          {!register && (
            <div className="guest-entry">
              <button
                type="button"
                className="button secondary full"
                disabled={busy}
                onClick={() => {
                  setError("");
                  try {
                    startGuest();
                    navigate("/", { replace: true });
                  } catch (e) {
                    setError(
                      e instanceof Error
                        ? e.message
                        : "Guest mode requires browser storage.",
                    );
                  }
                }}
              >
                Continue as guest
              </button>
              <p className="field-help">
                Try the app without an account. Guest data stays in this browser
                only. <br /> Sign in to access your saved account data.
              </p>
            </div>
          )}
          <p className="auth-switch">
            {register ? "Already have an account?" : "New to Daybook?"}{" "}
            <Link to={register ? "/login" : "/register"}>
              {register ? "Sign in" : "Create an account"}
            </Link>
          </p>
        </div>
      </section>
    </div>
  );
}
