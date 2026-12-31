import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

// A per-response CSP nonce requires every document to be rendered for that request.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    default: "ProtoTower",
    template: "%s · ProtoTower",
  },
  icons: {
    icon: [
      { url: "/favicon.png", type: "image/png", sizes: "96x96" },
      { url: "/favicon.svg", type: "image/svg+xml", sizes: "any" },
    ],
    apple: { url: "/apple-touch-icon.png", type: "image/png", sizes: "180x180" },
  },
  description: "Stack two or more protocols around one goal and track what changes.",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body>
        <a className="skip-link" href="#main-content">
          Skip to main content
        </a>
        {children}
      </body>
    </html>
  );
}
