import type { Metadata, Viewport } from "next";
import { Gasoek_One, Onest } from "next/font/google";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { AGENT_LINKS, SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/brand";
import { ThemeProvider } from "@/components/theme-provider";
import { LazyToaster } from "@/components/lazy";
import { Roller } from "@/components/motion";
import "./globals.css";

const body = Onest({
  variable: "--font-body",
  subsets: ["latin"],
});

// Headlines: its letters are cut with the same thin slits as the logo.
const shout = Gasoek_One({
  variable: "--font-shout",
  weight: "400",
  subsets: ["latin"],
});

const description = SITE_DESCRIPTION;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: SITE_NAME, template: `%s · ${SITE_NAME}` },
  description,
  alternates: { types: AGENT_LINKS },
  openGraph: { type: "website", siteName: SITE_NAME, title: SITE_NAME, description, url: "/" },
  twitter: { card: "summary_large_image", title: SITE_NAME, description },
};

export const viewport: Viewport = {
  themeColor: "#d8f04a",
};

export default function RootLayout({ children, modal }: Readonly<{ children: React.ReactNode; modal: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${body.variable} ${shout.variable}`}>
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false} disableTransitionOnChange>
          <div className="flex min-h-dvh flex-col">
            <SiteHeader />
            {children}
            <SiteFooter />
          </div>
          {modal}
          <Roller />
          <LazyToaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
