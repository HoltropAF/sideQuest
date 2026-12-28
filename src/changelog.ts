export type Release = { version: string; date: string; items: string[] };

// "## 1.2.3 — 4 May 2027" followed by bullets; an indented line continues one.
export function parseChangelog(text: string): Release[] {
  const releases: Release[] = [];
  for (const line of text.split(/\r?\n/)) {
    const heading = /^##\s+(\d+\.\d+\.\d+)\s*(?:[—–-]\s*(.*))?$/.exec(line);
    const current = releases[releases.length - 1];
    if (heading) releases.push({ version: heading[1], date: heading[2]?.trim() || "", items: [] });
    else if (current && /^[-*]\s+/.test(line)) current.items.push(line.replace(/^[-*]\s+/, "").trim());
    else if (current && current.items.length && /^\s+\S/.test(line)) current.items[current.items.length - 1] += ` ${line.trim()}`;
  }
  return releases;
}
