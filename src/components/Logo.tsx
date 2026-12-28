// The SideQuest logo, drawn here so its greens follow the chosen accent colour.
// The flag keeps its orange. public/sidequest-logo.svg is the same drawing in the
// original green, for the browser tab and the app icons.
import { useId } from "react";

const OUTER = "M256 494C202 440 74 350 74 232a182 182 0 1 1 364 0c0 118-128 208-182 262Z";
const INNER = "M256 464C212 420 118 338 118 232a138 138 0 1 1 276 0c0 106-94 188-138 232Z";

export function Logo({ className = "brand-logo", label = "" }: { className?: string; label?: string }) {
  const clip = useId();
  return (
    <svg className={className} viewBox="0 0 512 512" role={label ? "img" : undefined} aria-label={label || undefined} aria-hidden={label ? undefined : true}>
      <defs><clipPath id={clip}><path d={INNER} /></clipPath></defs>
      <path d={INNER} fill="#fbfcf8" />
      <g className="logo-green">
        <g clipPath={`url(#${clip})`}>
          <path d="M196 312c36-58 84-80 134-70 42 8 76 38 104 76v190H196Z" fill="#86a886" />
          <path d="M60 352c48-68 102-94 152-80 42 12 78 44 114 80-46 24-68 50-66 78 2 26 20 50 50 80H60Z" fill="#aac79f" />
          <path d="M224 276c40 14 74 34 102 60-52 26-80 54-78 86 2 28 20 54 48 82l-36 22c-46-46-70-82-68-112 2-36 34-70 92-102-18-8-38-14-60-18Z" fill="#ffffff" />
        </g>
        <path fill="#0c6045" fillRule="evenodd" d={OUTER + INNER} />
        <path d="M214 150v140" stroke="#0c6045" strokeWidth="20" strokeLinecap="round" />
        <circle cx="214" cy="146" r="19" fill="#0c6045" />
      </g>
      <path className="logo-flag" d="M226 160c40-26 70 22 118-4-11 19-11 37 0 56-48 26-78-22-118 4Z" fill="#df5b32" />
    </svg>
  );
}
