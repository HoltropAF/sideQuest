import { type AppModel } from "../useApp";
import { Icon } from "../components/Icon";
import { Sheet } from "../components/Sheet";
import { localDate } from "../visits";

export function LogFormSheet({ app }: { app: AppModel }) {
  const { addLogPhotos, deleteVisit, editingVisit, log, logPhotos, logging, photoUrl, setLogPhotos, closeLogForm } = app;
  return (
    <>
      {logging && (
        <Sheet
          title={editingVisit ? "Edit this memory" : "Log this visit"}
          close={closeLogForm}
          submit={log}
        >
          <p className="form-intro log-item-intro"><Icon name={logging.kind === "food" ? "food" : "explore"} /> {logging.name}</p>
          <fieldset className="log-question"><legend>When?</legend><div className="log-choices date-choices">{[['today', 'Today'], ['yesterday', 'Yesterday'], ['custom', 'Choose date'], ['undetermined', 'Undetermined']].map(([value, label]) => <label key={value}><input type="radio" name="dateChoice" value={value} defaultChecked={editingVisit ? (editingVisit.date ? value === 'custom' : value === 'undetermined') : value === 'today'} /><span>{label}</span></label>)}</div><input className="log-custom-date" type="date" name="customDate" defaultValue={editingVisit?.date || localDate()} aria-label="Chosen date" /></fieldset>
          <fieldset className="log-question"><legend>How was it?</legend><div className="log-choices rating-choices">{[1, 2, 3, 4, 5].map((rating) => <label key={rating}><input type="radio" name="rating" value={rating} defaultChecked={(editingVisit?.rating ?? 5) === rating} /><span>{rating}</span></label>)}</div><label className="log-not-rated"><input type="radio" name="rating" value="0" defaultChecked={editingVisit?.rating === 0} /> Not rated</label></fieldset>
          <fieldset className="log-question"><legend>Would you do this again?</legend><div className="log-choices three">{[['yes', 'Yes'], ['maybe', 'Maybe'], ['no', 'No']].map(([value, label]) => <label key={value}><input type="radio" name="wouldAgain" value={value} defaultChecked={(editingVisit?.wouldAgain || 'yes') === value} /><span>{label}</span></label>)}</div></fieldset>
          <label className="log-memory">Your memory<textarea name="note" placeholder="What made this one memorable?" defaultValue={editingVisit?.note} /></label>
          <div className="photo-picker log-photo-picker"><strong>Photos <small>up to 3</small></strong><div className="log-photo-slots">
            {logPhotos.map((photo, index) => <div className="log-photo-slot filled" key={index}><img src={photoUrl(photo)} alt={`Selected photo ${index + 1}`} /><button type="button" onClick={() => setLogPhotos(logPhotos.filter((_, photoIndex) => photoIndex !== index))} aria-label={`Remove photo ${index + 1}`}><Icon name="close" size={18} /></button></div>)}
            {Array.from({ length: Math.max(0, 3 - logPhotos.length) }).map((_, index) => <label className="log-photo-slot" key={`empty-${index}`}><Icon name="plus" size={18} /><input type="file" accept="image/*" multiple onChange={addLogPhotos} disabled={logPhotos.length >= 3} /></label>)}
          </div></div>
          <details className="log-more"><summary>More details <Icon name="chevron-down" size={16} /></summary><div className="log-more-content">
            <label>Who joined?<input name="companions" placeholder="Names or group" defaultValue={editingVisit?.companions} /></label>
            <fieldset className="log-question"><legend>Actual spend</legend><div className="log-choices four">{['Free', '€', '€€', '€€€'].map((value) => <label key={value}><input type="radio" name="spendPreset" value={value} defaultChecked={editingVisit?.actualSpend === value} /><span>{value}</span></label>)}</div><input name="actualSpend" placeholder="Or enter an exact amount" defaultValue={editingVisit?.actualSpend && !['Free', '€', '€€', '€€€'].includes(editingVisit.actualSpend) ? editingVisit.actualSpend : ''} /></fieldset>
            <label>Favourite highlight<input name="highlight" placeholder="Dish, moment or activity" defaultValue={editingVisit?.highlight} /></label>
            <label className="private-toggle"><input type="checkbox" defaultChecked={Boolean(editingVisit?.privateNote)} /><span><b>Private note</b><small>Only visible to you</small></span><i /></label>
            <label className="private-note-field">Private note<textarea name="privateNote" placeholder="Anything just for you" defaultValue={editingVisit?.privateNote} /></label>
          </div></details>
          <button className="primary" type="submit">
            {editingVisit ? "Save changes" : "Save memory"}
          </button>
          {editingVisit && <button type="button" className="delete-visit" onClick={() => deleteVisit(editingVisit)}>Delete this visit</button>}
        </Sheet>
      )}
    </>
  );
}
