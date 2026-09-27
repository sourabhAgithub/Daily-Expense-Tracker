import { useState } from "react";
import type { FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { useLoad } from "../hooks/useLoad";
import { api } from "../services/api";
import { ErrorMessage, Loading, PageHeader } from "../components/ui";
import { SecurityProof } from "../components/SecurityProof";
import { REPLAY_ONBOARDING_EVENT } from "../components/OnboardingTour";
export function Security() {
  const { user } = useAuth();
  if (user?.isGuest)
    return (
      <p>Account security is available after you sign in to an account.</p>
    );
  return <AccountSecurity />;
}
function AccountSecurity() {
  const { setUser, setRecoveryCode } = useAuth();
  const navigate = useNavigate();
  const status = useLoad(api.recoveryStatus);
  const [action, setAction] = useState("code");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const form = new FormData(event.currentTarget);
    const proof = form.has("password")
      ? { password: String(form.get("password")) }
      : { recoveryCode: String(form.get("recoveryCode")) };
    const newPassword = String(form.get("newPassword") || "");
    if (
      action === "password" &&
      newPassword !== String(form.get("confirmPassword"))
    ) {
      setError("Passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      const result =
        action === "password"
          ? await api.changePassword({ ...proof, newPassword })
          : await api.replaceRecoveryCode(proof);
      if ("recoveryCode" in result && typeof result.recoveryCode === "string")
        setRecoveryCode(result.recoveryCode);
      if (result.signedOut) {
        setUser(null);
        navigate("/login", { replace: true });
      } else {
        status.reload();
      }
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Unable to update account security.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <PageHeader
        eyebrow="PROTECT YOUR ACCOUNT"
        title="Account security"
        description="Use your password or saved recovery code to keep access to your account."
        action={
          <button
            className="button secondary"
            onClick={() => window.dispatchEvent(new Event(REPLAY_ONBOARDING_EVENT))}
          >
            Replay app tour
          </button>
        }
      />
      <section className="panel security-panel">
        <ErrorMessage message={error || status.error} />
        {status.loading ? (
          <Loading />
        ) : (
          status.data && (
            <>
              <h2>
                {status.data.hasRecoveryCode
                  ? "Recovery code is set up"
                  : "Add your recovery code"}
              </h2>
              <p className="muted">
                {status.data.hasRecoveryCode
                  ? "Your current code cannot be shown again. Generate a replacement if you have lost it."
                  : "Confirm your current password to generate a code. Save it before you ever need to reset your password."}
              </p>
              <div className="security-options">
                <button
                  className="button secondary"
                  disabled={busy}
                  aria-pressed={action === "code"}
                  onClick={() => {
                    setAction("code");
                    setError("");
                  }}
                >
                  {status.data.hasRecoveryCode
                    ? "Replace recovery code"
                    : "Add recovery code"}
                </button>
                <button
                  className="button secondary"
                  disabled={busy}
                  aria-pressed={action === "password"}
                  onClick={() => {
                    setAction("password");
                    setError("");
                  }}
                >
                  Change password
                </button>
              </div>
              <form
                key={action + String(status.data.updatedAt)}
                onSubmit={submit}
              >
                <SecurityProof
                  busy={busy}
                  hasCode={status.data.hasRecoveryCode}
                />
                {action === "password" && (
                  <>
                    <label>
                      New password
                      <input
                        name="newPassword"
                        type="password"
                        autoComplete="new-password"
                        required
                        minLength={8}
                        maxLength={128}
                        disabled={busy}
                      />
                    </label>
                    <label>
                      Confirm new password
                      <input
                        name="confirmPassword"
                        type="password"
                        autoComplete="new-password"
                        required
                        minLength={8}
                        maxLength={128}
                        disabled={busy}
                      />
                    </label>
                  </>
                )}
                <p className="field-help">
                  {action === "password"
                    ? "Your saved recovery code stays the same. Changing your password signs you out on all devices."
                    : "You’ll receive a new recovery code. The previous code stops working. Verifying with a recovery code signs you out on all devices."}
                </p>
                <button className="button primary" disabled={busy}>
                  {busy
                    ? "Saving…"
                    : action === "password"
                      ? "Save new password"
                      : "Generate recovery code"}
                </button>
              </form>
            </>
          )
        )}
      </section>
    </>
  );
}
