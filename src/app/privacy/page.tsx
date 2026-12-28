import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";
import { CONTACT_EMAIL, SITE_NAME } from "@/lib/brand";

export const metadata: Metadata = { title: "Privacy policy" };

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy policy" updated="6 December 2026">
      <p>
        {SITE_NAME} (&quot;we&quot;) is run by Hosni Rachmani, Indonesia. Contact:{" "}
        <a className="underline" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
      </p>
      <section>
        <h2>What we collect</h2>
        <ul>
          <li>Your email address, and your name and profile picture if you sign in with Google, so you can sign in.</li>
          <li>The screenshots you upload, and the apps, tags, notes and flows you add to them.</li>
          <li>Basic technical logs (IP address, browser, pages requested) kept by our hosting providers to run and secure the service.</li>
        </ul>
      </section>
      <section>
        <h2>What we don&apos;t do</h2>
        <ul>
          <li>We don&apos;t sell your data or use it for advertising.</li>
          <li>We don&apos;t use your screenshots to train AI models.</li>
          <li>
            Your library is private. Other people can&apos;t see your screenshots, apps, notes or flows. Tag names you create are
            shared with everyone, so don&apos;t put private information in them.
          </li>
        </ul>
      </section>
      <section>
        <h2>Who processes it</h2>
        <ul>
          <li>Supabase (database, sign-in, file storage), hosted in Tokyo, Japan.</li>
          <li>Vercel (web hosting).</li>
          <li>Google, only if you choose to sign in with Google.</li>
        </ul>
      </section>
      <section>
        <h2>How long we keep it</h2>
        <p>Until you delete it or ask us to delete your account. Backups may hold deleted data for up to 30 days.</p>
      </section>
      <section>
        <h2>Your choices</h2>
        <p>
          You can delete screenshots at any time, and ask us at the email above to export or delete everything we hold about
          you. We&apos;ll reply within 30 days.
        </p>
      </section>
      <section>
        <h2>Cookies</h2>
        <p>We use only the cookies needed to keep you signed in and to remember your light or dark theme.</p>
      </section>
      <section>
        <h2>Changes</h2>
        <p>If this policy changes in a way that matters, we&apos;ll update the date above and tell signed-in users.</p>
      </section>
    </LegalPage>
  );
}
