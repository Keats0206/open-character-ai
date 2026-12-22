import Link from "next/link";
import { listActiveHubs, getSeoCharactersByTag, listSeoCharacters } from "@/lib/seo-characters";
import PublicHeader from "@/components/public/PublicHeader";
import Breadcrumbs from "@/components/public/Breadcrumbs";
import CharacterTile from "@/components/public/CharacterTile";
import Footer from "@/components/Footer";

export const metadata = {
  title: { absolute: "AI Character Chat: Original Characters to Roleplay With | MuseGen" },
  description:
    "Browse original AI characters by genre: anime, fantasy, sci-fi, villains, mystery, slice of life and AI dungeon masters. Read a sample chat, then start your own story.",
  alternates: { canonical: "/characters" },
};

export default function CharactersIndex() {
  const hubs = listActiveHubs();
  const total = listSeoCharacters().length;

  return (
    <div className="min-h-dvh flex flex-col bg-bg-page text-primary-text">
      <PublicHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-8">
        <Breadcrumbs items={[{ name: "Characters", href: "/characters" }]} />
        <h1 className="mt-6 text-2xl font-black tracking-tight sm:text-3xl">AI characters to chat with</h1>
        <p className="mt-2 max-w-2xl text-secondary-text">
          {total} original characters, each with a personality, a starting scene and a real sample conversation. Pick a genre or jump straight in.
        </p>

        {hubs.map((hub) => {
          const chars = getSeoCharactersByTag(hub.tag);
          return (
            <section key={hub.tag} className="mt-10">
              <div className="flex items-baseline justify-between gap-4">
                <h2 className="text-lg font-bold">
                  <Link href={`/characters/tag/${hub.tag}`} className="hover:text-primary transition">{hub.name}</Link>
                </h2>
                <Link href={`/characters/tag/${hub.tag}`} className="text-sm font-semibold text-secondary-text hover:text-primary-text transition">
                  All {chars.length} →
                </Link>
              </div>
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {chars.slice(0, 6).map((c) => (
                  <CharacterTile key={c.slug} character={c} />
                ))}
              </div>
            </section>
          );
        })}
      </main>
      <Footer />
    </div>
  );
}
