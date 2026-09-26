import { useState } from "react";
import { useAuth } from "../hooks/useAuth";
import { ErrorMessage, Modal } from "./ui";
export function RecoveryCodeNotice() {
  const { recoveryCode, setRecoveryCode } = useAuth();
  if (!recoveryCode) return null;
  return (
    <SaveCode
      key={recoveryCode}
      code={recoveryCode}
      onDone={() => setRecoveryCode(null)}
    />
  );
}
function SaveCode({ code, onDone }: { code: string; onDone: () => void }) {
  const [saved, setSaved] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  return (
    <Modal title="Save your recovery code" busy={!saved} onClose={onDone}>
      <p className="muted">
        Keep this code somewhere safe, such as a password manager or a written
        copy. It lets you reset your password without email.
      </p>
      <code className="recovery-code" data-testid="recovery-code">
        {code}
      </code>
      <p className="field-help">
        Shown only once. Anyone with this code can take over your account. A
        replacement code invalidates the previous one. If you lose both your
        password and this code, you cannot recover your account.
      </p>
      <ErrorMessage message={error} />
      {message && <p role="status">{message}</p>}
      <button
        className="button secondary"
        type="button"
        onClick={() => {
          setError("");
          if (!navigator.clipboard) {
            setError("Select the code and copy it manually.");
            return;
          }
          void navigator.clipboard
            .writeText(code)
            .then(() => setMessage("Code copied. Save it somewhere safe."))
            .catch(() =>
              setError(
                "Unable to copy automatically. Select the code and copy it manually.",
              ),
            );
        }}
      >
        Copy code
      </button>
      <label className="recovery-confirm">
        <input
          type="checkbox"
          checked={saved}
          onChange={(event) => setSaved(event.target.checked)}
        />
        I have saved my recovery code somewhere safe.
      </label>
      <button
        className="button primary full"
        disabled={!saved}
        onClick={onDone}
      >
        Continue
      </button>
    </Modal>
  );
}
