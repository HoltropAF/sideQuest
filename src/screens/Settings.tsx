import { Icon } from "../components/Icon";
import { hasSync, ownSite } from "../supabase";
import { inDemo, setStarter, useStarter } from "../starter";
import { wipeDevice } from "../wipe";
import { FeedbackSettings } from "../components/FeedbackSettings";
import { DeleteAll } from "../components/DeleteAll";
import { ImportIdeas } from "../components/ImportIdeas";
import { StorageSettings } from "../components/StorageSettings";
import { SettingsPages } from "../components/SettingsPages";
import { Credits, QuickLinks } from "../components/GeneralSettings";
import { PrivacySettings } from "../components/PrivacySettings";
import { VersionSettings } from "../components/VersionSettings";
import { AppearanceSettings } from "../components/AppearanceSettings";
import { FunSettings } from "../fun/FunSettings";
import { BirthdayRow } from "../fun/BirthdayRow";
import { HomePlaceRow } from "../components/HomePlaceRow";
import { type ActivityAddMode, type LoggedView } from "../types";
import { type AppModel } from "../useApp";
import { write } from "../storage";
import { Fold, Segmented, Switch } from "../components/Choice";
import { ProfileCard } from "../components/ProfileCard";
import { ViewPicker } from "../components/ViewPicker";

const loggedNames: Record<LoggedView, string> = { list: "List", feed: "Feed", timeline: "Timeline", scrapbook: "Scrapbook", chapters: "Chapters", deck: "Deck" };
const addModes: Array<{ value: ActivityAddMode; label: string }> = [{ value: "guided", label: "One form" }, { value: "steps", label: "Step by step" }];

