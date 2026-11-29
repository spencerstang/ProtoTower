"use client";
import { useState } from "react";
import { registerClient } from "./oauth-actions";
export function OAuthRegister() {
  const [receipt, setReceipt] = useState<Awaited<ReturnType<typeof registerClient>>>(null);
  const [failed, setFailed] = useState(false);
  return (
    <details id="oauth-client">
      <summary>Connect using OAuth sign-in</summary>
      <p>
        Open your assistant’s custom connector settings. Enter this site’s MCP address, select OAuth
        and copy the callback URL your assistant shows.
      </p>
      <form
        className="stacked-form"
        action={async (form) => {
          const r = await registerClient(form);
          setReceipt(r);
          setFailed(!r);
        }}
      >
        <label>
          Assistant name
          <input name="name" required maxLength={80} placeholder="My assistant" />
        </label>
        <label>
          Callback URL from your assistant
          <input type="url" required name="callback" maxLength={1024} />
        </label>
        <label>
          <input type="checkbox" name="confidential" defaultChecked />
          My assistant has a private client secret field
        </label>
        <button className="primary-action" type="submit">
          Create OAuth client
        </button>
      </form>
      {failed && (
        <p role="alert">
          Check the callback URL and try again. Each account can register up to 20 clients.
        </p>
      )}
      {receipt && (
        <div className="stacked-form">
          <p>
            Copy these values into your connector. Save it, select Connect and approve the
            permissions on ProtoTower.
          </p>
          <label>
            Client ID
            <input readOnly value={receipt.client_id} />
          </label>
          {receipt.client_secret && (
            <label>
              Client secret (shown once)
              <input
                type="password"
                readOnly
                value={receipt.client_secret}
                onFocus={(e) => e.target.select()}
              />
              <button
                type="button"
                className="secondary-action"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(receipt.client_secret ?? "");
                  } catch {
                    setFailed(true);
                  }
                }}
              >
                Copy client secret
              </button>
            </label>
          )}
        </div>
      )}
    </details>
  );
}
