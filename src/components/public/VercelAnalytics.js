"use client";

import { Analytics } from "@vercel/analytics/next";
import { cleanPath } from "@/lib/ga";

// Visits and referrers for public pages only. Private chat pages are never reported.
const publicPagesOnly = (event) => (cleanPath(new URL(event.url).pathname) === "/chat" ? null : event);

export default function VercelAnalytics() {
  return <Analytics beforeSend={publicPagesOnly} />;
}
