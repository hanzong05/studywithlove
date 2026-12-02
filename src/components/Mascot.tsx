export function Mascot({ size = 120, mood = "happy" }: { size?: number; mood?: "happy" | "wink" | "sleep" }) {
  const eye = { stroke: "#45243a", strokeWidth: 3, fill: "none", strokeLinecap: "round" as const };
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" aria-hidden="true">
      <path d="M22 52 24 16 50 32ZM98 52 96 16 70 32Z" fill="#fff" stroke="#8a4f6d" strokeWidth="3" strokeLinejoin="round" />
      <path d="M28 38 29 25 40 32ZM92 38 91 25 80 32Z" fill="#ffc4da" />
      <ellipse cx="60" cy="65" rx="44" ry="37" fill="#fff" stroke="#8a4f6d" strokeWidth="3" />
      {mood === "sleep" ? <path d="M36 62q6 6 12 0M72 62q6 6 12 0" {...eye} /> : (
        <>
          <circle cx="43" cy="62" r="4.5" fill="#45243a" />
          {mood === "wink" ? <path d="M71 63q6-7 12 0" {...eye} /> : <circle cx="77" cy="62" r="4.5" fill="#45243a" />}
        </>
      )}
      <path d="M52 74q4 6 8 0q4 6 8 0" {...eye} />
      <circle cx="31" cy="74" r="6" fill="#ffb3ce" />
      <circle cx="89" cy="74" r="6" fill="#ffb3ce" />
      <path d="M80 28c8-10 18-4 11 3 9 3 3 14-6 7-5 9-15 2-5-10Z" fill="#f58bb8" stroke="#8a4f6d" strokeWidth="2" />
    </svg>
  );
}
