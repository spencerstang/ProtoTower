"use client";

import { useActionState } from "react";
import { prepareCustomGoal } from "./goal-actions";
import styles from "./homepage.module.css";

export function CustomGoalForm() {
  const [state, action, pending] = useActionState(prepareCustomGoal, { error: false, value: "" });
  return (
    <details className={styles["custom"]}>
      <summary>
        Create my own goal <span aria-hidden="true">+</span>
      </summary>
      <form action={action}>
        <label htmlFor="custom-goal">What’s your goal?</label>
        <input
          id="custom-goal"
          name="goal"
          maxLength={160}
          required
          defaultValue={state.value}
          aria-describedby="draft-help"
          aria-invalid={state.error || undefined}
        />
        <small id="draft-help">
          This browser keeps your draft for up to an hour while you sign in and save it.
        </small>
        {state.error && <span role="alert">Use one line of plain text, up to 160 characters.</span>}
        <button className={styles["primary"]} disabled={pending}>
          Continue with my goal
        </button>
      </form>
    </details>
  );
}
