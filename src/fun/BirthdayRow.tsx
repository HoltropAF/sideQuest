import { useState } from "react";
import { Popup } from "../components/Popup";
import { read, write } from "../storage";
import { say } from "./bus";
import { parseBirthday, validBirthYear } from "./seasons";

// The device's own month names, as in myrecipes.
const monthName = (month: number) => new Date(2000, month - 1, 1).toLocaleString(undefined, { month: "long" });

const describe = (value: string, year: number | null) => {
  const parsed = parseBirthday(value);
  if (!parsed) return "Not set";
  return `${parsed[1]} ${monthName(parsed[0])}${validBirthYear(year, value) ? ` ${year}` : ""}`;
};

// A row on the Account page. It opens a small card with day, month and an optional year.
export function BirthdayRow() {
  const [birthday, setBirthday] = useState(() => read<string>("sq-birthday", ""));
  const [birthYear, setBirthYear] = useState(() => read<number | null>("sq-birth-year", null));
  const [open, setOpen] = useState(false);
  const [day, setDay] = useState("");
  const [month, setMonth] = useState("");
  const [year, setYear] = useState("");
  const [error, setError] = useState(false);
  const show = () => {
    const parsed = parseBirthday(birthday);
    setDay(parsed ? String(parsed[1]) : "");
    setMonth(parsed ? String(parsed[0]) : "");
    setYear(validBirthYear(birthYear, birthday) ? String(birthYear) : "");
    setError(false);
    setOpen(true);
  };
  const store = (value: string, valueYear: number | null, done: string) => {
    if (!write({ "sq-birthday": value, "sq-birth-year": valueYear })) return;
    setBirthday(value);
    setBirthYear(valueYear);
    window.dispatchEvent(new Event("sq-fun"));
    setOpen(false);
    say(done);
  };
  const save = () => {
    const value = `${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
    const valueYear = year === "" ? null : Number(year);
    if (!parseBirthday(value) || (valueYear !== null && !validBirthYear(valueYear, value))) { setError(true); return; }
    store(value, valueYear, "Birthday saved");
  };
  return (
    <>
      <button type="button" className="settings-row" onClick={show} aria-haspopup="dialog"><span><b>Birthday</b><small>{describe(birthday, birthYear)} · optional, stays on this device</small></span><strong>›</strong></button>
      {open && (
        <Popup title="🎂 Birthday" onClose={() => setOpen(false)}>
          <div className="birthday-fields">
            <label>Day
              <input type="number" inputMode="numeric" min="1" max="31" value={day} onChange={(event) => setDay(event.target.value)} />
            </label>
            <label>Month
              <select value={month} onChange={(event) => setMonth(event.target.value)}>
                <option value="" />
                {Array.from({ length: 12 }, (_, index) => <option key={index} value={index + 1}>{monthName(index + 1)}</option>)}
              </select>
            </label>
            <label>Year (optional)
              <input type="number" inputMode="numeric" min="1900" max={new Date().getFullYear()} value={year} onChange={(event) => setYear(event.target.value)} />
            </label>
          </div>
          {error && <p className="pop-error" role="alert">That is not a real date.</p>}
          <div className="pop-actions birthday-actions">
            <button type="button" className="primary" onClick={save}>Save</button>
            {birthday && <button type="button" onClick={() => store("", null, "Birthday removed")}>Remove</button>}
          </div>
          <p>Optional. Day and month are enough; the year is only for your age on the day. It stays on this device and is never sent anywhere. A party hat and a little confetti appear on the day.</p>
        </Popup>
      )}
    </>
  );
}
