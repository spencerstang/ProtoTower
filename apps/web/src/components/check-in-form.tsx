"use client";

import { useActionState, useState, useTransition, type ReactNode } from "react";
import { recordTowerCheckIn } from "@/app/towers/product-actions";

export function CheckInForm({ children }: { children: ReactNode }) {
  const [fallbackError, fallbackAction] = useActionState(
    async (_previous: string, data: FormData) => {
      const problem = await recordTowerCheckIn(data);
      return problem.message;
    },
    "",
  );
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  return (
    <form
      action={fallbackAction}
      className="stacked-form check-in-form"
      onSubmit={(event) => {
        event.preventDefault();
        const form = event.currentTarget;
        const data = new FormData(form);
        setError("");
        startTransition(async () => {
          const problem = await recordTowerCheckIn(data);
          setError(problem.message);
          if (problem.field) {
            const control = form.elements.namedItem(problem.field);
            if (control instanceof HTMLElement) control.focus();
          }
        });
      }}
    >
      {children}
      {(error || fallbackError) && (
        <p role="alert" className="form-error">
          {error || fallbackError}
        </p>
      )}
      <button className="primary-action" disabled={pending} type="submit">
        {pending ? "Saving…" : "Save check-in"}
      </button>
    </form>
  );
}

export function PercentInput({
  id,
  name,
  saved,
  required,
  hint,
}: {
  id: string;
  name: string;
  saved: string;
  required: boolean;
  hint: string;
}) {
  const [value, setValue] = useState(saved);
  const invalid = value !== "" && (!/^\d+$/.test(value) || Number(value) > 100);
  return (
    <div className="percent-entry">
      <div>
        <input
          id={id}
          name={name}
          type="number"
          inputMode="numeric"
          min="0"
          max="100"
          step="1"
          required={required}
          value={value}
          aria-invalid={invalid}
          aria-describedby={invalid ? id + "-error" : hint}
          onKeyDown={(event) => {
            if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
            event.preventDefault();
            setValue(
              String(
                Math.min(
                  100,
                  Math.max(0, Number(value || 0) + (event.key === "ArrowUp" ? 10 : -10)),
                ),
              ),
            );
          }}
          onChange={(event) => setValue(event.target.value)}
        />{" "}
        %
      </div>
      <div className="percent-choices" aria-label="Common percentages" role="group">
        {[0, 25, 50, 75, 100].map((percent) => (
          <button
            key={percent}
            type="button"
            aria-pressed={value === String(percent)}
            onClick={() => setValue(String(percent))}
          >
            {percent}%
          </button>
        ))}
      </div>
      {invalid && (
        <p className="form-error" id={id + "-error"}>
          Enter a whole percentage from 0 to 100.
        </p>
      )}
    </div>
  );
}
