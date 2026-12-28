// The picture that goes along when you share an idea: its photo, or its landscape, with
// the name and the town. Your own note, price and visits are never on it.
import { itemLocations } from "./data/places";
import { type Item } from "./types";

const mapsLink = (item: Item) => {
  const place = itemLocations(item).find((spot) => spot.kind === "exact");
  return place ? `https://www.google.com/maps/search/?api=1&query=${place.latitude},${place.longitude}` : "";
};
export const shareText = (item: Item) => {
  const town = /^(location needed|thuis)$/i.test(item.area) ? "" : item.area;
  return [`Shall we do this? ${item.name}${town ? `, ${town}` : ""}`, item.website, mapsLink(item)].filter(Boolean).join("\n");
};

const load = (src: string) => new Promise<HTMLImageElement | null>((resolve) => {
  const image = new Image();
  if (/^https:/.test(src)) image.crossOrigin = "anonymous";
  const timer = window.setTimeout(() => resolve(null), 4000);
  image.onload = () => { window.clearTimeout(timer); resolve(image); };
  image.onerror = () => { window.clearTimeout(timer); resolve(null); };
  image.src = src;
});

// The landscape as it is drawn on the page, with its colours written out.
function drawn(svg: SVGSVGElement): string {
  const copy = svg.cloneNode(true) as SVGSVGElement, from = [svg, ...svg.querySelectorAll("*")], to = [copy, ...copy.querySelectorAll("*")];
  from.forEach((element, index) => {
    const style = getComputedStyle(element);
    to[index].setAttribute("style", `fill:${style.fill};stroke:${style.stroke};stroke-width:${style.strokeWidth};stroke-linecap:round;stroke-linejoin:round;opacity:${style.opacity}`);
  });
  copy.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  copy.setAttribute("width", "1200"); copy.setAttribute("height", "720"); copy.setAttribute("viewBox", "0 0 120 72");
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`;
}

function lines(pen: CanvasRenderingContext2D, text: string, width: number, most: number): string[] {
  const out = [""];
  for (const word of text.split(/\s+/)) {
    const next = `${out.at(-1)} ${word}`.trim();
    if (pen.measureText(next).width <= width || !out.at(-1)) out[out.length - 1] = next;
    else if (out.length < most) out.push(word);
    else { out[out.length - 1] = `${out.at(-1)}…`; break; }
  }
  return out;
}

export async function shareCard(item: Item, photo: string | undefined, scene: SVGSVGElement | null): Promise<File | null> {
  const canvas = document.createElement("canvas"), W = 1080, H = 1080, P = 700;
  canvas.width = W; canvas.height = H;
  const pen = canvas.getContext("2d");
  if (!pen) return null;
  const colour = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  // The card is always the light one, whatever the app looks like.
  const dark = `hsl(${151.5 + (Number(colour("--shift")) || 0)} 46.5% 16.9%)`;
  const picture = (photo && await load(photo)) || (scene && await load(drawn(scene)));
  pen.fillStyle = "#fbfcf8"; pen.fillRect(0, 0, W, H);
  pen.fillStyle = colour("--pale") || "#c9efd6"; pen.fillRect(0, 0, W, P);
  if (picture) {
    const scale = Math.max(W / picture.width, P / picture.height), w = picture.width * scale, h = picture.height * scale;
    pen.save(); pen.beginPath(); pen.rect(0, 0, W, P); pen.clip(); pen.drawImage(picture, (W - w) / 2, (P - h) / 2, w, h); pen.restore();
  }
  pen.fillStyle = dark; pen.font = "700 76px Georgia, serif"; pen.textBaseline = "top";
  const name = lines(pen, item.name, W - 128, 2);
  name.forEach((line, index) => pen.fillText(line, 64, P + 48 + index * 88));
  pen.font = "500 38px system-ui, sans-serif"; pen.globalAlpha = 0.78;
  pen.fillText([item.category, /^location needed$/i.test(item.area) ? "" : item.area].filter(Boolean).join(" · "), 64, P + 62 + name.length * 88, W - 128);
  pen.globalAlpha = 1;
  const logo = await load("/sidequest-logo.svg");
  if (logo) pen.drawImage(logo, 60, H - 96, 60, 60);
  pen.font = "700 36px Georgia, serif"; pen.fillText("SideQuest", 132, H - 84);
  // A picture from a site that does not allow copying makes the canvas unreadable: then once more without it.
  const blob = await new Promise<Blob | null>((resolve) => { try { canvas.toBlob(resolve, "image/jpeg", 0.88); } catch { resolve(null); } });
  if (!blob) return photo ? shareCard(item, undefined, scene) : null;
  return new File([blob], `${item.name.replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "").toLowerCase() || "idea"}.jpg`, { type: "image/jpeg" });
}
