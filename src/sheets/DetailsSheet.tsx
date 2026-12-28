import { Dialog } from "../components/Dialog";
import { type AppModel } from "../useApp";
import { Icon } from "../components/Icon";
import { builtInIds } from "../data/demo";
import { itemLocations } from "../data/places";
import { useState } from "react";
import { MapThumb, hasPlace } from "../components/MapThumb";
import { ShareIdea } from "../components/ShareIdea";
import { Scene } from "../components/Scene";
import { PhotoPicker } from "../components/PhotoPicker";
import { removeCover, setCover, setCoverLink, setPriority, useExtras } from "../extras";
import { say } from "../fun/bus";
import { Popup } from "../components/Popup";
import { shortDate, visitPhotos, visitsTo } from "../visits";

const mapsLink = (place: { latitude: number; longitude: number }) => `https://www.google.com/maps/search/?api=1&query=${place.latitude},${place.longitude}`;

export function DetailsSheet({ app }: { app: AppModel }) {
  const { deleteIdea, editIdea, loggedVisits, photoUrl, saved, selected, setPhotoLink, setSelected, toggle, openLogForm } = app;
  const { cover, isPriority } = useExtras();
  const picture = selected ? cover(selected.id) || selected.photo : undefined;
  const [picking, setPicking] = useState(false);
  const [sharing, setSharing] = useState(false);
  // What you logged for this idea. One visit opens at once; of several you choose one.
  const logs = selected ? visitsTo(loggedVisits, selected.id) : [];
  const logPhoto = logs.flatMap(visitPhotos).map(photoUrl).find(Boolean);
  const places = selected ? itemLocations(selected) : [];
  const [choosingPlace, setChoosingPlace] = useState(false);
  const [managing, setManaging] = useState(false);
  const [choosingLog, setChoosingLog] = useState(false);
  const openLog = () => { if (logs.length === 1) openLogForm(selected!, logs[0]); else setChoosingLog(true); };
  const refused = (error: Error) => say(error.message === "Browser storage is full" ? "There is no room for this picture on the device." : "That file could not be used as a picture.");
  const choosePicture = (file: Blob) => { if (selected) setCover(selected.id, file).catch(refused); };
  // A picture from the device goes over a link, so a new link takes that one away.
  const chooseLink = (url: string) => {
    if (!selected) return;
    if (builtInIds.has(selected.id)) return void setCoverLink(selected.id, url).catch(refused);
    if (cover(selected.id)) void removeCover(selected.id);
    setPhotoLink(selected, url);
  };
  const removePicture = () => {
    if (!selected) return;
    if (cover(selected.id)) void removeCover(selected.id);
    else setPhotoLink(selected, "");
  };
  return (
    <>
      {selected && (
        <div className="backdrop detail-backdrop" onClick={() => setSelected(null)}>
          <Dialog as="article" className="detail-sheet" onClose={() => setSelected(null)} aria-label={selected.name}>
            <button className="close" onClick={() => setSelected(null)} aria-label="Close"><Icon name="close" size={18} /></button>
            <div
              className={`detail-hero ${picture ? "has-picture" : hasPlace(selected) ? "has-map" : "has-scene"}`}
              style={picture ? { backgroundImage: `linear-gradient(#173f2c00 45%,#173f2cb0),url(${picture})` } : undefined}
            >
              {!picture && (hasPlace(selected) ? <MapThumb item={selected} width={520} height={250} credit /> : <Scene item={selected} wide />)}
              <span className="hero-tools">
                <button type="button" className="hero-pick" onClick={() => setPicking(true)} aria-haspopup="dialog"><Icon name="image" size={16} /><span>{picture ? "Photo" : "Add a photo"}</span></button>
                {!builtInIds.has(selected.id) && <button type="button" className="hero-pick detail-more" onClick={() => setManaging(true)} aria-haspopup="dialog" aria-label="Edit or delete"><Icon name="more" size={18} /></button>}
                {picking && <PhotoPicker item={selected} onClose={() => setPicking(false)} onLink={chooseLink} onFile={choosePicture} onRemove={cover(selected.id) || (selected.photo && !builtInIds.has(selected.id)) ? removePicture : undefined} />}
              </span>
            </div>
            <div className="detail-body">
              <h1>{selected.name}</h1>
              <p className="detail-sub">{[selected.category, selected.area, selected.price].filter(Boolean).join(" · ")}</p>
              {selected.recommended === false && <div className="warning">Not recommended</div>}
              <div className="round-actions">
                <button type="button" className="fav" aria-pressed={saved.includes(selected.id)} onClick={() => toggle(selected.id)}><i><Icon name="saved" size={20} /></i>Favourite</button>
                <button type="button" aria-pressed={isPriority(selected.id)} onClick={() => setPriority(selected.id, !isPriority(selected.id))}><i><Icon name="flag" size={20} /></i>Priority</button>
                {places.length === 1 && <a href={mapsLink(places[0])} title={places[0].address} target="_blank" rel="noreferrer"><i><Icon name="pin" size={20} /></i>Route</a>}
                {places.length > 1 && <button type="button" onClick={() => setChoosingPlace(true)} aria-haspopup="dialog"><i><Icon name="pin" size={20} /></i>Route</button>}
                {selected.website && <a href={selected.website} target="_blank" rel="noreferrer"><i><Icon name="globe" size={20} /></i>Website</a>}
                <button type="button" className="detail-share" onClick={() => setSharing(true)} aria-haspopup="dialog"><i><Icon name="share" size={20} /></i>Share</button>
              </div>
              {selected.note && <p>{selected.note}</p>}
              <p className="detail-facts">
                {places.length > 1 ? `${places.length} locations` : places.length ? `${places[0].address}${places[0].kind === "city" ? " (somewhere in town)" : ""}` : "No map location yet"}
                {selected.tags && <><br />{selected.tags}</>}
              </p>
              {logs.length > 0 && (
                <button type="button" className="visit-card" onClick={openLog} aria-haspopup="dialog">
                  <span className="visit-picture" style={logPhoto ? { backgroundImage: `url(${logPhoto})` } : undefined}>{!logPhoto && <Icon name="check" size={20} />}</span>
                  <span><b>{logs[0].date ? `Last visit ${shortDate(logs[0].date)}` : "Your visit"}</b><small>{[logs[0].rating ? `${logs[0].rating}/5` : "", logs.length > 1 ? `${logs.length} visits` : "Open your log"].filter(Boolean).join(" · ")}</small></span>
                  <em aria-hidden="true">›</em>
                </button>
              )}
              {builtInIds.has(selected.id) && <p className="detail-note">From the built-in list, so it cannot be edited or deleted yet.</p>}
              <div className="detail-actions">
                <button type="button" className="primary" onClick={() => openLogForm(selected)}>{logs.length ? "✓ Log again" : "✓ Log visit"}</button>
              </div>
              {choosingPlace && (
                <Popup title="Which location?" onClose={() => setChoosingPlace(false)} className="add-choice">
                  {places.map((place, index) => <a key={`${place.latitude}-${place.longitude}`} href={mapsLink(place)} target="_blank" rel="noreferrer" onClick={() => setChoosingPlace(false)}><Icon name="pin" size={18} /><span><b>{place.label || `Location ${index + 1}`}</b><small>{place.address}</small></span></a>)}
                </Popup>
              )}
              {managing && (
                <Popup title={selected.name} onClose={() => setManaging(false)} className="add-choice detail-manage">
                  <button type="button" onClick={() => { setManaging(false); editIdea(selected); }}><Icon name="sliders" size={18} /><span><b>Edit</b><small>Name, category, places, website and more</small></span></button>
                  <button type="button" className="delete" onClick={() => { setManaging(false); deleteIdea(selected); }}><Icon name="trash" size={18} /><span><b>Delete</b><small>With its visits and photos</small></span></button>
                </Popup>
              )}
              {choosingLog && (
                <Popup title="Which visit?" onClose={() => setChoosingLog(false)} className="add-choice">
                  {logs.map((visit) => <button type="button" key={visit.id} onClick={() => { setChoosingLog(false); openLogForm(selected, visit); }}><Icon name="check" size={18} /><span><b>{shortDate(visit.date)}</b><small>{visit.rating ? `${visit.rating}/5` : "Not rated"}{visit.note ? ` · ${visit.note.slice(0, 60)}` : ""}</small></span></button>)}
                </Popup>
              )}
              {sharing && <ShareIdea item={selected} photo={picture} onClose={() => setSharing(false)} />}
            </div>
          </Dialog>
        </div>
      )}
    </>
  );
}
