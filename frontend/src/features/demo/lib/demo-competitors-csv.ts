import { DEMO_EVENT_NAME } from "@/features/demo/lib/demo-tournament-draft";

const HEADER = "Last Name,First Name,Member #,Club,Division,Country,Birth Date,Gender,Rating,Event";
const CLUBS = [
  "Boston Fencing Club",
  "Cambridge Fencing Academy",
  "Salle Hub",
  "Charles River Fencers",
  "Harbor Blades",
  "Beacon Hill Fencing",
];
// Strongest first; the rating letter follows the position.
const FENCERS = [
  ["Lee", "Jordan"],
  ["Park", "Marcus"],
  ["Silva", "Diego"],
  ["Novak", "Tomas"],
  ["Okafor", "Chidi"],
  ["Haddad", "Omar"],
  ["Rossi", "Luca"],
  ["Kim", "Daniel"],
  ["Berg", "Anders"],
  ["Mori", "Kenji"],
  ["Cruz", "Mateo"],
  ["Walsh", "Ethan"],
  ["Ivanov", "Pavel"],
  ["Singh", "Arjun"],
  ["Dubois", "Henri"],
  ["Moreau", "Julien"],
  ["Adler", "Noah"],
  ["Tran", "Minh"],
  ["Garcia", "Rafael"],
  ["Bauer", "Felix"],
  ["Costa", "Bruno"],
  ["Evans", "Owen"],
  ["Nakamura", "Hiro"],
  ["Pereira", "Joao"],
];
const RATING_LETTERS = ["A", "A", "B", "B", "B", "B", "C", "C", "C", "C", "C", "C", "D", "D", "D", "D", "D", "D", "E", "E", "E", "E", "E", "E"];

const ROWS = FENCERS.map(([last, first], index) => {
  const birthYear = 1988 + (index % 12);
  const birthDay = String((index % 28) + 1).padStart(2, "0");
  return [
    last,
    first,
    100300001 + index,
    CLUBS[index % CLUBS.length],
    "New England",
    "USA",
    `${birthYear}-05-${birthDay}`,
    "M",
    `${RATING_LETTERS[index]}25`,
    DEMO_EVENT_NAME,
  ].join(",");
});

export const DEMO_COMPETITORS_CSV = `${[HEADER, ...ROWS].join("\n")}\n`;
