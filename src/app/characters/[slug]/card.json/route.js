import { exportCharacterCard } from "@/lib/character-card";
import { getSeoCharacter, listSeoCharacters, toCharacterRecord } from "@/lib/seo-characters";

export function generateStaticParams() {
  return listSeoCharacters().map((c) => ({ slug: c.slug }));
}

// SillyTavern V2 card for a curated character, built from the repo data (no DB read).
export async function GET(_req, { params }) {
  const { slug } = await params;
  const c = getSeoCharacter(slug);
  if (!c) return new Response("Not found", { status: 404 });

  const card = exportCharacterCard(toCharacterRecord(c));
  return new Response(JSON.stringify(card, null, 2), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="${c.slug}.json"`,
      "X-Robots-Tag": "noindex",
    },
  });
}
