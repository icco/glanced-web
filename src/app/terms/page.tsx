import type { Metadata } from "next"
import Link from "next/link"

import { LEGAL_EMAIL, LEGAL_ENTITY, LegalPage } from "@/components/LegalPage"

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "Terms for using Glanced.",
  alternates: { canonical: "/terms" },
}

export default function TermsPage() {
  return (
    <LegalPage title="Terms of Service">
      <p>
        These terms cover your use of Glanced, run by {LEGAL_ENTITY}. By
        creating an account or using Glanced you agree to them.
      </p>

      <h2>Your account</h2>
      <p>
        Keep your password safe. You are responsible for activity on your
        account. You must be at least 13 years old to use Glanced.
      </p>

      <h2>Your content</h2>
      <p>
        You own the cards and lines you put in Glanced. You give us a limited
        license to store and show that content only to run the service, as our{" "}
        <Link href="/privacy">Privacy Policy</Link> describes.
      </p>

      <h2>Acceptable use</h2>
      <p>
        Do not use Glanced to break the law, abuse or overload the API, or try
        to reach other people&apos;s data.
      </p>

      <h2>Price</h2>
      <p>Glanced is free. If that changes, we will say so here first.</p>

      <h2>Termination</h2>
      <p>
        You can stop using Glanced and delete your account at any time. We may
        suspend accounts that break these terms.
      </p>

      <h2>Disclaimer and liability</h2>
      <p>
        Glanced is provided &quot;as is&quot; without warranties of any kind.
        Keep your own copy of anything you cannot afford to lose. To the maximum
        extent the law allows, we are not liable for any loss arising from your
        use of Glanced.
      </p>

      <h2>Governing law</h2>
      <p>These terms are governed by the laws of the State of Delaware, USA.</p>

      <h2>Changes and contact</h2>
      <p>
        We will post changes on this page and update the date above. Questions:{" "}
        <a href={`mailto:${LEGAL_EMAIL}`}>{LEGAL_EMAIL}</a>.
      </p>
    </LegalPage>
  )
}
