import { SiteHeader } from "@icco/react-common/SiteHeader"
import Link from "next/link"

import { signedInLinks, signedOutLinks, site } from "@/lib/site"

export function Header({ signedIn }: { signedIn: boolean }) {
  return (
    <SiteHeader
      links={signedIn ? signedInLinks : signedOutLinks}
      brand={
        <Link
          href="/"
          aria-label={`${site.name} home`}
          className="flex items-center gap-3 font-semibold"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 64 64"
            className="size-8 fill-none stroke-current"
            strokeWidth="4"
            strokeLinecap="round"
          >
            <rect x="8" y="8" width="48" height="48" rx="8" />
            <circle cx="20" cy="24" r="3" />
            <path d="M28 24h16M20 34h0M28 34h16M20 44h0M28 44h10" />
          </svg>
          <span className="header text-xl">{site.name}</span>
        </Link>
      }
    />
  )
}
