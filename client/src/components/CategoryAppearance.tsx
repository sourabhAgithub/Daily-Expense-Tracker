import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { CategoryIcon, categoryIcons } from "./CategoryIcon";
export function CategoryAppearance({
  disabled,
  initialIcon = "tags",
  initialColor = "#27866e",
}: {
  disabled: boolean;
  initialIcon?: string;
  initialColor?: string;
}) {
  const [icon, setIcon] = useState(initialIcon);
  const [color, setColor] = useState(initialColor);
  const [open, setOpen] = useState(false);
  const selected = categoryIcons.find((item) => item.id === icon)!;
  return (
    <>
      <div className="category-appearance-row">
        <label>
          Category color
          <input
            className="color-input"
            name="color"
            type="color"
            value={color}
            onChange={(e) => setColor(e.target.value)}
            disabled={disabled}
          />
        </label>
        <div className="category-icon-field">
          <span id="category-icon-label">Category icon</span>
          <input type="hidden" name="icon" value={icon} />
          <button
            type="button"
            className="button secondary category-icon-trigger"
            aria-labelledby="category-icon-label category-icon-value"
            aria-expanded={open}
            aria-controls="category-icon-choices"
            disabled={disabled}
            onClick={() => setOpen(!open)}
          >
            <span style={{ color }}>
              <CategoryIcon icon={icon} size={20} />
            </span>
            <span id="category-icon-value">{selected.label}</span>
            <ChevronDown size={16} aria-hidden="true" />
          </button>
        </div>
      </div>
      {open && (
        <fieldset
          id="category-icon-choices"
          className="category-icon-choices"
          disabled={disabled}
        >
          <legend>Choose an icon</legend>
          <div className="category-icon-grid">
            {categoryIcons.map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                className="category-icon-choice"
                aria-label={`${label} icon`}
                aria-pressed={icon === id}
                onClick={() => {
                  setIcon(id);
                  setOpen(false);
                  document
                    .querySelector<HTMLButtonElement>(".category-icon-trigger")
                    ?.focus();
                }}
              >
                <Icon size={22} aria-hidden="true" />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </fieldset>
      )}
    </>
  );
}
