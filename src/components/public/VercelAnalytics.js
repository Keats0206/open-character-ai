"use client";

import { Analytics } from "@vercel/analytics/next";
import { filterVercelEvent } from "@/lib/vercel-events";

export default function VercelAnalytics() {
  return <Analytics beforeSend={filterVercelEvent} />;
}
