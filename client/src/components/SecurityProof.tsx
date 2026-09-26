import { useState } from "react";
export function SecurityProof({
  busy,
  hasCode = true,
}: {
  busy: boolean;
  hasCode?: boolean;
}) {
  const [method, setMethod] = useState("password");
  return (
    <>
      {hasCode && (
        <label>
          Verify using
          <select
            value={method}
            disabled={busy}
            onChange={(event) => setMethod(event.target.value)}
          >
            <option value="password">Current password</option>
            <option value="recoveryCode">Recovery code</option>
          </select>
        </label>
      )}
      <label>
        {method === "password" ? "Current password" : "Recovery code"}
        <input
          key={method}
          name={method}
          type="password"
          autoComplete={method === "password" ? "current-password" : "off"}
          required
          maxLength={method === "password" ? 128 : 80}
          disabled={busy}
          spellCheck={false}
        />
      </label>
    </>
  );
}
