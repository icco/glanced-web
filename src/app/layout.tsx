import "./globals.css"

import { Footer } from "@icco/react-common/Footer"
import { ThemeProvider } from "@icco/react-common/ThemeProvider"
import { WebVitals } from "@icco/react-common/WebVitals"
import type { Metadata } from "next"
import { Roboto, Roboto_Slab } from "next/font/google"
import { headers } from "next/headers"
import Link from "next/link"
import type { ReactNode } from "react"
import { Toaster } from "sonner"

import { Header } from "@/components/Header"
import { getToken } from "@/lib/session"
import { legalLinks, site } from "@/lib/site"

const roboto = Roboto({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-roboto",
})
const robotoSlab = Roboto_Slab({
  subsets: ["latin"],
  variable: "--font-roboto-slab",
})

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: site.name, template: `%s | ${site.name}` },
  description: site.description,
  icons: { icon: "/icon.svg" },
  openGraph: {
    type: "website",
    title: site.name,
    description: site.description,
    siteName: site.name,
  },
  twitter: { card: "summary", title: site.name, description: site.description },
}

export default async function RootLayout({
  children,
}: {
  children: ReactNode
}) {
  const signedIn = (await getToken()) !== null
  const nonce = (await headers()).get("x-nonce") ?? undefined
  return (
    <html
      lang="en"
      className={`${roboto.variable} ${robotoSlab.variable}`}
      suppressHydrationWarning
    >
      <body className="flex min-h-screen flex-col bg-base-100 font-sans text-base-content antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded focus:bg-base-100 focus:p-4"
        >
          Skip to content
        </a>
        <ThemeProvider nonce={nonce}>
          <Header signedIn={signedIn} />
          {site.analyticsPath && (
            <WebVitals analyticsPath={site.analyticsPath} />
          )}
          <main id="main" tabIndex={-1} className="flex-1">
            {children}
          </main>
          <nav
            aria-label="Legal"
            className="flex justify-center gap-6 pt-12 text-sm text-base-content/70"
          >
            {legalLinks.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="hover:text-base-content"
              >
                {l.name}
              </Link>
            ))}
          </nav>
          <Footer sourceRepo={site.repository} {...site.footer} />
          <Toaster theme="system" position="bottom-right" />
        </ThemeProvider>
      </body>
    </html>
  )
}
