import type { NavLink } from "@icco/react-common/SiteHeader"

export const site = {
  name: "Glanced",
  description: "Analog-style daily task cards: Today, Next, and Someday.",
  url: "https://glanced.timeclimbers.com",
  repository: "https://github.com/icco/glanced-web",
  analyticsPath: "",
  footer: {
    showRecurseCenter: true,
    // The shared footer's privacy link points at natwelch.com; Glanced links its own above the footer.
    showPrivacyPolicy: false,
    showSocial: false,
    showRecurseRing: false,
    showXXIIVVRing: false,
  },
} as const

// Account, sign-in, and sign-up are served by glanced-api, so prefetching them as Next routes would fail.
export const signedInLinks: NavLink[] = [
  { name: "Today", href: "/" },
  { name: "Archive", href: "/archive" },
  { name: "Account", href: "/account", prefetch: false },
]

export const signedOutLinks: NavLink[] = [
  { name: "Sign in", href: "/login", prefetch: false },
  { name: "Sign up", href: "/signup", prefetch: false },
]

export const legalLinks = [
  { name: "Privacy", href: "/privacy" },
  { name: "Terms", href: "/terms" },
] as const
