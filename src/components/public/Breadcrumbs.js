import Link from "next/link";
import { absoluteUrl } from "@/lib/site";
import JsonLd from "./JsonLd";

// items: [{ name, href }], last item is the current page.
export default function Breadcrumbs({ items }) {
  return (
    <>
      <nav aria-label="Breadcrumb" className="text-xs text-secondary-text">
        <ol className="flex flex-wrap items-center gap-1.5">
          {items.map((item, i) => (
            <li key={item.href} className="flex items-center gap-1.5">
              {i > 0 && <span className="opacity-40">/</span>}
              {i < items.length - 1 ? (
                <Link href={item.href} className="hover:text-primary-text transition">{item.name}</Link>
              ) : (
                <span aria-current="page" className="text-primary-text">{item.name}</span>
              )}
            </li>
          ))}
        </ol>
      </nav>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: items.map((item, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: item.name,
            item: absoluteUrl(item.href),
          })),
        }}
      />
    </>
  );
}
