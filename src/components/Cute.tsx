const base = { "aria-hidden": true, viewBox: "0 0 24 24", className: "inline-block shrink-0 align-[-0.15em]" };

export function CuteHeart({ size = "1.1em" }: { size?: number | string }) {
  return (
    <svg {...base} width={size} height={size}>
      <path d="M12 21C-2 12 2 3 8 3.5c2 .2 3.3 1.6 4 3 .7-1.4 2-2.8 4-3C22 3 26 12 12 21Z" fill="#f58bb8" stroke="#c93d78" strokeWidth="1.5" strokeLinejoin="round" />
      <circle cx="8.5" cy="10" r="1.2" fill="#45243a" />
      <circle cx="15.5" cy="10" r="1.2" fill="#45243a" />
      <path d="M10 13q2 2 4 0" fill="none" stroke="#45243a" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

export function CuteStar({ size = "1.1em" }: { size?: number | string }) {
  return (
    <svg {...base} width={size} height={size}>
      <path d="m12 2 3 6.3 6.8.9-5 4.7 1.3 6.8L12 17.4l-6.1 3.3 1.3-6.8-5-4.7 6.8-.9Z" fill="#ffd66b" stroke="#c98a1f" strokeWidth="1.5" strokeLinejoin="round" />
      <circle cx="9.8" cy="11.5" r="1.1" fill="#45243a" />
      <circle cx="14.2" cy="11.5" r="1.1" fill="#45243a" />
      <path d="M10.5 14q1.5 1.3 3 0" fill="none" stroke="#45243a" strokeWidth="1.1" strokeLinecap="round" />
    </svg>
  );
}
