export function read<T>(key: string, fallback: T): T {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(key);
    // A stored null counts as nothing, so callers always get the shape they expect.
    return (raw ? JSON.parse(raw) : null) ?? fallback;
  } catch {
    // Keep a copy of unreadable data before anything can write over it.
    try {
      if (raw && !localStorage.getItem(`${key}-unreadable`)) localStorage.setItem(`${key}-unreadable`, raw);
    } catch {
      // Storage is full or blocked; the original is still in place.
    }
    return fallback;
  }
}

// Writes all entries or none of them. Returns false when the browser refuses,
// for example because its storage is full.
export function write(entries: Record<string, unknown>): boolean {
  const previous: Array<[string, string | null]> = [];
  try {
    for (const [key, value] of Object.entries(entries)) {
      previous.push([key, localStorage.getItem(key)]);
      localStorage.setItem(key, JSON.stringify(value));
    }
    return true;
  } catch {
    for (const [key, value] of previous.reverse()) {
      try {
        if (value === null) localStorage.removeItem(key);
        else localStorage.setItem(key, value);
      } catch {
        // Restoring a value that was there before cannot need more room.
      }
    }
    return false;
  }
}
