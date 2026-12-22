import config from "@/lib/config";

// Canonical public origin for metadata, sitemap and structured data.
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || config.auth.url).replace(/\/$/, "");

export const absoluteUrl = (path = "/") => `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
