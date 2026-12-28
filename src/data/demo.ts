// The ideas someone new can look at in the demo and choose from for their own list. Only
// general texts: nobody's visits, photos or personal notes. The older, longer list in
// builtIn.ts stays for installs that already use it.
import { type Item } from "../types";
import { activities, food } from "./builtIn";
import { centralStations } from "./stations";

const idea = (id: string, name: string, category: string, area: string, icon: string, note: string, more: Partial<Item> = {}): Item => ({ id: `demo-${id}`, kind: "activity", name, category, area, icon, note, recommended: true, ...more });
const kept = (id: string, note?: string): Item => {
  const item = [...activities, ...food].find((entry) => entry.id === id)!;
  return note ? { ...item, note } : item;
};

export const demoIdeas: Item[] = [
  idea("blokart", "Blokarting", "Active & adventure", "Beach", "⛵", "Sail across the beach in a small cart. The price depends on where you go.", { tags: "Active, Adrenaline" }),
  idea("bodyboard", "Bodyboarding", "Active & adventure", "Nieuwegein", "🏄", "At beach club Down Under, by the water.", { tags: "Active", website: "https://downunder.nl/" }),
  idea("dusk", "Dusk: A Bite-Size Love Story", "At home", "Home", "🧛", "A musical parody of Twilight, filmed on stage. Watch it from the sofa.", { website: "https://duskmusical.vhx.tv/" }),
  idea("servd", "SERVD card game", "At home", "Home", "🃏", "A funny card game for couples, for an evening in.", { tags: "Game", website: "https://www.amazon.nl/dp/B0CMH4D26L" }),
  idea("efteling", "Efteling", "Attractions & day trips", "Kaatsheuvel", "🎢", "Theme park full of fairy tales. The ticket price depends on the date.", { tags: "Theme park" }),
  idea("winterdroom", "Winterdroom at Pantropica", "Attractions & day trips", "Emmeloord", "✨", "Only in winter, with lots of lights.", { tags: "Evening", website: "https://pantropica.nl/ontdek-het-park/evenementen/winterdroom/" }),
  idea("domunder", "DomUnder", "Culture & museums", "Utrecht", "🔦", "Below the Domplein, through 2,000 years of Utrecht.", { tags: "Museum", website: "https://www.domunder.nl/" }),
  idea("moco", "Moco Museum", "Culture & museums", "Amsterdam", "🖼️", "Modern and contemporary art in the middle of the city.", { tags: "Museum", website: "https://mocomuseum.com/amsterdam/" }),
  idea("strawberry", "Strawberry drive-in", "Food & drink experiences", "Alkmaar", "🍓", "Opens in April, for about ten weekends. So much sugar, and so worth it.", { website: "https://www.facebook.com/Chocolade.fruit.drive.alkmaar/" }),
  idea("boules", "Jeu de boules bar", "Games & challenges", "Utrecht", "🎯", "Hire a lane by the hour. Nice with four or more.", { tags: "Game", website: "https://www.boulesbitesbar.nl/utrecht/" }),
  idea("karaoke", "Duke of Tokyo karaoke", "Shows & nights out", "Utrecht", "🎤", "Karaoke and cocktails, in Utrecht and in Amsterdam.", { tags: "Evening, Karaoke", website: "https://dukeoftokyo.com/", locations: [centralStations.utrecht, centralStations.amsterdam] }),
  idea("holymoly", "Holy Moly Trip (interactive)", "Shows & nights out", "Breda", "🌀", "An interactive evening out. You can also eat there.", { tags: "Evening", website: "https://holymolybreda.nl/holymolytrip/", address: "Torenstraat 17, 4811 XV Breda", latitude: 51.5888088, longitude: 4.7746901, locationAccuracy: "verified" }),
  idea("woodburning", "Wood burning (pyrography)", "Workshops & tastings", "Home", "🔥", "Burn your own drawing into wood.", { tags: "Creative", website: "https://luscreatieveworkshops.nl/shop/" }),
  idea("tea", "Moychay tea events", "Workshops & tastings", "Amsterdam", "🍵", "A tea house with a changing programme of workshops.", { tags: "Creative, Evening", website: "https://moychay.nl/collections/events/Event" }),
  kept("cooking"),
  kept("food-0"),
  kept("food-14"),
  kept("food-18"),
  kept("food-22", "A bakery to go to early, before it sells out."),
  kept("food-26", "Lovely Korean food."),
];

// Everything that ships with the app. These cannot be edited, and are never uploaded.
export const builtInIds = new Set([...activities, ...food, ...demoIdeas].map((item) => item.id));
