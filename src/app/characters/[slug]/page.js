import scenes from "@/content/scenes.json";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Download } from "lucide-react";
import { getHub } from "@/content/hubs";
import {
  getRelatedCharacters,
  getSeoCharacter,
  listSeoCharacters,
  seoCharacterId,
} from "@/lib/seo-characters";
import { absoluteUrl } from "@/lib/site";
import PublicHeader from "@/components/public/PublicHeader";
import Breadcrumbs from "@/components/public/Breadcrumbs";
import JsonLd from "@/components/public/JsonLd";
import CharacterAvatar from "@/components/public/CharacterAvatar";
import CharacterTile from "@/components/public/CharacterTile";
import RoleplayText from "@/components/public/RoleplayText";
import StartChatButton from "@/components/StartChatButton";
import Footer from "@/components/Footer";

export function generateStaticParams() {
  return listSeoCharacters().map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const c = getSeoCharacter(slug);
  if (!c) return {};
  const url = `/characters/${c.slug}`;
  return {
    title: { absolute: c.seo.title },
    description: c.seo.description,
    alternates: { canonical: url },
    openGraph: {
      type: "profile",
      url,
      title: c.seo.title,
      description: c.seo.description,
      images: c.portrait ? [{ url: c.portrait, alt: c.name }] : undefined,
    },
    twitter: { card: c.portrait ? "summary_large_image" : "summary" },
  };
}

export default async function CharacterPage({ params }) {
  const { slug } = await params;
  const c = getSeoCharacter(slug);
  if (!c) notFound();

  const primaryHub = getHub(c.tags[0]);
  const hubs = c.tags.map(getHub).filter(Boolean);
  const related = getRelatedCharacters(c);
  const crumbs = [
    { name: "Characters", href: "/characters" },
    ...(primaryHub ? [{ name: primaryHub.name, href: `/characters/tag/${primaryHub.tag}` }] : []),
    { name: c.name, href: `/characters/${c.slug}` },
  ];

  return (
    <div className="min-h-dvh flex flex-col bg-bg-page text-primary-text">
      <PublicHeader />

      <article className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-8">
        <Breadcrumbs items={crumbs} />

        {/* Hero */}
        <header className="mt-6 flex flex-col gap-6 sm:flex-row sm:items-start">
          <CharacterAvatar character={c} priority className="aspect-[3/4] w-40 shrink-0 sm:w-48" />
          <div className="min-w-0">
            <h1 className="text-2xl font-black tracking-tight sm:text-3xl">Chat with {c.name}</h1>
            <p className="mt-2 text-base text-secondary-text">{c.tagline}</p>
            <ul className="mt-4 flex flex-wrap gap-2">
              {(c.traits || []).map((t) => (
                <li key={t} className="rounded-full border border-divider/60 px-2.5 py-0.5 text-xs font-semibold text-secondary-text">
                  {t}
                </li>
              ))}
            </ul>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              {scenes.filter(s=>s.character===c.slug).map(s=><Link className="text-primary font-semibold" key={s.slug} href={"/scenarios/"+s.slug}>Try {s.title} free →</Link>)}
              <StartChatButton characterId={seoCharacterId(c.slug)} characterName={c.name} />
              <a
                href={`/characters/${c.slug}/card.json`}
                download
                className="inline-flex items-center gap-2 rounded-lg border border-divider/60 px-4 py-2.5 text-sm font-semibold text-secondary-text transition hover:text-primary-text"
              >
                <Download className="h-4 w-4" />
                Character card (V2)
              </a>
            </div>
            <p className="mt-3 text-xs text-secondary-text">Free to start: sign in with Google for free replies every day.</p>
          </div>
        </header>

        {/* About */}
        <section className="mt-10">
          <h2 className="text-lg font-bold">About {c.name}</h2>
          <div className="mt-3 space-y-3 text-[15px] leading-relaxed text-secondary-text">
            {c.description.split(/\n\s*\n/).map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
        </section>

        <section className="mt-8">
          <h2 className="text-lg font-bold">The scenario</h2>
          <p className="mt-3 text-[15px] leading-relaxed text-secondary-text">{c.scenario}</p>
        </section>

        {/* Sample conversation */}
        <section className="mt-10">
          <h2 className="text-lg font-bold">Sample conversation</h2>
          <p className="mt-1 text-xs text-secondary-text">A real chat with {c.name} on MuseGen. Yours will go wherever you take it.</p>
          <ol className="mt-4 space-y-3 rounded-xl border border-divider/50 bg-bg-card/60 p-4 sm:p-6">
            {c.sampleChat.map((m, i) => (
              <li key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    m.role === "user"
                      ? "rounded-br-sm bg-primary/90 text-on-primary"
                      : "rounded-bl-sm border border-divider/50 bg-bg-card text-primary-text"
                  }`}
                >
                  <span className="mb-1 block text-[11px] font-bold uppercase tracking-wider opacity-70">
                    {m.role === "user" ? "You" : c.name}
                  </span>
                  <RoleplayText text={m.text} />
                </div>
              </li>
            ))}
          </ol>
          <div className="mt-4">
            <StartChatButton characterId={seoCharacterId(c.slug)} characterName={c.name} label="Continue this story" />
          </div>
        </section>

        {/* FAQ */}
        {c.faq?.length > 0 && (
          <section className="mt-10">
            <h2 className="text-lg font-bold">Questions about {c.name}</h2>
            <dl className="mt-4 space-y-4">
              {c.faq.map((f) => (
                <div key={f.q}>
                  <dt className="font-semibold">{f.q}</dt>
                  <dd className="mt-1 text-[15px] leading-relaxed text-secondary-text">{f.a}</dd>
                </div>
              ))}
            </dl>
            <JsonLd
              data={{
                "@context": "https://schema.org",
                "@type": "FAQPage",
                url: absoluteUrl(`/characters/${c.slug}`),
                mainEntity: c.faq.map((f) => ({
                  "@type": "Question",
                  name: f.q,
                  acceptedAnswer: { "@type": "Answer", text: f.a },
                })),
              }}
            />
          </section>
        )}

        {/* Genres */}
        {hubs.length > 0 && (
          <section className="mt-10">
            <h2 className="text-lg font-bold">Genres</h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {hubs.map((h) => (
                <li key={h.tag}>
                  <Link
                    href={`/characters/tag/${h.tag}`}
                    className="inline-block rounded-lg border border-divider/60 px-3 py-1.5 text-sm font-semibold text-secondary-text transition hover:border-primary/50 hover:text-primary-text"
                  >
                    {h.name} characters
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Related */}
        {related.length > 0 && (
          <section className="mt-10">
            <h2 className="text-lg font-bold">You might also like</h2>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {related.map((r) => (
                <CharacterTile key={r.slug} character={r} />
              ))}
            </div>
          </section>
        )}
      </article>

      <Footer />
    </div>
  );
}
