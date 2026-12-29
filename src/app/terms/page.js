import Link from "next/link";
import PublicHeader from "@/components/public/PublicHeader";

export const metadata = {
  title: "Terms of Service",
  description: "The rules for using RoleLM: who can use it, what is allowed, and how AI characters, ads and credits work.",
  alternates: { canonical: "/terms" },
};

function Section({ title, children }) {
  return (
    <section className="space-y-3">
      <h2 className="text-xl font-semibold">{title}</h2>
      {children}
    </section>
  );
}

export default function Terms() {
  return (
    <>
      <PublicHeader />
      <article className="mx-auto p-8 max-w-2xl space-y-8">
        <header className="space-y-3">
          <h1 className="text-3xl font-bold">Terms of Service</h1>
          <p>Last updated: December 22, 2026</p>
          <p>By using RoleLM, you agree to these terms. If you do not agree, please do not use it.</p>
        </header>

        <Section title="Who can use RoleLM">
          <p>
            You must be at least 18 years old. You are responsible for what happens in your account and for keeping
            your sign-in and any API key you add secure.
          </p>
        </Section>

        <Section title="Characters are AI">
          <p>
            Characters are fictional and their replies are written by AI, not by a person. Replies can be wrong, made
            up or upsetting. Do not rely on them for medical, legal, financial, safety or other professional advice.
          </p>
          <p>If you are in danger or thinking about harming yourself, contact your local emergency services.</p>
        </Section>

        <Section title="What is not allowed">
          <p>Do not use RoleLM to:</p>
          <ul className="list-disc pl-6 space-y-2">
            <li>create sexual content involving anyone under 18, or sexually explicit content of any kind</li>
            <li>harass, threaten, defraud or impersonate real people, or share their private information</li>
            <li>plan, encourage or get help with illegal acts, violence or self-harm</li>
            <li>upload or create content that infringes someone else’s rights</li>
            <li>break, overload or scrape the service, get around its limits, or click ads you have no interest in</li>
          </ul>
          <p>We may remove content, limit features, or suspend accounts that break these rules.</p>
        </Section>

        <Section title="Your content">
          <p>
            You keep any rights you have in the messages, characters and images you add. You allow us to store,
            process and display them as needed to run RoleLM, including sending them to our AI provider to generate
            replies. If you make a character public, other people can see it and chat with it.
          </p>
          <p>
            Between you and us, you may use the replies you receive, subject to these terms and the law. Other people
            may receive similar replies.
          </p>
        </Section>

        <Section title="Free replies and ads">
          <p>
            RoleLM includes a limited number of free replies each day, supported by ads. Limits can change, and free
            replies may be unavailable when the site is busy. Ads are labeled “Sponsored”. Advertisers are responsible
            for their own products and websites.
          </p>
        </Section>

        <Section title="Credits">
          <p>
            When credit packs are offered, the price and number of credits are shown before you pay. Payments are
            handled by Stripe. Credits can only be used on RoleLM and have no cash value. This does not affect any
            refund rights you have by law.
          </p>
        </Section>

        <Section title="Your own API key">
          <p>
            If you add your own API key, your provider’s terms apply and you pay any charges from that provider.
          </p>
        </Section>

        <Section title="Privacy">
          <p>
            Our <Link href="/privacy" className="underline">privacy page</Link> explains what we collect and who
            receives it.
          </p>
        </Section>

        <Section title="Availability and liability">
          <p>
            RoleLM is provided “as is”. We do not promise that it will always be available, error-free or suitable for
            a particular purpose, and we may change or end any part of it. Export any chats you want to keep.
          </p>
          <p>
            As far as the law allows, we are not liable for indirect or consequential losses, or for losses caused by
            relying on AI replies. Nothing in these terms limits rights or liability that cannot be limited by law.
          </p>
        </Section>

        <Section title="Changes to these terms">
          <p>
            We may update these terms and will change the date at the top when we do. If you keep using RoleLM after an
            update, the new terms apply. You can stop using RoleLM at any time.
          </p>
        </Section>
      </article>
    </>
  );
}