export function Settings({ app }: { app: AppModel }) {
  const starter = useStarter();
  const { setAiImport, setExamples, importing, importExisting, visits, saved, activityAddMode, custom, deleteDraft, dismissConflict, drafts, exportData, foodAddMode, importData, installApp, loggedView, loggedVisits, remote, saveLoggedView, session, setActivityAddMode, setAuthOpen, setFoodAddMode, sync, tab, uploadAnyway, openIdeaForm } = app;
  return (
    <>
      {tab === "settings" && (
        <section className="page settings-page">
          <header className="settings-head"><h1>Settings</h1></header>
          <VersionSettings />
          <SettingsPages lead={<ProfileCard signedIn={Boolean(session)} status={sync.status.label} ok={sync.status.tone === "ok"} />} pages={{
            general: <>{inDemo() && <p className="demo-note"><span>This is the demo, with invented visits.</span><button type="button" onClick={() => void wipeDevice()}>Exit demo</button></p>}<QuickLinks />{!ownSite && <div className="quick-feedback"><FeedbackSettings signedIn={Boolean(session)} /></div>}<Credits /></>,
            account: <><section className="settings-section"><h2>You</h2>{!session && <a className="settings-row" href="/setup.html"><span><b>Make it your own</b><small>Your own free copy, with your own database</small></span><strong>›</strong></a>}{hasSync && <button className="settings-row" onClick={() => setAuthOpen(true)}><span><b>{session ? "Your account" : "Sign in"}</b><small>{session ? `${remote.length} ${remote.length === 1 ? "idea" : "ideas"} in your account` : "Sync your list between your devices"}</small></span><strong>›</strong></button>}{session && <div className="sync-panel"><p role="status" className={`sync-line ${sync.status.tone}`}>{sync.status.detail}</p>{sync.approved || !sync.plan ? <button type="button" onClick={() => void sync.syncNow()} disabled={sync.syncing}>Sync now</button> : <button type="button" onClick={sync.review}>Review first sync</button>}{sync.refused.length > 0 && <div className="sync-conflict"><p>{sync.refused.length === 1 ? "1 photo stays" : `${sync.refused.length} photos stay`} on this device only: {[...new Set(sync.refused)].join("; ")}. To sync one, open the visit and replace the photo.</p></div>}{Object.entries(sync.conflicts).map(([id, conflict]) => <div className="sync-conflict" key={id}><p><b>{conflict.name}</b> {conflict.reason === "duplicate-name" ? "was not uploaded: Supabase has a different idea with this name. It is still on this device." : `changed in two places. The version on this device was kept. Supabase had: ${[conflict.server?.date, conflict.server?.note].filter(Boolean).join(" · ") || "no date or note"}.`}</p>{conflict.reason === "visit" ? <button type="button" onClick={() => dismissConflict(id)}>Dismiss</button> : <button type="button" onClick={() => uploadAnyway(id)}>Upload as a separate idea</button>}</div>)}</div>}<BirthdayRow /><HomePlaceRow /><Fold title="Privacy & sync" value="How it works"><div className="fold-text"><b>How sync works</b>{sync.wholeVisits ? <><p>This device keeps its own copy, so SideQuest works offline. Signed in, your account also keeps your ideas, your favourites and all your visits: the date, rating, note, photos, who joined, spend and highlight. Removing a photo or a visit removes it there too.</p><p>Private notes, drafts and favourites of starter ideas stay on this device{sync.localOnly ? ` (${sync.localOnly} now)` : ""}. Download a backup now and then.</p></> : <><p>This device keeps its own copy, so SideQuest works offline. Signed in, Supabase also keeps your ideas, your favourites and each idea’s latest dated visit: the date, note, photos and whether you would go again. Removing a photo deletes it there too.</p><p>Ratings, companions, spend, highlights, private notes, earlier visits, drafts and anything on built-in ideas stay on this device{sync.localOnly ? ` (${sync.localOnly} now)` : ""}. Download a backup now and then.</p></>}<b>Who can see your data</b></div><PrivacySettings /></Fold></section></>,
            look: <><AppearanceSettings /><FunSettings /><section className="settings-section"><h2>Memories</h2><Fold title="Memories view" value={loggedNames[loggedView]}><p>How your visits are shown under Memories. Tap one to use it.</p><ViewPicker value={loggedView} onChange={saveLoggedView} /></Fold></section></>,
            adding: <><section className="settings-section"><h2>How you add</h2>
            <Fold title="Activity form" value={addModes.find((mode) => mode.value === activityAddMode)?.label}><p>One form, or three short steps.</p><Segmented label="Activity form" value={activityAddMode} onChange={(value) => { setActivityAddMode(value); write({ "sq-activity-add-mode": value }); }} options={addModes} /></Fold>
            <Fold title="Food-place form" value={addModes.find((mode) => mode.value === foodAddMode)?.label}><p>One form, or three short steps.</p><Segmented label="Food-place form" value={foodAddMode} onChange={(value) => { setFoodAddMode(value); write({ "sq-food-add-mode": value }); }} options={addModes} /></Fold>
            {!inDemo() && <button type="button" className="settings-row" onClick={() => setExamples(true)} aria-haspopup="dialog"><span><b>Choose from example ideas</b><small>Tick what you like and make it your own</small></span><strong>›</strong></button>}
            {!inDemo() && (starter || (session && !ownSite)) && <div className="settings-choice settings-switch"><span><b>Amsterdam starter ideas</b><small>A ready-made list of activities and food places in and around Amsterdam.</small></span><Switch label="Amsterdam starter ideas" checked={starter} onChange={setStarter} /></div>}
          </section><section className="settings-section"><div className="settings-section-title"><h2>Drafts</h2><span>{drafts.length} draft{drafts.length === 1 ? "" : "s"} · {custom.filter((item) => !item.draft).length} added</span></div><p className="settings-storage-note">Drafts stay on this device. Added ideas are uploaded when you are signed in. Both are included in downloaded backups.</p>{!drafts.length && <p className="settings-empty">No unfinished ideas.</p>}{drafts.map((draft) => <div className="draft-list-row" key={draft.id}><button className="settings-row draft-row" onClick={() => openIdeaForm(draft.kind, { draft })}><span><b>{draft.name}</b><small>{draft.kind === "food" ? "Food-place draft" : "Activity draft"}{draft.website ? " · Link saved" : ""}</small></span><strong>Continue</strong></button><button className="draft-delete" onClick={() => deleteDraft(draft)} aria-label={`Delete draft ${draft.name}`}><Icon name="close" size={18} /></button></div>)}</section></>,
            data: <><section className="settings-section"><h2>Your data</h2>
              <p className="settings-storage-note">Nothing on this page deletes anything in your account. Only <b>Delete all data</b>, under Advanced, removes things from this device, and it asks first.</p>
              <Fold title="What is stored" value={`${loggedVisits.length} visits`}>
                <div className="data-tiles"><div><b>{custom.filter((item) => !item.draft).length}</b><small>ideas you added</small></div><div><b>{loggedVisits.length}</b><small>visits logged</small></div><div><b>{saved.length}</b><small>favourites</small></div></div>
                <p>Everything is kept on this device. {sync.wholeVisits ? "Signed in, your ideas, favourites and all your visits are also in your account. Private notes and drafts stay on this device only." : "Signed in, your ideas, favourites and each idea’s latest visit are also in your account. Ratings, private notes, earlier visits and drafts stay on this device only."}</p>
              </Fold>
              <Fold title="Keep a copy" value="Backup file">
                <button className="settings-row" onClick={exportData}><span><b>Download backup</b><small>Activities, food places, favourites and logs</small></span><strong>↓</strong></button>
              </Fold>
              <Fold title="Restore or import" value="File or AI">
                <label className="settings-row import-row"><span><b>Restore a backup</b><small>Import a SideQuest JSON backup</small></span><strong>↑</strong><input type="file" accept="application/json" onChange={importData}/></label>
                <button type="button" className="settings-row" onClick={() => setAiImport(true)} aria-haspopup="dialog"><span><b>Add ideas with AI</b><small>Links, screenshots or a wish, by way of your own AI</small></span><strong>›</strong></button>
                <ImportIdeas existing={importExisting} signedIn={Boolean(session)} backup={exportData} add={importing.add} />
              </Fold>
              <Fold title="On this device" value="Storage & install"><button className="settings-row" onClick={installApp}><span><b>Install SideQuest</b><small>Standalone app with your original icon</small></span><strong>↓</strong></button><StorageSettings waiting={custom.filter((item) => !item.draft).length} /></Fold>
              <Fold title="Advanced" value="Delete all data"><DeleteAll visits={visits} ideas={custom.length} favourites={saved.length} waiting={session ? sync.waiting : 0} busy={sync.syncing} backup={exportData} /></Fold>
            </section></>,
          }} />
        </section>
      )}
    </>
  );
}
