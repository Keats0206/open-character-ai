import {library} from "@/lib/library";
import { listActiveHubs, listSeoCharacters } from "@/lib/seo-characters";
import { absoluteUrl } from "@/lib/site";

// Only curated, reviewed pages. Chats and user-created characters are not listed.
export default function sitemap() {
  const characters = listSeoCharacters();
  const latest = characters.map((c) => c.generatedAt).sort().at(-1);
  return [
    ...["/scenarios", ...library.map(p=>p.path)].map(path=>({url:absoluteUrl(path)})),
    { url: absoluteUrl("/"), changeFrequency: "weekly", priority: 1 },
    { url: absoluteUrl("/characters"), lastModified: latest, changeFrequency: "weekly", priority: 0.9 },
    ...listActiveHubs().map((h) => ({
      url: absoluteUrl(`/characters/tag/${h.tag}`),
      lastModified: latest,
      changeFrequency: "weekly",
      priority: 0.8,
    })),
    ...characters.map((c) => ({
      url: absoluteUrl(`/characters/${c.slug}`),
      lastModified: c.generatedAt,
      changeFrequency: "monthly",
      priority: 0.7,
    })),
  ];
}
