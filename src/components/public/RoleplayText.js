// Renders roleplay prose: blank lines split paragraphs, *text* is an action (italic).
export default function RoleplayText({ text }) {
  return text
    .split(/\n\s*\n/)
    .filter((p) => p.trim())
    .map((para, i) => (
      <p key={i} className="mb-2 last:mb-0">
        {para.split(/(\*[^*]+\*)/g).map((part, j) =>
          /^\*[^*]+\*$/.test(part) ? (
            <em key={j} className="text-secondary-text">{part.slice(1, -1)}</em>
          ) : (
            <span key={j}>{part}</span>
          ),
        )}
      </p>
    ));
}
