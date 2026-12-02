// language: TypeScript, file: app/layout.tsx, target: Next.js 15
import type { Metadata } from "next";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { UnhandledEventGuard } from "@/components/unhandled-event-guard";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "larpcode — prompts, agentes e conhecimento em aberto",
    template: "%s · larpcode",
  },
  description:
    "Descubra, publique e compartilhe prompts, jailbreaks de estudo, system prompts, agentes e workflows de IA.",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon.png", type: "image/png" },
    ],
    apple: [{ url: "/apple-icon.png", type: "image/png" }],
    shortcut: ["/favicon.ico"],
  },
  openGraph: {
    title: "larpcode",
    description: "Prompts, agentes e conhecimento em aberto.",
    type: "website",
    siteName: "larpcode",
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className="dark" suppressHydrationWarning>
      <body className="min-h-screen bg-ink-950 font-sans text-zinc-200 antialiased">
        <UnhandledEventGuard />
        <div className="flex min-h-screen flex-col">
          <SiteHeader />
          <main className="flex-1 animate-fade-in">{children}</main>
          <SiteFooter />
        </div>
      </body>
    </html>
  );
}
