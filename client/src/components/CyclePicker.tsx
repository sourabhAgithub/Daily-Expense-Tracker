import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import type { Budget } from "../types";
import { dateLabel, monthLabel } from "../utils/format";

function cycleTitle(cycle: Budget) {
  const title = cycle.title?.trim() || cycle.month;
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(title) ? monthLabel(title) : title;
}

function inclusiveEnd(periodEnd: string) {
  const end = new Date(`${periodEnd}T00:00:00Z`);
  end.setUTCDate(end.getUTCDate() - 1);
  return end.toISOString().slice(0, 10);
}

export function CyclePicker({
  cycles,
  value,
  onChange,
}: {
  cycles: Budget[];
  value: string;
  onChange: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const selected = cycles.find((cycle) => cycle.id === value);

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const closeWithEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeWithEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeWithEscape);
    };
  }, [open]);

  return (
    <div className="cycle-picker" ref={root}>
      <button
        type="button"
        className="cycle-picker-trigger"
        aria-label="Spending plan"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <span>{selected ? cycleTitle(selected) : "Select monthly cycle"}</span>
        <ChevronDown size={17} />
      </button>
      {open && (
        <div
          className="cycle-picker-menu"
          role="listbox"
          aria-label="Monthly cycles"
        >
          {cycles.map((cycle) => (
            <button
              type="button"
              role="option"
              aria-selected={cycle.id === value}
              className="cycle-picker-option"
              key={cycle.id}
              onClick={() => {
                onChange(cycle.id);
                setOpen(false);
              }}
            >
              <span>
                <strong>{cycleTitle(cycle)}</strong>
                <small>
                  {dateLabel(cycle.periodStart)} –{" "}
                  {dateLabel(inclusiveEnd(cycle.periodEnd))}
                </small>
              </span>
              {cycle.id === value && <Check size={17} />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
