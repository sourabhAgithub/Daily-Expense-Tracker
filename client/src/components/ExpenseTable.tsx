import { Pencil, Trash2, ArrowUpRight } from "lucide-react";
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
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>Transaction</th>
            <th>Category</th>
            <th>Date</th>
            <th>Payment</th>
            <th className="number">Amount</th>
            {onEdit && (
              <th>
                <span className="sr-only">Actions</span>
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
                    style={{
                      color: e.category.color,
                      background: `${e.category.color}15`,
                    }}
                  >
                    <ArrowUpRight size={18} />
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
              {onEdit && (
                <td>
                  <div className="row-actions">
                    <button
                      className="icon-button"
                      aria-label={`Edit ${e.description}`}
                      onClick={() => onEdit(e)}
                    >
                      <Pencil size={16} />
                    </button>
                    <button
                      className="icon-button danger-icon"
                      aria-label={`Delete ${e.description}`}
                      onClick={() => onDelete?.(e)}
                    >
                      <Trash2 size={16} />
                    </button>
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
