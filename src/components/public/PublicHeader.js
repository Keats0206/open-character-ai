import Link from "next/link";

export default function PublicHeader() {
  return (
    <header className="border-b border-divider/50 bg-bg-card/50 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-8">
        <Link href="/" className="flex items-center gap-2 font-extrabold tracking-tight text-primary-text hover:text-primary transition">
          <span className="text-xl">M</span>
          <span>MuseGen</span>
        </Link>
        <nav className="flex items-center gap-4 text-sm font-semibold text-secondary-text">
          <Link href="/scenarios">Stories</Link>
          <Link href="/characters" className="hover:text-primary-text transition">Characters</Link>
          <Link href="/" className="rounded-lg bg-primary px-3 py-1.5 text-on-primary hover:opacity-90 transition">Open app</Link>
        </nav>
      </div>
    </header>
  );
}
