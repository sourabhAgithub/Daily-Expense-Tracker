import type { Category } from "../types";
import { CategoryAppearance } from "../components/CategoryAppearance";
import { CategoryIcon, defaultCategoryIcons } from "../components/CategoryIcon";
import { useState } from "react";
import type { FormEvent } from "react";
import { Plus, Pencil, Trash2 } from "lucide-react";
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
  const [editing, setEditing] = useState<Category | "new" | null>(null);
  const [deleting, setDeleting] = useState<Category | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    setError("");
    setBusy(true);
    try {
      const values = [
        String(data.get("name")).trim(),
        String(data.get("color")),
        String(data.get("icon")),
      ] as const;
      if (editing && editing !== "new")
        await api.updateCategory(editing.id, ...values);
      else await api.createCategory(...values);
      setEditing(null);
      setSuccess(
        editing === "new"
          ? "Your new category is ready to use."
          : "Category updated. Linked expenses now use its new details.",
      );
      state.reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to save category");
    } finally {
      setBusy(false);
    }
  }
  async function remove() {
    if (!deleting) return;
    setBusy(true);
    setError("");
    try {
      await api.deleteCategory(deleting.id);
      setDeleting(null);
      setSuccess("Category deleted.");
      state.reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to delete category");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <PageHeader
        eyebrow="ORGANIZE YOUR EVERYDAY"
        title="A place for everything"
        description="Default categories come with Daybook and stay unchanged. Personalize your custom categories anytime."
        action={
          <button
            className="button primary"
            data-tour="new-category"
            onClick={() => {
              setError("");
              setEditing("new");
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
                <CategoryIcon
                  icon={
                    c.icon ||
                    (c.isDefault ? defaultCategoryIcons[c.name] : "tags")
                  }
                />
              </span>
              <h2 title={c.name}>{c.name}</h2>
              <span className={`badge ${c.isDefault ? "" : "custom"}`}>
                {c.isDefault ? "Default" : "Custom"}
              </span>
              <div
                className={`category-card-actions${c.isDefault ? " empty" : ""}`}
                aria-hidden={c.isDefault || undefined}
              >
                {!c.isDefault && (
                  <>
                  <button
                    className="button secondary"
                    aria-label={`Edit ${c.name} category`}
                    onClick={() => {
                      setError("");
                      setEditing(c);
                    }}
                  >
                    <Pencil size={15} aria-hidden="true" />
                    Edit
                  </button>
                  <button
                    className="button secondary danger-icon"
                    aria-label={`Delete ${c.name} category`}
                    onClick={() => {
                      setError("");
                      setDeleting(c);
                    }}
                  >
                    <Trash2 size={15} aria-hidden="true" />
                    Delete
                  </button>
                  </>
                )}
                </div>
            </section>
          ))}
        </div>
      )}
      {editing && (
        <Modal
          busy={busy}
          title={editing === "new" ? "Create a category" : "Edit category"}
          onClose={() => setEditing(null)}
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
                defaultValue={editing === "new" ? "" : editing.name}
                disabled={busy}
                name="name"
                required
                minLength={1}
                maxLength={50}
                placeholder="e.g. Hobbies or Pet care"
              />
            </label>
            <CategoryAppearance
              disabled={busy}
              initialColor={editing === "new" ? undefined : editing.color}
              initialIcon={editing === "new" ? undefined : editing.icon}
            />
            <div className="form-actions">
              <button
                type="button"
                className="button secondary"
                disabled={busy}
                onClick={() => setEditing(null)}
              >
                Cancel
              </button>
              <button className="button primary" disabled={busy}>
                {busy
                  ? "Saving…"
                  : editing === "new"
                    ? "Create category"
                    : "Save changes"}
              </button>
            </div>
          </form>
        </Modal>
      )}
      {deleting && (
        <Modal
          title="Delete category?"
          busy={busy}
          onClose={() => setDeleting(null)}
        >
          <p className="muted">
            Delete “{deleting.name}”? Categories linked to expenses or budgets
            cannot be deleted until those links are removed.
          </p>
          <ErrorMessage message={error} />
          <div className="form-actions">
            <button
              className="button secondary"
              disabled={busy}
              onClick={() => setDeleting(null)}
            >
              Cancel
            </button>
            <button
              className="button danger"
              disabled={busy}
              onClick={() => void remove()}
            >
              {busy ? "Deleting…" : "Delete category"}
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
