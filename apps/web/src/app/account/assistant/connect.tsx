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
    link: "https://chatgpt.com/plugins",
    label: "Open ChatGPT Plugins",
    steps: [
      "In Plugins select +, then Add custom MCP server. Name it ProtoTower and paste the server address below.",
      "Choose OAuth. Copy the callback address ChatGPT shows into Connect using OAuth sign-in below. Copy the resulting client ID and secret into ChatGPT’s matching fields.",
      "Save, sign in to ProtoTower, choose permissions, then install the plugin. In a private Work chat, type @ and select ProtoTower.",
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
const reminderSetup: Record<Provider, string> = {
  "Grok Bot":
    "Open a private Grok Bot conversation with ProtoTower enabled and ask it to create a routine. Confirm that the routine can use the connector and deliver to this conversation.",
  ChatGPT:
    "Open a private Work chat on ChatGPT web, or select Cloud in the desktop app. Enable ProtoTower and ask ChatGPT to subscribe to your check-ins.",
  Claude:
    "In Claude Cowork, enable the ProtoTower connector in a scheduled task. Choose a daily time and enable task notifications. Keep the desktop app available if the task runs locally.",
  Gemini:
    "This connection uses Gemini CLI. Use a scheduled runner with access to that CLI and a private messaging destination. A schedule in the Gemini mobile app does not automatically have access to CLI connections.",
  Muse: "For Meta Muse Code, use a scheduled headless run with the same MCP connection and a private delivery channel. Ask the agent to identify the destination before enabling the schedule.",
  Hermes:
    "Send the request from your private Hermes conversation. Keep the Hermes gateway running and have the scheduled job deliver to its originating chat.",
  "Other bot/agent/model":
    "Use your assistant’s scheduled tasks or an always-on runner with access to this connection. Choose a private destination where you can reply.",
};
const pullPrompt =
  "Create a daily task using my ProtoTower connection. Run listDueReminders now and each day. If there are no check-ins, stay quiet. For each new reminder ID, send me the goal and requested measurements privately. Deduplicate by ID and call acknowledgeReminder after the message is delivered. Wait for my answers before logging values. Tell me the saved task name, next run and private destination, or which capability is missing.";
const pushPrompt =
  "Subscribe this private Work chat to ProtoTower’s tower.checkin_due event. When it arrives, read the due reminder and tower, ask me for the requested measurements here, and wait for my answers before logging values. Deliver each reminder ID once. Confirm that the subscription is active, or tell me which setup step failed.";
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
  const address = typeof window === "undefined" ? "" : window.location.origin + "/mcp";
  const reminderPrompt = provider === "ChatGPT" ? pushPrompt : pullPrompt;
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
          <label htmlFor="connection-address">Server address</label>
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
          <p>{reminderSetup[provider]}</p>
          <blockquote>{reminderPrompt}</blockquote>
          <Copy value={reminderPrompt} label="Copy reminder request" />
          <p>
            For a three-month follow-up, choose a 6-month or 1-year key, or connect with OAuth. Your
            tower determines when the check-in is due. You can manage email reminders separately.
          </p>
        </section>
      )}
    </div>
  );
}
