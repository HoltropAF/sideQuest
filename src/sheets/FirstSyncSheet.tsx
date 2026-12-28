import { Dialog } from "../components/Dialog";
import { type AppModel } from "../useApp";

export function FirstSyncSheet({ app }: { app: AppModel }) {
  const { exportData, sync } = app;
  return (
    <>
      {sync.reviewOpen && sync.plan && (
        <div className="backdrop">
          <Dialog className="form-sheet first-sync" onClose={sync.notNow} aria-labelledby="first-sync-title">
            <span className="eyebrow">SideQuest</span>
            <h1 id="first-sync-title">Before the first sync</h1>
            <p>Nothing has been sent yet. From this device, Supabase will get:</p>
            <ul>
              <li><b>{sync.plan.ideas}</b> new {sync.plan.ideas === 1 ? "idea" : "ideas"}</li>
              {sync.plan.memories > 0
                ? <li><b>{sync.plan.memories}</b> {sync.plan.memories === 1 ? "visit" : "visits"}, with rating, who joined and spend. Private notes stay here</li>
                : <li><b>{sync.plan.visits}</b> {sync.plan.visits === 1 ? "visit" : "visits"}</li>}
              <li><b>{sync.plan.favourites}</b> {sync.plan.favourites === 1 ? "favourite change" : "favourite changes"}</li>
              <li><b>{sync.plan.photos}</b> {sync.plan.photos === 1 ? "photo" : "photos"}</li>
              {sync.plan.edits > 0 && <li><b>{sync.plan.edits}</b> changed {sync.plan.edits === 1 ? "idea" : "ideas"}</li>}
              {sync.plan.deletions > 0 && <li><b>{sync.plan.deletions}</b> {sync.plan.deletions === 1 ? "idea" : "ideas"} to delete</li>}
              {sync.plan.removals > 0 && <li><b>{sync.plan.removals}</b> removed {sync.plan.removals === 1 ? "photo" : "photos"} to delete</li>}
            </ul>
            {sync.plan.changed > 0 && <div className="warning">{sync.plan.changed === 1 ? "1 idea already has" : `${sync.plan.changed} ideas already have`} a visit in Supabase. What is on this device replaces it.</div>}
            <p>Download a backup first. It also keeps a copy of what Supabase holds now.</p>
            <button type="button" onClick={exportData}>Download backup</button>
            <button type="button" className="primary" onClick={sync.start}>Start sync</button>
            <button type="button" onClick={sync.notNow}>Not now</button>
          </Dialog>
        </div>
      )}
    </>
  );
}
