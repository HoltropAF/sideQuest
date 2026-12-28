// A small line of text that appears for a moment, from anywhere in the app.
export const SAY = "sq-say";
export const say = (text: string) => window.dispatchEvent(new CustomEvent<string>(SAY, { detail: text }));
