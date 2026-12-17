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
