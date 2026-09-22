import { useState } from "react";
import type { FormEvent } from "react";
import { Plus, Tags } from "lucide-react";
import { api } from "../services/api";
import { useLoad } from "../hooks/useLoad";
import {
  PageHeader,
  Loading,
  ErrorMessage,
  Success,
  Modal,
} from "../components/ui";
export function Categories() {
  const state = useLoad(api.categories);
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    setError("");
    setBusy(true);
    try {
      await api.createCategory(
        String(data.get("name")).trim(),
        String(data.get("color")),
      );
      setAdding(false);
      setSuccess("Your new category is ready to use.");
      state.reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to create category");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <PageHeader
        eyebrow="ORGANIZE YOUR EVERYDAY"
        title="A place for everything"
        description="Find the patterns in your spending with categories that fit your life."
        action={
          <button
            className="button primary"
            onClick={() => {
              setError("");
              setAdding(true);
            }}
          >
            <Plus size={18} />
            New category
          </button>
        }
      />
      <Success message={success} />
      <ErrorMessage message={state.error} />
      {state.loading ? (
        <Loading />
      ) : (
        <div className="category-grid">
          {state.data?.map((c) => (
            <section key={c.id} className="panel category-card">
              <span
                className="category-large-icon"
                style={{ color: c.color, background: `${c.color}15` }}
              >
                <Tags size={24} />
              </span>
              <h2>{c.name}</h2>
              <span className={`badge ${c.isDefault ? "" : "custom"}`}>
                {c.isDefault ? "Everyday essential" : "Created by you"}
              </span>
            </section>
          ))}
        </div>
      )}
      {adding && (
        <Modal
          busy={busy}
          title="Create a category"
          onClose={() => setAdding(false)}
        >
          <p className="muted">
            Make your spending feel a little more like you.
          </p>
          <ErrorMessage message={error} />
          <form onSubmit={submit}>
            <label>
              Category name
              <input
                autoFocus
                name="name"
                required
                minLength={1}
                maxLength={50}
                placeholder="e.g. Hobbies or Pet care"
              />
            </label>
            <label>
              Category color
              <input
                className="color-input"
                name="color"
                type="color"
                defaultValue="#27866e"
              />
            </label>
            <div className="form-actions">
              <button
                type="button"
                className="button secondary"
                disabled={busy}
                onClick={() => setAdding(false)}
              >
                Cancel
              </button>
              <button className="button primary" disabled={busy}>
                {busy ? "Creating…" : "Create category"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
