// The invented visits of the demo.
const day = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

export function demoVisits(now: Date) {
  const ago = (days: number) => new Date(now.getFullYear(), now.getMonth(), now.getDate() - days);
  // The strawberries are only there in spring: the last 8 May.
  const spring = new Date(now.getFullYear(), 4, 8), strawberries = spring < ago(0) ? spring : new Date(now.getFullYear() - 1, 4, 8);
  return [
    { itemId: "food-14", date: day(ago(6)), rating: 5, note: "Great tacos.", companions: "Sam" },
    { itemId: "demo-blokart", date: day(ago(40)), rating: 5, note: "Lots of wind, so we went really fast.", companions: "Sam, Noor" },
    { itemId: "demo-strawberry", date: day(strawberries), rating: 5, note: "A mountain of strawberries and chocolate.", companions: "Noor" },
  ].map((visit, index) => ({ ...visit, id: `demo-visit-${index}`, wouldAgain: "yes" }));
}
