import { languageColor } from "../lib/github";

export function LanguageDot({
  language,
  className = "",
}: {
  language: string;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block size-2 shrink-0 rounded-full ${className}`}
      style={{ background: languageColor(language) }}
    />
  );
}

/** One bar split by how much of the code is in each language, with a legend. */
export function LanguageBar({ languages }: { languages: [string, number][] }) {
  const total = languages.reduce((sum, [, bytes]) => sum + bytes, 0);
  if (total === 0) return null;
  const shares = languages.map(
    ([name, bytes]) => [name, (bytes / total) * 100] as const,
  );
  // Tiny slivers can't be seen in the bar, so fold them into "Other" in the legend.
  const shown = shares.filter(([, share]) => share >= 0.5);
  const other = 100 - shown.reduce((sum, [, share]) => sum + share, 0);

  return (
    <div className="space-y-3">
      <div
        className="flex h-1.5 gap-0.5 overflow-hidden rounded-full"
        aria-hidden="true"
      >
        {shown.map(([name, share]) => (
          <span
            key={name}
            style={{ width: `${share}%`, background: languageColor(name) }}
          />
        ))}
      </div>
      <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-sm tabular-nums text-zinc-500">
        {shown.map(([name, share]) => (
          <li key={name} className="inline-flex items-center gap-1.5">
            <LanguageDot language={name} />
            <span className="text-zinc-700 dark:text-zinc-300">{name}</span>
            {share.toFixed(1)}%
          </li>
        ))}
        {other >= 0.05 && <li>Other {other.toFixed(1)}%</li>}
      </ul>
    </div>
  );
}
