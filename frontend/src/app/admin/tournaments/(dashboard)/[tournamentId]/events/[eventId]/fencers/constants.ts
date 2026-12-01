export const DIVISION_CHOICES = [
  "None (Open event)",
  "Division I-A",
  "Division I (C & above)",
  "Division II (C & under)",
  "Division III (D & under)",
  "E & under",
  "Unrated only",
];

// The design's rating dropdown: plain letters, with None at the top for "no rating picked".
export const NO_RATING = "None";

export const RATING_CHOICES = [NO_RATING, "A", "B", "C", "D", "E", "U"].map((value) => ({ value, label: value }));
