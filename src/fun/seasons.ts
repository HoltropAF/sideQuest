// Date windows for the seasonal touches. Pure, so each window can be tested.
export type Season = "snow" | "newyear" | "valentine" | "halloween" | "easter" | "kingsday" | "sinterklaas" | "birthday";
type MonthDay = readonly [month: number, day: number];

export const seasons: Season[] = ["snow", "newyear", "valentine", "halloween", "easter", "kingsday", "sinterklaas", "birthday"];
export const seasonNames: Record<Season, string> = {
  snow: "Snow", newyear: "New Year", valentine: "Valentine’s week", halloween: "Halloween", easter: "Easter", kingsday: "King’s Day", sinterklaas: "Sinterklaas", birthday: "Birthday",
};

const order = ([month, day]: MonthDay) => month * 100 + day;

// Both ends included. A window may run over the new year, such as Dec 1 – Jan 31.
export function inWindow(date: Date, from: MonthDay, to: MonthDay): boolean {
  const at = order([date.getMonth() + 1, date.getDate()]);
  const start = order(from);
  const end = order(to);
  return start <= end ? at >= start && at <= end : at >= start || at <= end;
}

// Easter Sunday by the usual Gregorian computus.
export function easterSunday(year: number): Date {
  const a = year % 19, b = Math.floor(year / 100), c = year % 100;
  const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
}

const sameDay = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
const addDays = (date: Date, days: number) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);

// King's Day is April 27, or the 26th when the 27th is a Sunday.
export const kingsDay = (year: number) => new Date(year, 3, new Date(year, 3, 27).getDay() === 0 ? 26 : 27);

// A birthday is kept as "MM-DD". Feb 29 is celebrated on Feb 28 in other years.
export function parseBirthday(value: string): MonthDay | null {
  const match = /^(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const month = Number(match[1]), day = Number(match[2]);
  if (month < 1 || month > 12 || day < 1 || day > new Date(2024, month, 0).getDate()) return null;
  return [month, day];
}

// The year is optional and kept apart, so "MM-DD" stays what older versions expect.
export function validBirthYear(year: unknown, birthday: string, now = new Date()): year is number {
  const parsed = parseBirthday(birthday);
  if (!parsed || typeof year !== "number" || !Number.isInteger(year) || year < 1900 || year > now.getFullYear()) return false;
  return new Date(year, parsed[0] - 1, parsed[1]).getMonth() === parsed[0] - 1;
}

/** The age being turned today, or null without a year or on any other day. */
export function ageToday(date: Date, birthday: string, year: unknown): number | null {
  if (!validBirthYear(year, birthday, date) || !isBirthday(date, birthday)) return null;
  return date.getFullYear() - year || null;
}

export function isBirthday(date: Date, value: string): boolean {
  const birthday = parseBirthday(value);
  if (!birthday) return false;
  const [month, day] = birthday;
  const leap = new Date(date.getFullYear(), 1, 29).getDate() === 29;
  const target: MonthDay = month === 2 && day === 29 && !leap ? [2, 28] : birthday;
  return date.getMonth() + 1 === target[0] && date.getDate() === target[1];
}

export function activeSeasons(date: Date, birthday = ""): Season[] {
  const found: Season[] = [];
  if (inWindow(date, [12, 1], [1, 31])) found.push("snow");
  if (inWindow(date, [1, 1], [1, 1])) found.push("newyear");
  if (inWindow(date, [2, 8], [2, 14])) found.push("valentine");
  if (inWindow(date, [10, 25], [10, 31])) found.push("halloween");
  const easter = easterSunday(date.getFullYear());
  if (date >= addDays(easter, -2) && date < addDays(easter, 2)) found.push("easter");
  if (sameDay(date, kingsDay(date.getFullYear()))) found.push("kingsday");
  if (inWindow(date, [12, 5], [12, 5])) found.push("sinterklaas");
  if (isBirthday(date, birthday)) found.push("birthday");
  return found;
}

// ?season=halloween shows a season for this visit only, so each can be looked at.
export function previewSeason(search: string): Season | null {
  const wanted = new URLSearchParams(search).get("season");
  return seasons.find((season) => season === wanted) ?? null;
}
