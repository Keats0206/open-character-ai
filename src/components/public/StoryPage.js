import { notFound } from "next/navigation";
import { library } from "@/lib/library";
import characters from "@/content/cast";
import PublicHeader from "./PublicHeader";
import JsonLd from "./JsonLd";
import Play from "./Play";
import { absoluteUrl } from "@/lib/site";
const cast = Object.fromEntries(
  characters.map(({ name, slug, portrait, emoji }) => [
    slug,
    { name, slug, portrait, emoji },
  ])
);
export function storyRoute(base) {
  async function lookup({ params }) {
    const { slug } = await params;
    return library.find((p) => p.path === base + "/" + slug);
  }
  return {
    params: () =>
      library
        .filter((p) => p.path.startsWith(base + "/"))
        .map((p) => ({ slug: p.path.split("/").pop() })),
    metadata: async (props) => {
      const p = await lookup(props);
      if (!p) notFound();
      return {
        title: p.title + " | MuseGen",
        description: p.description,
        alternates: { canonical: p.path },
      };
    },
    Page: async function Page(props) {
      const p = await lookup(props);
      if (!p) notFound();
      const group =
        p.slug && library.find((g) => g.picks?.some((s) => s.slug === p.slug));
      return (
        <>
          <PublicHeader />
          <article className="mx-auto max-w-2xl px-5 py-10 space-y-6">
            <a href="/scenarios" className="text-primary">
              ← Explore stories
            </a>
            <h1 className="text-4xl font-bold first-letter:uppercase">
              {p.title}
            </h1>
            {p.picks ? (
              p.picks.map((s) => (
                <section
                  className="space-y-2 border-b border-divider py-5"
                  key={s.slug}
                >
                  <a
                    href={"/scenarios/" + s.slug}
                    className="text-xl font-bold text-primary"
                  >
                    {s.title}
                  </a>
                  <p>{s.opening}</p>
                  <p>{s.choices.map((c) => c.action).join(" · ")}</p>
                </section>
              ))
            ) : (
              <Play cast={cast} slug={p.slug} tool={p.tool} />
            )}
            {group && (
              <a className="block text-primary" href={group.path}>
                More {group.title} →
              </a>
            )}
            <JsonLd
              data={{
                "@context": "https://schema.org",
                "@type": "WebPage",
                name: p.title,
                url: absoluteUrl(p.path),
                description: p.description,
              }}
            />
          </article>
        </>
      );
    },
  };
}
