type EmptyArt = "journal" | "search";

// Small drawings in the colour of the text, so they follow the theme.
function Art({ kind }: { kind: EmptyArt }) {
  return (
    <svg className="empty-art" viewBox="0 0 120 90" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {kind === "journal" ? (
        <>
          <path d="M22 70c14-6 24-6 38 0 14-6 24-6 38 0V24c-14-6-24-6-38 0-14-6-24-6-38 0z" />
          <path d="M60 24v46" />
          <g className="float"><path d="M82 12l3 6 6 1-4 5 1 6-6-3-6 3 1-6-4-5 6-1z" fill="currentColor" fillOpacity=".18" /></g>
        </>
      ) : (
        <>
          <circle cx="52" cy="40" r="22" />
          <path d="M68 57l22 22" />
          <g className="float"><path d="M44 36c3-5 11-5 14 0M44 48c4 4 10 4 14 0" /></g>
        </>
      )}
    </svg>
  );
}

export function Empty({ title, text, art = "journal" }: { title: string; text: string; art?: EmptyArt }) {
  return (
    <div className="empty">
      <Art kind={art} />
      <h2>{title}</h2>
      <p>{text}</p>
    </div>
  );
}
