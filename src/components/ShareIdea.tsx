// Sharing one idea: the card as it will be sent, and the ways to send it.
import { useEffect, useRef, useState } from "react";
import { Icon } from "./Icon";
import { Popup } from "./Popup";
import { Scene } from "./Scene";
import { shareCard, shareText } from "../shareCard";
import { say } from "../fun/bus";
import { type Item } from "../types";

export function ShareIdea({ item, photo, onClose }: { item: Item; photo?: string; onClose: () => void }) {
  const scene = useRef<HTMLSpanElement>(null);
  const [card, setCard] = useState<File | null | undefined>(undefined);
  const [source, setSource] = useState("");
  useEffect(() => {
    let gone = false, url = "";
    void shareCard(item, photo, scene.current?.querySelector("svg") || null).catch(() => null).then((file) => {
      if (gone) return;
      setCard(file);
      if (file) { url = URL.createObjectURL(file); setSource(url); }
    });
    return () => { gone = true; if (url) URL.revokeObjectURL(url); };
  }, [item, photo]);
  const text = shareText(item);
  const send = async () => {
    const files = card && navigator.canShare?.({ files: [card] }) ? [card] : undefined;
    try { await navigator.share({ title: item.name, text, ...(files ? { files } : {}) }); onClose(); }
    catch (error) { if ((error as Error).name !== "AbortError") say("This browser could not share it. Copy the text instead."); }
  };
  const copy = async () => { try { await navigator.clipboard.writeText(text); say("Copied. Paste it in a chat."); } catch { say("This browser does not let the app copy."); } };
  return (
    <Popup title="Share this idea" onClose={onClose} className="share-pop">
      <span ref={scene} className="share-scene" aria-hidden="true"><Scene item={item} wide /></span>
      <div className="share-card">{source ? <img src={source} alt={`Card for ${item.name}`} /> : <p>{card === null ? "No picture this time; the text and links are shared." : "Making the card…"}</p>}</div>
      <p>Only the name, category, town and links. Your notes, price and visits stay yours.</p>
      {typeof navigator.share === "function" && <button type="button" className="share-send" disabled={card === undefined} onClick={() => void send()}><Icon name="share" size={18} /> Share</button>}
      <div className="share-more">
        <button type="button" onClick={() => void copy()}>Copy text</button>
        {source && <a href={source} download={card?.name}>Save picture</a>}
        <button type="button" onClick={onClose}>Close</button>
      </div>
    </Popup>
  );
}
