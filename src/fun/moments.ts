// The two big moments: a stamp on the idea you just logged, and a new level.
export type Moment = { kind: "stamp"; itemId: string; date: string } | { kind: "level"; level: number; title: string };
export const MOMENT = "sq-moment";
export const showMoment = (moment: Moment) => window.dispatchEvent(new CustomEvent<Moment>(MOMENT, { detail: moment }));
