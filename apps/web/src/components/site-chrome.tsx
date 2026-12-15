import { signOut } from "@/app/account/actions";
import { getVerifiedPrincipal } from "@/lib/auth";
import { createServerAccountProfileRepository } from "@/lib/account-profile";
import Link from "next/link";
import type { ReactNode } from "react";

async function AccountNavigation(): Promise<ReactNode> {
  const result = await getVerifiedPrincipal();
  if (result.status === "available" && result.principal.kind === "authenticated") {
    const profile = await (await createServerAccountProfileRepository()).get();
    const label =
      profile.status === "available" ? (profile.value?.pseudonym ?? "Account") : "Account";
    return (
      <details className="account-menu">
        <summary>{label}</summary>
        <div className="account-menu-panel">
          <Link className="nav-link" href="/account">
            Account settings
          </Link>
          <form action={signOut}>
            <button className="nav-link account-menu-action" type="submit">
              Sign out
            </button>
          </form>
        </div>
      </details>
    );
  }
  return (
    <Link className="nav-link" href="/sign-in">
      Sign in
    </Link>
  );
}

export async function SiteHeader(props: Readonly<{ status?: ReactNode }>): Promise<ReactNode> {
  return (
    <nav className="site-nav" aria-label="Primary navigation">
      <Link className="wordmark" href="/">
        <span className="brand-mark" aria-hidden="true">
          <span />
          <span />
          <span />
        </span>
        ProtoTower
      </Link>
      <div className="nav-actions">
        <Link className="nav-link" href="/explore">
          Public towers
        </Link>
        <Link className="nav-link" href="/protocols">
          Protocols
        </Link>
        <Link className="nav-link" href="/towers">
          My towers
        </Link>
        <AccountNavigation />
        {props.status && <span className="nav-context">{props.status}</span>}
      </div>
    </nav>
  );
}

export function SiteFooter(): ReactNode {
  return (
    <footer>
      <div>
        <span>ProtoTower</span>
        <span>Goal towers · Versioned educational protocols</span>
      </div>
      <nav className="footer-links" aria-label="Site information">
        <Link href="/our-approach">Our Approach</Link>
        <Link href="/privacy">Privacy</Link>
      </nav>
    </footer>
  );
}
