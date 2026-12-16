/** The tram head on, for running up and down a vertical line. */
export function TramFront({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 22 28" aria-hidden="true" className={className}>
      <path d="m7 5 4-4 4 4" fill="none" stroke="#71717a" strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M2 11q0-6 6-6h6q6 0 6 6v12q0 3-3 3H5q-3 0-3-3z" fill="#ffcf36" />
      <path d="M4 11q0-3 3-3h8q3 0 3 3v5H4z" fill="#292537" />
      <path d="m6 15 3-6h3l-3 6z" fill="#fff" opacity=".18" />
      <circle cx="6" cy="21" r="1.5" fill="#fff" />
      <circle cx="16" cy="21" r="1.5" fill="#fff" />
      <path d="M9.5 21h3" stroke="#292537" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

/** The tram side on, its pantograph reaching up to a wire along the top edge. */
export function TramSide({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 46 20" aria-hidden="true" className={className}>
      <path d="m20 6 5-3-5-3" fill="none" stroke="#a1a1aa" strokeWidth="1.2" />
      <path d="M1 18V9q0-3 3-3h33q4 0 6 6l1.5 4v2z" fill="#ffcf36" />
      <path d="M1 8.5h39.5l2 5H1z" fill="#292537" />
      <path d="M4 11h6m3 0h6m9 0h6" stroke="#ffedbe" strokeWidth="3" />
      <path d="M22 8h4v10h-4z" fill="#51445a" />
      <circle cx="42.5" cy="15.5" r="1" fill="#fff" />
    </svg>
  );
}
