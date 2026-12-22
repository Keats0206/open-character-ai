import { absoluteUrl } from "@/lib/site";

// Chat threads are kept out of the index with a noindex tag (src/app/[character_name]/layout.js)
// rather than a Disallow, so crawlers can actually read that tag.
export default function robots() {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/login", "/create"] },
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
