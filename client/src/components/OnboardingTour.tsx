import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Compass, X } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { api } from "../services/api";

export const REPLAY_ONBOARDING_EVENT = "daybook:replay-onboarding";

const steps = [
  {
    route: "/",
    title: "Welcome to Daybook",
    description:
      "A quick tour will show you how to plan your spending, record expenses, and review your progress.",
  },
  {
    route: "/",
    target: "[data-tour='monthly-budget']",
    title: "Set your monthly budget",
    description:
      "Start with the amount you want to spend this month. Daybook compares it with your actual expenses.",
  },
  {
    route: "/",
    target: "[data-tour='add-expense']",
    title: "Add an expense",
    description:
      "Record an amount, category, date, and payment method whenever you spend.",
  },
  {
    route: "/",
    target: "[data-tour='monthly-budget']",
    title: "Choose your monthly cycle",
    description:
      "Open Add or Edit monthly budget and turn on custom monthly cycle dates. You can name the cycle and set any start and end dates that fit your plan.",
  },
  {
    route: "/expenses",
    target: "[data-tour='expense-history']",
    title: "Review your expenses",
    description:
      "Search, filter, sort, edit, and delete transactions from your expense history.",
  },
  {
    route: "/budgets",
    target: "[data-tour='budget-page']",
    title: "Keep your budget up to date",
    description:
      "Use the Budgets tab to review or change your monthly plan for any month.",
  },
  {
    route: "/categories",
    target: "[data-tour='new-category']",
    title: "Make categories your own",
    description:
      "Default categories are ready to use. Create custom categories with your own colour and icon.",
  },
  {
    route: "/analytics",
    target: "[data-tour='analytics-summary']",
    title: "Understand your trends",
    description:
      "Analytics shows month-to-month changes, budget progress, categories, and spending over time.",
  },
];

type Rect = { top: number; left: number; width: number; height: number };

export function OnboardingTour() {
  const { user, recoveryCode, setUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [visible, setVisible] = useState(false);
  const [index, setIndex] = useState(0);
  const [targetRect, setTargetRect] = useState<Rect | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const primaryButton = useRef<HTMLButtonElement>(null);
  const step = steps[index]!;

  useEffect(() => {
    if (!user || recoveryCode) {
      setVisible(false);
      return;
    }
    if (!user.onboardingCompletedAt) setVisible(true);
  }, [recoveryCode, user]);

  useEffect(() => {
    const replay = () => {
      setError("");
      setIndex(0);
      setVisible(true);
    };
    window.addEventListener(REPLAY_ONBOARDING_EVENT, replay);
    return () => window.removeEventListener(REPLAY_ONBOARDING_EVENT, replay);
  }, []);

  useEffect(() => {
    if (!visible) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    primaryButton.current?.focus();
    return () => {
      document.body.style.overflow = previous;
    };
  }, [visible, index]);

  useEffect(() => {
    if (!visible || !step.target) {
      setTargetRect(null);
      return;
    }
    let attempts = 0;
    let timer: number | undefined;
    const update = () => {
      const element = document.querySelector(step.target!);
      if (!element) {
        if (attempts++ < 20) timer = window.setTimeout(update, 75);
        return;
      }
      element.scrollIntoView({ block: "center", inline: "nearest" });
      const rect = element.getBoundingClientRect();
      setTargetRect({
        top: Math.max(8, rect.top - 6),
        left: Math.max(8, rect.left - 6),
        width: Math.min(window.innerWidth - 16, rect.width + 12),
        height: Math.min(window.innerHeight - 16, rect.height + 12),
      });
    };
    const frame = requestAnimationFrame(update);
    window.addEventListener("resize", update);
    return () => {
      cancelAnimationFrame(frame);
      if (timer) clearTimeout(timer);
      window.removeEventListener("resize", update);
    };
  }, [location.pathname, step.target, visible]);

  async function complete() {
    setBusy(true);
    setError("");
    try {
      const result = await api.completeOnboarding();
      setUser(result.user);
      setVisible(false);
      navigate("/", { replace: true });
    } catch {
      setError("We could not save your tour progress. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  function next() {
    setError("");
    const nextIndex = index + 1;
    if (nextIndex === steps.length) {
      void complete();
      return;
    }
    const nextStep = steps[nextIndex]!;
    setIndex(nextIndex);
    navigate(nextStep.route);
  }

  function previous() {
    const previousIndex = index - 1;
    if (previousIndex < 0) return;
    setError("");
    setIndex(previousIndex);
    navigate(steps[previousIndex]!.route);
  }

  if (!visible || !user) return null;
  const progress = `${index + 1} of ${steps.length}`;
  return (
    <div
      className="tour-layer"
      onKeyDown={(event) => {
        if (event.key === "Escape") void complete();
      }}
    >
      {targetRect ? (
        <div className="tour-spotlight" aria-hidden="true" style={targetRect} />
      ) : (
        <div className="tour-dim" aria-hidden="true" />
      )}
      <section
        className="tour-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="tour-title"
        aria-describedby="tour-description"
      >
        <div className="tour-card-top">
          <span className="tour-icon">
            <Compass size={20} />
          </span>
          <span className="tour-progress">{progress}</span>
          <button
            className="icon-button"
            aria-label="Skip tour"
            title="Skip tour"
            disabled={busy}
            onClick={() => void complete()}
          >
            <X size={18} />
          </button>
        </div>
        <h2 id="tour-title">{step.title}</h2>
        <p id="tour-description">{step.description}</p>
        {error && (
          <p className="tour-error" role="alert">
            {error}
          </p>
        )}
        <div className="tour-actions">
          {index > 0 ? (
            <button
              className="button secondary"
              disabled={busy}
              onClick={previous}
            >
              Back
            </button>
          ) : (
            <button
              className="button ghost"
              disabled={busy}
              onClick={() => void complete()}
            >
              Skip tour
            </button>
          )}
          <button
            ref={primaryButton}
            className="button primary"
            disabled={busy}
            onClick={next}
          >
            {busy
              ? "Saving…"
              : index === 0
                ? "Start tour"
                : index === steps.length - 1
                  ? "Finish tour"
                  : "Next"}
          </button>
        </div>
      </section>
    </div>
  );
}
