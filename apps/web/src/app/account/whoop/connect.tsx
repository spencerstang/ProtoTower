"use client";
import { useState } from "react";
import { startConnection } from "./actions";

export function Connect() {
  const [status, setStatus] = useState<"ready" | "busy" | "failed">("ready");
  async function connect(form: FormData) {
    setStatus("busy");
    try {
      const url = await startConnection(form);
      if (url) {
        window.location.assign(url);
        return;
      }
    } catch {
      /* Keep provider details private. */
    }
    setStatus("failed");
  }
  return (
    <form className="wearable-card" action={connect}>
      <h2>Start a 30-day review</h2>
      <p>
        Choose a tower after connecting. When you open it, ProtoTower reads sleep and recovery,
        including up to 14 earlier nights for comparison. You keep recording your routines yourself.
      </p>
      <p>
        We store encrypted access credentials and your selections. Readings stay out of our
        database, shared towers and assistant feeds. Disconnect here at any time.
      </p>
      <label>
        <input type="checkbox" name="consent" value="yes" required /> I authorize ProtoTower to read
        my WHOOP sleep and recovery and renew access for this private review.
      </label>
      <button className="primary-action" disabled={status === "busy"}>
        {status === "busy" ? "Opening WHOOP…" : "Connect WHOOP"}
      </button>
      {status === "failed" && (
        <p role="alert">Could not start the connection. Refresh and try again.</p>
      )}
    </form>
  );
}
