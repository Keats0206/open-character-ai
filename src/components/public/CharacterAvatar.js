export default function CharacterAvatar({ character, className = "", priority = false }) {
  return (
    <div className={`flex items-center justify-center overflow-hidden rounded-xl border border-divider/50 bg-bg-page shadow ${className}`}>
      {character.portrait ? (
        <img
          src={character.portrait}
          alt={`Portrait of ${character.name}`}
          className="h-full w-full object-cover"
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : undefined}
        />
      ) : (
        <span aria-hidden="true" className="text-5xl">{character.emoji}</span>
      )}
    </div>
  );
}
