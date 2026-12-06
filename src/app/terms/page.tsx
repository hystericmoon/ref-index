import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";
import { SITE_NAME } from "@/lib/brand";

export const metadata: Metadata = { title: "Terms of use" };

export default function TermsPage() {
  return (
    <LegalPage title="Terms of use" updated="6 December 2026">
      <section>
        <h2>Using {SITE_NAME}</h2>
        <p>
          {SITE_NAME} helps you collect and organise screenshots of interfaces for reference, and links to design galleries. You
          need an account for the library. Keep your sign-in secure; you&apos;re responsible for what happens under your account.
        </p>
      </section>
      <section>
        <h2>Your content</h2>
        <p>
          You keep the rights you have in what you upload. You give us permission to store, process and display it to you so the
          service works. Only upload screenshots you&apos;re allowed to keep for reference, and nothing illegal, harmful or that
          infringes someone else&apos;s rights. We may remove content or close accounts that break these terms.
        </p>
      </section>
      <section>
        <h2>The directory</h2>
        <p>
          The directory lists websites, apps and galleries run by other people, with links to them. We don&apos;t own or control
          those sites, and listing one isn&apos;t an endorsement. Names and trademarks belong to their owners. If you own a listed
          site and want it changed or removed, contact{" "}
          <a className="underline" href="mailto:hosnirachmani@gmail.com">hosnirachmani@gmail.com</a>.
        </p>
      </section>
      <section>
        <h2>No warranty</h2>
        <p>
          The service is provided as is. We try to keep it running and your data safe, but we can&apos;t promise it will always be
          available or error-free. Keep your own copies of anything important.
        </p>
      </section>
      <section>
        <h2>Liability</h2>
        <p>
          To the extent the law allows, we aren&apos;t liable for indirect or consequential losses, and our total liability is
          limited to USD 0 for the free service.
        </p>
      </section>
      <section>
        <h2>Ending</h2>
        <p>
          You can stop using {SITE_NAME} and ask us to delete your account at any time. We may suspend or end the service with
          reasonable notice.
        </p>
      </section>
      <section>
        <h2>Law</h2>
        <p>These terms are governed by the laws of Indonesia.</p>
      </section>
      <section>
        <h2>Contact</h2>
        <p>
          <a className="underline" href="mailto:hosnirachmani@gmail.com">hosnirachmani@gmail.com</a>
        </p>
      </section>
    </LegalPage>
  );
}
