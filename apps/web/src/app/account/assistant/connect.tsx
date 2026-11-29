"use client";
import { useState, useTransition } from "react";
import { connect } from "./actions";

const guides = {
  "Grok Bot": {
    link: "https://grok.com/connectors",
    label: "Open Grok connectors",
    steps: [
      "Choose New Connector, then Custom. Name it ProtoTower and enter the server address below.",
      "If your client offers a private token field, select Bearer and paste your connection key. For OAuth, choose the sign-in option, copy the callback URL, then use Connect using OAuth sign-in below.",
    ],
  },
  ChatGPT: {
    link: "https://chatgpt.com/gpts/editor",
    label: "Open the GPT editor",
    steps: [
      "If your workspace offers GPT Actions, create a private GPT named My ProtoTower, or edit one you already own.",
      "Under Configure → Actions, create an action and import the API definition from the address below.",
      "Choose Authentication → API Key → Bearer. Paste the connection key, save, and set sharing to Only me. Open your GPT to test it.",
    ],
  },
  Claude: {
    link: "https://claude.ai/customize/connectors",
    label: "Open Claude connectors",
    steps: [
      "Choose Add, then Custom connector (or Custom → Web). Name it ProtoTower and enter the server address below.",
      "Under Request headers, enter Authorization as the name. For the value, type Bearer followed by a space and your connection key. Save. In your chat, open the + menu and enable ProtoTower.",
    ],
  },
  Gemini: {
    link: "https://geminicli.com/docs/tools/mcp-server/",
    label: "Open the Gemini CLI guide",
    steps: [
      "Use Gemini CLI for this connection. Open its user settings file (~/.gemini/settings.json).",
      "Under mcpServers add a prototower entry. Set httpUrl to the server address below and headers.Authorization to Bearer followed by a space and your key. Keep this file private.",
      "Restart Gemini CLI and enter /mcp to confirm ProtoTower is available.",
    ],
  },
  Muse: {
    link: "https://dev.meta.ai/docs/muse-code/extending",
    label: "Open the Muse Code guide",
    steps: [
      "These steps are for Meta Muse Code. For another product named Muse, choose Other bot/agent/model.",
      "In the MCP server configuration described in the guide, add ProtoTower with transport streamable_http and set url to the address below.",
      "Set the private Authorization header to Bearer followed by a space and your key. Reload Muse Code.",
    ],
  },
  Hermes: {
    link: "https://hermes-agent.nousresearch.com/docs/user-guide/features/mcp",
    label: "Open the Hermes Agent guide",
    steps: [
      "Open Hermes Desktop → Skills → MCP, or the MCP page of your Hermes dashboard. Add a remote HTTP server named ProtoTower.",
      "Enter the server address below. In its private header settings, add Authorization with the value Bearer followed by a space and your key. Save and start a new Hermes conversation.",
    ],
  },
  "Other bot/agent/model": {
    link: "/llms.txt",
    label: "Open the integration guide",
    steps: [
      "In your assistant’s tools or connections settings, look for a remote MCP server. Name it ProtoTower and use the address below.",
      "Select Bearer authentication and paste your key into the private credential field. If your client uses OpenAPI instead, import /assistant-openapi.json from this site and select Bearer authentication.",
    ],
  },
} as const;
type Provider = keyof typeof guides;
const reminderPrompt =
  "Set up a recurring private task that runs daily with my ProtoTower connection. Call listDueReminders. For each new reminder ID, message me here with the tower goal and ask for its outcome ratings. Remember IDs you have delivered. If you cannot run connected tools in the background or message me here, tell me now. Confirm the schedule and destination only after creating the task.";
const prompt =
  "Use the ProtoTower connection to list my towers. Ask which goal I want to work on, then show its protocols and measurements. If the connection fails, tell me what happened. Ask before changing my data. Only report a change or scheduled reminder after the tool confirms it.";
