import "./globals.css";
import { Providers } from "./providers";
import VercelAnalytics from "@/components/public/VercelAnalytics";
import Analytics from "@/components/public/Analytics";
import { SITE_URL } from "@/lib/site";

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: "RoleLM | AI Roleplay",
  description: "Choose a role, set the scene, and start a conversation. Create your own AI roles or explore the RoleLM library.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="h-full scroll-smooth">
      <body
        className="min-h-full antialiased bg-bg-page text-primary-text"
      >
        <Providers>
          <main className="relative z-10 flex-1 flex flex-col">{children}</main>
        </Providers>
        <Analytics />
        <VercelAnalytics />
      </body>
    </html>
  );
}

