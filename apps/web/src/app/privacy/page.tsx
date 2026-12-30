import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { getServerEnvironment } from "@/lib/runtime";
import Link from "next/link";

export const metadata = {
  title: "Privacy",
  description: "How ProtoTower handles account and tower data.",
};

export default function PrivacyPage() {
  const supportEmail = getServerEnvironment().PUBLIC_SUPPORT_EMAIL;

  return (
    <main id="main-content">
      <SiteHeader />
      <article className="legal-shell">
        <p className="eyebrow">Plain-language data notice</p>
        <h1>Your privacy on ProtoTower.</h1>
        <p className="legal-lede">
          Your towers start private. You choose which tower plans to publish. It does not sell
          personal data or use advertising, behavioral analytics, outcomes scoring, or AI profiling.
        </p>

        <section>
          <h2>What is handled</h2>
          <ul>
            <li>Your account email address is held by the authentication provider.</li>
            <li>
              ProtoTower stores private tower titles, selected protocol versions, and dates you
              deliberately record as practiced.
            </li>
            <li>
              Short-lived authentication cookies keep you signed in. Operational logs are designed
              to exclude email addresses, tower content, tokens, and practice details.
            </li>
          </ul>
        </section>

        <section>
          <h2>What sharing makes public</h2>
          <p>
            Publishing lists a copy of your tower in the public directory. Anyone can read its goal,
            group, protocol titles and instructions, measurement names, and your pseudonym if
            selected. Check-in values, practice history, and personal notes stay private. Make the
            tower private to remove the public page. Other people may have saved a copy while it was
            public.
          </p>
        </section>
        <section>
          <h2>Optional WHOOP pilot</h2>
          <p>
            With permission, ProtoTower reads sleep and recovery for a private 30-day review and a
            14-day baseline. We process readings on demand without saving them to our database or
            sharing them with other users, assistants or analytics. We keep encrypted credentials,
            dates and tower selections until disconnection, pilot cleanup or account deletion.
            Disconnect under Account to clear these and request revocation. You can also revoke
            access in WHOOP. Manual entries remain separate.
          </p>
        </section>
        <section>
          <h2>Why and where</h2>
          <p>
            We use this information to run ProtoTower and secure your account. Cloudflare hosts the
            application, Supabase provides authentication and database storage, and Resend delivers
            authentication email. Email link and open tracking remain disabled.
          </p>
        </section>

        <section>
          <h2>Retention and deletion</h2>
          <p>
            Account data is retained while your account remains active. You may request deletion at
            any time. A verified request will be completed within seven calendar days, including the
            authentication record, towers, tower membership, and practice history, subject only to a
            temporary provider backup lifecycle.
          </p>
          <p>
            Read the <Link href="/account-deletion">account deletion process</Link> for the exact
            steps.
          </p>
        </section>

        <section>
          <h2>Contact</h2>
          {supportEmail ? (
            <p>
              Privacy and deletion requests: <a href={`mailto:${supportEmail}`}>{supportEmail}</a>.
            </p>
          ) : (
            <p>Use the published ProtoTower support channel for privacy or deletion requests.</p>
          )}
        </section>
      </article>
      <SiteFooter />
    </main>
  );
}
