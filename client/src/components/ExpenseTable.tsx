import { CategoryIcon, defaultCategoryIcons } from "./CategoryIcon";
import { useLayoutEffect, useRef, useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import type { Expense } from "../types";
import { dateLabel, money } from "../utils/format";
export function ExpenseTable({
  items,
  onEdit,
  onDelete,
}: {
  items: Expense[];
  onEdit?: (expense: Expense) => void;
  onDelete?: (expense: Expense) => void;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [atEnd, setAtEnd] = useState(false);
  useLayoutEffect(() => {
    const scroller = scrollRef.current;
    if (!scroller) return;
    const update = () =>
      setAtEnd(
        scroller.scrollWidth - scroller.clientWidth - scroller.scrollLeft <= 2,
      );
    update();
    scroller.addEventListener("scroll", update, { passive: true });
    const observer =
      typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update);
    observer?.observe(scroller);
    if (scroller.firstElementChild)
      observer?.observe(scroller.firstElementChild);
    return () => {
      scroller.removeEventListener("scroll", update);
      observer?.disconnect();
    };
  }, [items, onEdit, onDelete]);
  return (
    <div
      ref={scrollRef}
      className={`table-scroll ${atEnd ? "actions-expanded" : "actions-compact"}`}
    >
      <table>
        <thead>
          <tr>
            <th>Transaction</th>
            <th>Category</th>
            <th>Date</th>
            <th>Payment</th>
            <th className="number">Amount</th>
            {(onEdit || onDelete) && (
              <th className="expense-actions">
                <span className="expense-actions-heading">Actions</span>
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {items.map((e) => (
            <tr key={e.id}>
              <td>
                <div className="transaction">
                  <span
                    className="transaction-icon"
                    aria-hidden="true"
                    style={{
                      color: e.category.color,
                      background: `${e.category.color}15`,
                    }}
                  >
                    <CategoryIcon
                      icon={
                        e.category.icon ||
                        (e.category.isDefault
                          ? defaultCategoryIcons[e.category.name]
                          : "tags")
                      }
                      size={18}
                    />
                  </span>
                  <div>
                    <strong>{e.description}</strong>
                    {e.notes && <small title={e.notes}>{e.notes}</small>}
                  </div>
                </div>
              </td>
              <td>
                <span className="category-pill">
                  <span
                    className="category-dot"
                    style={{ background: e.category.color }}
                  />
                  {e.category.name}
                </span>
              </td>
              <td className="nowrap muted">{dateLabel(e.expenseDate)}</td>
              <td className="payment-label">
                {e.paymentMethod.toLowerCase().replace("_", " ")}
              </td>
              <td className="number amount">{money(e.amountCents)}</td>
              {(onEdit || onDelete) && (
                <td className="expense-actions">
                  <div className="expense-action-buttons">
                    {onEdit && (
                      <button
                        type="button"
                        className="button secondary"
                        aria-label={`Edit ${e.description}`}
                        title={`Edit ${e.description}`}
                        onClick={() => onEdit(e)}
                      >
                        <Pencil size={16} aria-hidden="true" />
                        <span className="expense-action-label">Edit</span>
                      </button>
                    )}
                    {onDelete && (
                      <button
                        type="button"
                        className="button secondary danger-icon"
                        aria-label={`Delete ${e.description}`}
                        title={`Delete ${e.description}`}
                        onClick={() => onDelete(e)}
                      >
                        <Trash2 size={16} aria-hidden="true" />
                        <span className="expense-action-label">Delete</span>
                      </button>
                    )}
                  </div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
