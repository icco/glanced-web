import Link from "next/link"
import type { ReactNode } from "react"

export const LEGAL_ENTITY = "Time Climbers LLC"
export const LEGAL_EMAIL = "nat@natwelch.com"
export const LEGAL_UPDATED = "December 2, 2026"

export function LegalPage({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-8 md:px-6">
      <Link
        href="/"
        className="mb-8 inline-flex items-center gap-2 text-base-content/70 hover:text-base-content"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="h-4 w-4"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M19 12H5M12 19l-7-7 7-7" />
        </svg>
        Back to Glanced
      </Link>
      <h1 className="mb-2 text-3xl font-bold">{title}</h1>
      <p className="mb-10 text-sm text-base-content/60">
        Last updated {LEGAL_UPDATED}
      </p>
      <div className="space-y-6 text-base-content/80 [&_a]:link [&_a]:link-primary [&_h2]:mt-10 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-base-content [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-6">
        {children}
      </div>
    </div>
  )
}
