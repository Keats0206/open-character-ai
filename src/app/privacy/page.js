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
          If you enable contextual ads, Gravity can receive up to four recent
          messages, account and chat identifiers, device and network details.
          Views and clicks may be tracked. Uncheck the box to stop future
          requests. The choice resets when the chat page reloads.
        </p>
        <p>
          We use browser storage for a random visitor ID, last visit date and
          pending story during sign-in. Our event logs record public page paths,
          search referral category and interactions without message text. Clear
          site data to reset browser identifiers.
        </p>
      </article>
    </>
  );
}
