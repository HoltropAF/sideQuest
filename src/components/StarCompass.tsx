// The star compass, drawn in lines so it takes the colour of the app. With `trail` its
// points are filled in three colours, which theme.css sets for every accent.
const STAR = "M50 8L54.5 39L68 32L61 45.5L92 50L61 54.5L68 68L54.5 61L50 92L45.5 61L32 68L39 54.5L8 50L39 45.5L32 32L45.5 39Z";

// Each point, and its shaded half: up, up right, right, and so on.
const POINTS = ["50 8 54.5 39", "68 32 61 45.5", "92 50 61 54.5", "68 68 54.5 61", "50 92 45.5 61", "32 68 39 54.5", "8 50 39 45.5", "32 32 45.5 39"];
const trailColour = (index: number) => (index % 2 ? "var(--trail-2)" : index % 4 ? "var(--trail-3)" : "var(--trail-1)");

export function StarCompass({ size = 44, trail = false }: { size?: number; trail?: boolean }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="50" cy="50" r="48" strokeWidth="2.6" strokeDasharray="65 10" strokeDashoffset="-22" />
      <circle cx="50" cy="50" r="27" strokeWidth="2.6" />
      {trail ? POINTS.map((point, index) => (
        <g key={point} stroke="none">
          <polygon points={`50 50 ${POINTS[(index + 7) % 8].split(" ").slice(2).join(" ")} ${point}`} fill={trailColour(index)} />
          <polygon points={`50 50 ${point}`} fill="#0003" />
        </g>
      )) : <>
      <path d="M50 50L50 8L54.5 39ZM50 50L68 32L61 45.5ZM50 50L92 50L61 54.5ZM50 50L68 68L54.5 61ZM50 50L50 92L45.5 61ZM50 50L32 68L39 54.5ZM50 50L8 50L39 45.5ZM50 50L32 32L45.5 39Z" fill="currentColor" stroke="none" />
      <path d={STAR} strokeWidth="2.2" />
      <path d="M50 50L50 8M50 50L68 32M50 50L92 50M50 50L68 68M50 50L50 92M50 50L32 68M50 50L8 50M50 50L32 32" strokeWidth="1.4" />
      </>}
      <circle cx="16" cy="18" r="5" fill={trail ? "var(--trail-1)" : "currentColor"} stroke="none" />
      <circle cx="84" cy="82" r="5" fill={trail ? "var(--trail-1)" : "currentColor"} stroke="none" />
    </svg>
  );
}
