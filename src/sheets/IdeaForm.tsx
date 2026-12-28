import { type AppModel } from "../useApp";
import { Icon } from "../components/Icon";
import { type Item } from "../types";
import { Sheet } from "../components/Sheet";
import { activityAddCategories, foodAddCategories } from "../data/builtIn";
import { rowForm } from "../edits";
import { photoSearchUrl } from "../photoLink";

export function IdeaFormSheet({ app }: { app: AppModel }) {
  const { activityAddMode, add, addStep, adding, editingDraft, editingIdea, foodAddMode, setAddStep, shownRows, closeIdeaForm } = app;
  return (
    <>
      {adding && (
        <Sheet
          title={`${editingIdea ? "Edit" : editingDraft ? "Finish" : "Add"} ${adding === "food" ? "food place" : "activity"}`}
          close={closeIdeaForm}
          submit={add}
        >
          {(() => { const mode = adding === "activity" ? activityAddMode : foodAddMode; const row = editingIdea ? shownRows.find((candidate) => candidate.id === editingIdea.id) : undefined; const stored = row ? rowForm(row) : undefined; const source: Partial<Item> | null = stored ? { ...stored, locationLines: stored.lines } : editingIdea || editingDraft; const usual = adding === "activity" ? activityAddCategories : foodAddCategories; const categories = source?.category && !usual.includes(source.category) ? [source.category, ...usual] : usual; return <>
            {mode === "steps" && <div className="add-progress" aria-label={`Step ${addStep + 1} of 3`}><i className={addStep >= 0 ? "done" : ""}/><i className={addStep >= 1 ? "done" : ""}/><i className={addStep >= 2 ? "done" : ""}/></div>}
            <div className={`add-step ${mode === "guided" || addStep === 0 ? "active" : ""}`}>
              <div className="kind-field"><span>Kind</span><strong>{adding === "food" ? "Food or drink place" : "Activity"}</strong></div>
              <label>Name<input name="name" required autoFocus defaultValue={source?.name === "Untitled idea" ? "" : source?.name} placeholder={adding === "food" ? "Name of the place" : "What do you want to try?"} /></label>
              <fieldset className="add-question"><legend>{adding === "food" ? "What kind of place?" : "What kind of activity?"}</legend><div className="add-category-choices">{categories.map((value) => <label key={value}><input type="radio" name="category" value={value} defaultChecked={(source?.category || categories[0]) === value}/><span>{value}</span></label>)}</div></fieldset>
              {mode === "steps" && <button type="button" className="primary add-next" onClick={() => setAddStep(1)}>Next: location</button>}
            </div>
            <div className={`add-step ${mode === "guided" || addStep === 1 ? "active" : ""}`}>
              <label>{adding === "food" ? "Address or city" : "Where can you do it?"}<textarea name="locations" defaultValue={source?.locationLines?.join("\n") || source?.locations?.map((location) => location.label || location.address).join("\n") || (source?.area !== "Location needed" ? source?.area : "")} placeholder={adding === "food" ? "Place name, address or city" : "One possible place per line\nOr enter only a city"}/><small>{adding === "activity" ? "Add several lines when an activity has multiple possible locations." : "One place is enough. Add another line only when this business has multiple locations."}</small></label>
              <label>Website or link<input type="url" name="website" defaultValue={source?.website} placeholder="https://…" /></label>
              {mode === "steps" && <div className="add-step-actions"><button type="button" onClick={() => setAddStep(0)}>Back</button><button type="button" className="primary" onClick={() => setAddStep(2)}>Next: details</button></div>}
            </div>
            <div className={`add-step ${mode === "guided" || addStep === 2 ? "active" : ""}`}>
              <label>Notes<textarea name="note" defaultValue={source?.note === "Added by you." ? "" : source?.note} placeholder={adding === "food" ? "What should you remember about it?" : "Why does this sound fun?"}/></label>
              <details className="more-fields"><summary>More details</summary>
                <div className="form-row"><label>Estimated price<input name="price" defaultValue={source?.price} placeholder={adding === "food" ? "€€" : "€25–40"}/><small>Optional</small></label><label>Tags<input name="tags" defaultValue={source?.tags} placeholder={adding === "food" ? "date, takeaway" : "social, indoors"}/><small>Optional</small></label></div>
                <label>Cover photo link<input type="url" name="photo" defaultValue={source?.photo} placeholder="https://…" /></label>
                <button type="button" className="form-photo-search" onClick={(event) => { const form = event.currentTarget.form!; const read = (name: string) => (form.elements.namedItem(name) as HTMLInputElement | null)?.value || ""; window.open(photoSearchUrl(read("name")), "_blank", "noopener,noreferrer"); }}><Icon name="search" size={15} /> Search Google Images</button>
              </details>
              {mode === "steps" && <button type="button" className="add-back" onClick={() => setAddStep(1)}>Back</button>}
            </div>
            <div className="add-submit-row">{!editingIdea && <button className="draft-button" type="submit" name="saveMode" value="draft" formNoValidate><Icon name="saved" size={16}/> Save as draft</button>}{(mode === "guided" || addStep === 2) && <button className="primary" type="submit" name="saveMode" value="complete">{editingIdea ? "Save changes" : editingDraft ? "Finish and add" : "Add to SideQuest"}</button>}</div>
          </>; })()}
        </Sheet>
      )}
    </>
  );
}
