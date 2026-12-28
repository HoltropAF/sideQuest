// The General tab, as in MyRecipes: quick links, then the credits with the logo,
// who built it and where to find them.
import { Logo } from "./Logo";

const CREATOR_LINKS: Array<[string, string]> = [
  ["GitHub", "https://github.com/HoltropAF"], ["Instagram", "https://instagram.com/AnnuhFloor"],
  ["Threads", "https://www.threads.com/@annuhfloor"], ["TikTok", "https://www.tiktok.com/@annuhfloor98"],
  ["Vinted", "https://www.vinted.nl/member/50873825"],
];

export function QuickLinks() {
  if (!__REPO_URL__) return null;
  const links: Array<[string, string]> = [
    ["Report a bug or suggest something", `${__REPO_URL__}/issues/new`],
    ["View the repository", __REPO_URL__],
    ["Documentation & help", `${__REPO_URL__}/blob/main/docs/wiki/Home.md`],
  ];
  return (
    <section className="settings-section quick-list">
      <h2>Quick links</h2>
      {links.map(([label, url]) => <a href={url} target="_blank" rel="noreferrer" key={label}>{label} <span aria-hidden="true">↗</span></a>)}
    </section>
  );
}

export function Credits() {
  return (
    <footer className="settings-credits">
      <Logo className="credits-logo" label="SideQuest" />
      <div>Built by</div>
      <div className="credits-signature">AnnuhFloor</div>
      <div className="credits-social">{CREATOR_LINKS.map(([label, url], index) => (
        <span key={label}>{index > 0 && <i aria-hidden="true">·</i>}<a href={url} target="_blank" rel="noreferrer">{label}</a></span>
      ))}</div>
      <p className="credits-afterword">Thanks for wandering with me.<br /><a href="https://buymeacoffee.com/annuhfloor" target="_blank" rel="noreferrer">Buy me a coffee</a></p>
    </footer>
  );
}
