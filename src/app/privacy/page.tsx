import type { Metadata } from "next"

import { LEGAL_EMAIL, LEGAL_ENTITY, LegalPage } from "@/components/LegalPage"

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "What Glanced stores and what it does with it.",
  alternates: { canonical: "/privacy" },
}

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy">
      <p>
        Glanced is run by {LEGAL_ENTITY} (&quot;we&quot;, &quot;us&quot;). This
        policy explains what we store when you use the Glanced website, Android
        app, and API, and what we do with it.
      </p>

      <h2>What we store</h2>
      <ul>
        <li>Account data: your email address and a hash of your password.</li>
        <li>
          Content: your cards and their lines, including each line&apos;s text
          and signal and each day&apos;s rating.
        </li>
        <li>
          Sessions: a record of each signed-in browser or phone, with its user
          agent.
        </li>
        <li>Server logs used to keep the service running.</li>
      </ul>
      <p>
        The Android app keeps your cards on your phone. If you never sign in,
        nothing leaves the phone.
      </p>

      <h2>How we use it</h2>
      <p>
        We use your data only to run Glanced: storing your cards and syncing
        them between your devices. There is no billing, no AI processing, and no
        advertising. We do not sell your data.
      </p>

      <h2>Where it lives</h2>
      <p>
        Glanced runs on a server we operate. No other company processes your
        data.
      </p>

      <h2>Retention and deletion</h2>
      <p>
        We keep your data while your account exists. Deleting your account on
        the <a href="/account">account page</a> deletes your cards, lines,
        sessions, and account right away. You can also email{" "}
        <a href={`mailto:${LEGAL_EMAIL}`}>{LEGAL_EMAIL}</a>.
      </p>

      <h2>Your rights</h2>
      <p>
        You can ask for access to, correction of, export of, or deletion of your
        data by emailing <a href={`mailto:${LEGAL_EMAIL}`}>{LEGAL_EMAIL}</a>.
      </p>

      <h2>Changes</h2>
      <p>We will post changes on this page and update the date above.</p>
    </LegalPage>
  )
}
