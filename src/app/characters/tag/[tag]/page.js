import Link from "next/link";
import { notFound } from "next/navigation";
import { getHub } from "@/content/hubs";
import { listActiveHubs, getSeoCharactersByTag } from "@/lib/seo-characters";
import PublicHeader from "@/components/public/PublicHeader";
import Breadcrumbs from "@/components/public/Breadcrumbs";
import CharacterTile from "@/components/public/CharacterTile";
import Footer from "@/components/Footer";

export function generateStaticParams() {
  return listActiveHubs().map((h) => ({ tag: h.tag }));
}

export async function generateMetadata({ params }) {
  const { tag } = await params;
  const hub = getHub(tag);
  if (!hub) return {};
  return {
    title: { absolute: `${hub.title} | MuseGen` },
    description: hub.description,
    alternates: { canonical: `/characters/tag/${hub.tag}` },
    openGraph: { title: hub.title, description: hub.description, url: `/characters/tag/${hub.tag}` },
  };
}

export default async function HubPage({ params }) {
  const { tag } = await params;
  const hub = getHub(tag);
  const chars = hub ? getSeoCharactersByTag(tag) : [];
  if (!hub || chars.length === 0) notFound();

  const otherHubs = listActiveHubs().filter((h) => h.tag !== tag);

  return (
    <div className="min-h-dvh flex flex-col bg-bg-page text-primary-text">
      <PublicHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-8">
        <Breadcrumbs
          items={[
            { name: "Characters", href: "/characters" },
            { name: hub.name, href: `/characters/tag/${hub.tag}` },
          ]}
        />
        <h1 className="mt-6 text-2xl font-black tracking-tight sm:text-3xl">{hub.title}</h1>
        <div className="mt-3 max-w-3xl space-y-3 text-[15px] leading-relaxed text-secondary-text">
          {hub.intro.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {chars.map((c) => (
            <CharacterTile key={c.slug} character={c} />
          ))}
        </div>

        {otherHubs.length > 0 && (
          <section className="mt-12">
            <h2 className="text-lg font-bold">More genres</h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {otherHubs.map((h) => (
                <li key={h.tag}>
                  <Link
                    href={`/characters/tag/${h.tag}`}
                    className="inline-block rounded-lg border border-divider/60 px-3 py-1.5 text-sm font-semibold text-secondary-text transition hover:border-primary/50 hover:text-primary-text"
                  >
                    {h.name}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
      <Footer />
    </div>
  );
}
