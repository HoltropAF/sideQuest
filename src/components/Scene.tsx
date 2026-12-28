// A small landscape in the colours of the accent, with a drawing that fits the idea. It
// stands in for a photo when there is no place to show on a map either.
import { sceneFor, type SceneKind } from "../scene";
import { useSky } from "../sky";
import { type Item } from "../types";

// Each drawing is a filled shape and the lines over it, on a 24 by 24 grid.
const drawings: Record<SceneKind, [string, string]> = {
  house: ["M4 11.5 12 4.5l8 7V20H4Z", "M10 20v-5.5h4V20"],
  glass: ["M4.5 5h15L12 13.5Z", "M12 13.5V20M8.5 20h7M14 5l3-3"],
  brush: ["M9.5 12 17 3.8c1.6-1.4 4.4 1.3 3 3L12.5 14.6Z", "M9.3 12.5c-3 0-3.6 2-3.8 4-.1 1.2-1.2 2-2.5 2 2.7 2.6 8.5 1.9 9-2.6"],
  puzzle: ["M4 8.5h4.3c-1.4-3.9 4.8-3.9 3.4 0H16v4.2c3.9-1.4 3.9 4.8 0 3.4V20.5H4Z", ""],
  waves: ["M2 21v-6c3-2.5 5-2.5 7.5 0s5 2.5 7.5 0 3.5-2 5-1.2V21Z", "M2 10.5c3-2.5 5-2.5 7.5 0s5 2.5 7.5 0 3.5-2 5-1.2"],
  museum: ["M3 9.5 12 4l9 5.5V20H3Z", "M3 9.5h18M7.5 12.5V17M12 12.5V17M16.5 12.5V17M3 20h18"],
  mic: ["M9 6a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0Z", "M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3M8.5 21h7"],
  plate: ["M12 5.5a7 7 0 1 1 0 14 7 7 0 0 1 0-14Z", "M12 9.5a3 3 0 1 1 0 6 3 3 0 0 1 0-6ZM2 5v5M2 10v9M22 5v14"],
  mountain: ["M2 20 9.5 6l4 7 2-3L22 20Z", "m7.3 10.2 2.2 1.5 1.9-1.6"],
  wheel: ["M12 3a7.5 7.5 0 1 1 0 15 7.5 7.5 0 0 1 0-15Z", "M12 3v15M4.5 10.5h15M6.7 5.2l10.6 10.6M17.3 5.2 6.7 15.8M12 10.5 8 21M12 10.5 16 21M6 21h12"],
  flag: ["M6.5 4h11l-2.5 4 2.5 4h-11Z", "M6.5 21V4"],
};

export function Glyph({ kind }: { kind: SceneKind }) {
  return <svg className="glyph" viewBox="0 0 24 24" aria-hidden="true">{drawings[kind].filter(Boolean).map((line) => <path key={line} d={line} />)}</svg>;
}

const flakes = [[9, 10, 0], [24, 4, 0.9], [39, 14, 0.4], [54, 6, 1.4], [69, 12, 0.7], [84, 3, 0.2], [99, 9, 1.1], [112, 5, 0.5]];

export function Scene({ item, wide = false }: { item: Item; wide?: boolean }) {
  const [shape, lines] = drawings[sceneFor(item)];
  const sky = useSky();
  const x = wide ? 86 : 47, y = wide ? 31 : 13, r = wide ? 7 : 6;
  return (
    <svg className={`scene ${sky.night ? "night" : ""} ${sky.winter || sky.fall === "snow" ? "winter" : ""}`} viewBox={wide ? "0 0 120 72" : "0 0 60 60"} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect className="scene-sky" width="120" height="72" />
      {sky.night
        ? <><path className="scene-moon" d={`M${x - 1} ${y - r}a${r} ${r} 0 1 0 ${r} ${r * 1.35}a${r * 0.86} ${r * 0.86} 0 0 1 ${-r} ${-r * 1.35}Z`} /><g className="scene-stars"><circle cx="8" cy="9" r=".9" /><circle cx="27" cy="6" r=".7" /><circle cx={wide ? 104 : 36} cy="14" r=".8" />{wide && <><circle cx="34" cy="20" r=".8" /><circle cx="70" cy="9" r=".9" /></>}</g></>
        : <circle className="scene-sun" cx={x} cy={y} r={r} />}
      {sky.clouds && <path className="scene-cloud" d={`M${x - 9} ${y + 6}a4 4 0 0 1 1-7.8 5 5 0 0 1 9-1.4 4 4 0 0 1 3 9.2Z`} />}
      <path className="scene-hill" d={wide ? "M0 52c22-15 42-15 62-5s36 6 58-3v28H0Z" : "M0 44c12-9 24-9 34-3s18 4 26-1v20H0Z"} />
      <path className="scene-field" d={wide ? "M0 63c32-11 62-4 120-9v18H0Z" : "M0 53c16-7 30-3 60-6v13H0Z"} />
      <g className="scene-drawing" transform={wide ? "translate(43 16) scale(1.45)" : "translate(14 15) scale(1.25)"}>
        <path className="scene-shape" d={shape} />
        {lines && <path d={lines} />}
      </g>
      {sky.fall && <g className={`scene-fall ${sky.fall} ${wide ? "moving" : ""}`}>{flakes.filter(([left]) => wide || left < 60).map(([left, top, wait]) => sky.fall === "snow"
        ? <circle key={left} cx={left} cy={top + 8} r="1.1" style={{ animationDelay: `-${wait}s` }} />
        : <path key={left} d={`M${left} ${top + 8}l-1.5 5`} style={{ animationDelay: `-${wait}s` }} />)}</g>}
    </svg>
  );
}