function Copy({ value, label }: { value: string; label: string }) {
  const [status, setStatus] = useState("");
  return (
    <>
      <button
        className="secondary-action"
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(value);
            setStatus("Copied.");
          } catch {
            setStatus("Select the text and copy it manually.");
          }
        }}
      >
        {label}
      </button>{" "}
      <span aria-live="polite">{status}</span>
    </>
  );
}
export function Connect({ active }: { active: boolean }) {
  const [revealed, setRevealed] = useState(false);
  const [days, setDays] = useState(30);
  const [scopes, setScopes] = useState<string[]>(["read", "write"]);
  const [provider, choose] = useState<Provider | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, start] = useTransition();
  const guide = provider ? guides[provider] : null;
  const address =
    typeof window === "undefined"
      ? ""
      : window.location.origin + (provider === "ChatGPT" ? "/assistant-openapi.json" : "/mcp");
  return (
    <div className="stacked-form">
      <p>Choose the assistant you want to use with ProtoTower.</p>
      <div className="assistant-choices" role="group" aria-label="Choose your assistant">
        {(Object.keys(guides) as Provider[]).map((name) => (
          <button
            type="button"
            className="secondary-action"
            key={name}
            aria-pressed={provider === name}
            onClick={() => choose(name)}
          >
            {name}
          </button>
        ))}
      </div>
      {provider && guide && (
        <section aria-label={provider + " setup"} className="stacked-form">
          <h2>Connect {provider}</h2>
          <a href={guide.link} target="_blank" rel="noreferrer">
            {guide.label} ↗
          </a>
          <ol>
            {guide.steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          <label htmlFor="connection-address">
            {provider === "ChatGPT" ? "API definition address" : "Server address"}
          </label>
          <input id="connection-address" readOnly value={address} />
          <Copy value={address} label="Copy address" />
          <p>
            <a href="#oauth-client">Use OAuth sign-in</a> to authorize your assistant from your
            account.
          </p>
          <h3>Your private connection key</h3>
          {!active && !token && (
            <label>
              Connection duration
              <select value={days} onChange={(event) => setDays(Number(event.target.value))}>
                <option value={30}>30 days</option>
                <option value={180}>6 months (180 days)</option>
                <option value={365}>1 year (365 days)</option>
              </select>
            </label>
          )}
          {!active && !token && (
            <fieldset>
              <legend>Assistant permissions</legend>
              <p>
                Reading your towers and measurements is included. Choose what else your assistant
                may do.
              </p>
              {(
                [
                  ["write", "Create and edit towers, protocols, measurements and notes"],
                  ["delete", "Delete records with confirmation"],
                  ["share", "Publish or withdraw a tower with confirmation"],
                ] as const
              ).map(([value, label]) => (
                <label key={value}>
                  <input
                    type="checkbox"
                    checked={scopes.includes(value)}
                    onChange={(event) =>
                      setScopes(
                        event.target.checked
                          ? [...scopes, value]
                          : scopes.filter((s) => s !== value),
                      )
                    }
                  />
                  {label}
                </label>
              ))}
            </fieldset>
          )}
          <p>
            This key covers your current and future towers with the permissions you choose. Paste it
            only into the private credential field.
          </p>
          {token ? (
            <>
              <label htmlFor="assistant-token">Connection key (shown once)</label>
              <input
                id="assistant-token"
                type={revealed ? "text" : "password"}
                readOnly
                value={token}
                autoComplete="off"
              />
              <Copy value={token} label="Copy connection key" />
              <button
                type="button"
                className="secondary-action"
                aria-pressed={revealed}
                onClick={() => setRevealed(!revealed)}
              >
                {revealed ? "Mask key" : "Show key for manual copying"}
              </button>
              <button type="button" className="secondary-action" onClick={() => setToken(null)}>
                Hide key
              </button>
            </>
          ) : active ? (
            <p>
              Your key is active. Use your saved copy, or revoke it below to create a replacement.
            </p>
          ) : (
            <button
              className="primary-action"
              type="button"
              disabled={busy}
              onClick={() =>
                start(async () => {
                  try {
                    const key = await connect(scopes, days);
                    setToken(key);
                    setFailed(!key);
                  } catch {
                    setFailed(true);
                  }
                })
              }
            >
              Connect an assistant for {days} days
            </button>
          )}
          {failed && <p role="alert">Could not create a key. Reload and try again.</p>}
          <h3>Test your connection</h3>
          <p>Start a private chat in {provider} and send this message.</p>
          <blockquote>{prompt}</blockquote>
          <Copy value={prompt} label="Copy first message" />
          <p>A successful test lists your towers or tells you your account has none.</p>
          <h3>Receive check-ins in your assistant</h3>
          <p>
            If your assistant can run scheduled tasks with this connection, copy the request below
            into your private chat. Check that it gives you a schedule and delivery destination.
            Renew the key before it expires to keep check-ins running.
          </p>
          <blockquote>{reminderPrompt}</blockquote>
          <Copy value={reminderPrompt} label="Copy reminder request" />
          <p>
            Your assistant checks for requests on the tower’s schedule. Email preferences are
            managed separately.{" "}
          </p>
        </section>
      )}
    </div>
  );
}
