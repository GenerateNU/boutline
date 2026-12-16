export interface DemoFencer {
  lastName: string;
  firstName: string;
  memberNumber: string;
  club: string;
  division: string;
  country: string;
  birthdate: string;
  gender: string;
  rating: "A" | "B" | "C" | "D" | "E";
  ratingYear: number;
}

const CLUBS = [
  "Boston Fencing Club",
  "Cambridge Fencing Academy",
  "Salle Hub",
  "Charles River Fencers",
  "Harbor Blades",
  "Beacon Hill Fencing",
];
// Strongest first; the rating letter follows the position.
const NAMES = [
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
const RATINGS = ["A", "A", "B", "B", "B", "B", "C", "C", "C", "C", "C", "C", "D", "D", "D", "D", "D", "D", "E", "E", "E", "E", "E", "E"] as const;

export const DEMO_FENCERS: DemoFencer[] = NAMES.map(([lastName, firstName], index) => ({
  lastName,
  firstName,
  memberNumber: String(100300001 + index),
  club: CLUBS[index % CLUBS.length],
  division: "New England",
  country: "USA",
  birthdate: `${1988 + (index % 12)}-05-${String((index % 28) + 1).padStart(2, "0")}`,
  gender: "M",
  rating: RATINGS[index],
  ratingYear: 2025,
}));
