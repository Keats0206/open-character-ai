import Link from "next/link";
import CharacterAvatar from "./CharacterAvatar";

export default function CharacterTile({ character }) {
  return (
    <Link
      href={`/characters/${character.slug}`}
      className="group flex gap-3 rounded-xl border border-divider/50 bg-bg-card p-3 shadow-lg transition hover:border-primary/50 hover:bg-bg-card-hover"
    >
      <CharacterAvatar character={character} className="aspect-[3/4] w-20 shrink-0" />
      <div className="min-w-0 py-1">
        <h3 className="truncate text-sm font-bold text-primary-text transition group-hover:text-primary">{character.name}</h3>
        <p className="mt-1 line-clamp-3 text-[13px] leading-snug text-secondary-text">{character.tagline}</p>
      </div>
    </Link>
  );
}
