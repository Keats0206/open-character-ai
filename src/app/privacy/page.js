import PublicHeader from "@/components/public/PublicHeader";
export default function Privacy() {
  return (
    <>
      <PublicHeader />
      <article className="mx-auto p-8 max-w-2xl space-y-5">
        <h1 className="text-3xl font-bold">Privacy and chat data</h1>
        <p>
          Opening choices run in your browser. Continuing saves the scene, any
          added details and your messages to your account. RoleLM sends
          conversation context to the AI provider to generate replies. Avoid
          sharing sensitive information.
        </p>
        <p>
          Google handles Google sign-in. Stripe processes credit purchases.
          Private chats are excluded from our public library and sitemap.
        </p>
        <p>
          Free replies are supported by contextual ads from Gravity. When ads
          are on, Gravity can receive up to four recent messages, account and
          chat identifiers, and device and network details. We remove email
          addresses and long numbers first, and skip ads when messages are
          flagged as sensitive. Gravity may keep and use what it receives under
          its own <a className="underline" href="https://trygravity.com/privacy">privacy policy</a>.
          Ad views and clicks are tracked. You can turn this off at any time in
          a chat under Reply style. Ads are not shown in the EEA, the UK or
          Switzerland, on replies paid for with credits, or when you use your
          own API key.
        </p>
        <p>
          To check messages before showing an ad, we send them to OpenAI’s
          moderation service.
        </p>
        <p>
          Vercel Web Analytics counts visits and referrers on public pages. In
          chats, it only counts ad views and clicks and where the ad appeared,
          never the chat address or message text.
        </p>
        <p>
          We use Google Analytics to count visits and actions such as starting
          a story or reaching the daily limit. It never receives message text
          or chat addresses. Analytics cookies are off by default in the EEA,
          the UK and Switzerland, and we do not use Google’s advertising
          features.
        </p>
        <p>
          We use browser storage for a random visitor ID, last visit date, your
          ad and age choices, and a pending story during sign-in. Our event logs
          record public page paths, search referral category and interactions
          without message text. Clear site data to reset browser identifiers.
        </p>
        <p>RoleLM is for adults aged 18 and over.</p>
      </article>
    </>
  );
}
