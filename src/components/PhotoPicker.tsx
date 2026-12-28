// Choosing a photo the way MyRecipes does: search Google, copy, paste. Or one from the phone.
import { useEffect, useState } from "react";
import { Popup } from "./Popup";
import { Icon } from "./Icon";
import { cleanPhotoLink, pictureFromText, searchPhotoOf } from "../photoLink";
import { type Item } from "../types";

export function PhotoPicker({ item, onClose, onLink, onFile, onRemove }: { item: Item; onClose: () => void; onLink: (url: string) => void; onFile: (file: Blob) => void; onRemove?: () => void }) {
  const [text, setText] = useState("");
  const [file, setFile] = useState<Blob | null>(null);
  const [source, setSource] = useState("");
  const [state, setState] = useState<"empty" | "loading" | "ok" | "bad">("empty");
  const [hint, setHint] = useState("");

  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setSource(url); setState("loading");
    return () => URL.revokeObjectURL(url);
  }, [file]);
  const takeFile = (picture: Blob) => { setHint(""); setText(""); setFile(picture); };
  const takeText = (value: string) => {
    setHint(""); setText(value); setFile(null);
    const picture = pictureFromText(value);
    if (picture) return takeFile(picture);
    const link = cleanPhotoLink(value);
    setSource(link); setState(link ? "loading" : value.trim() ? "bad" : "empty");
  };
  const paste = async () => {
    try {
      if (navigator.clipboard.read) {
        for (const entry of await navigator.clipboard.read()) {
          const type = entry.types.find((name) => name.startsWith("image/"));
          if (type) return takeFile(await entry.getType(type));
        }
      }
      const value = await navigator.clipboard.readText();
      if (value) takeText(value); else setHint("Nothing was copied yet.");
    } catch { setHint("This browser does not let the button paste. Hold the box below and choose Paste."); }
  };
  const use = () => { if (state !== "ok") return; if (file) onFile(file); else onLink(source); onClose(); };

  return (
    <Popup title="Choose a photo" onClose={onClose} className="photo-pop">
      <a className="photo-search" href={searchPhotoOf(item)} target="_blank" rel="noreferrer"><Icon name="search" size={18} /> Search Google Images</a>
      <p>Hold the picture you like and choose <b>Copy image</b> or <b>Copy image address</b>. Then come back here.</p>
      <div className="photo-paste">
        <button type="button" onClick={() => void paste()}>Paste</button>
        <input type="url" value={text} onChange={(event) => takeText(event.target.value)} onPaste={(event) => { const picture = [...event.clipboardData.files].find((entry) => entry.type.startsWith("image/")); if (picture) { event.preventDefault(); takeFile(picture); } }} placeholder="or a link: https://…" aria-label="Photo link" />
      </div>
      {source && state !== "bad" && <img className="photo-preview" src={source} alt="Preview" onLoad={() => setState("ok")} onError={() => setState("bad")} />}
      {(hint || state === "bad") && <p className="pop-error" role="alert">{hint || "That is not a picture. On Google, open the picture first, then hold it and choose Copy image."}</p>}
      <label className="photo-file"><Icon name="image" size={16} /> Or choose one from this phone<input type="file" accept="image/*" onChange={(event) => { const picture = event.target.files?.[0]; if (picture) takeFile(picture); event.target.value = ""; }} /></label>
      <div className="pop-actions">
        {onRemove && <button type="button" className="photo-remove" onClick={() => { onRemove(); onClose(); }}>Remove photo</button>}
        <button type="button" onClick={onClose}>Cancel</button>
        <button type="button" className="primary" disabled={state !== "ok"} onClick={use}>Use photo</button>
      </div>
    </Popup>
  );
}
