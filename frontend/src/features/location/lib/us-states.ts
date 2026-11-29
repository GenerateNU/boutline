// USPS codes for the states a tournament can be in. A tournament row stores
// the code; this is only how it is spelled to a reader, and how a typed state
// name is matched to one.
const US_STATES: Record<string, string> = {
  AL: "Alabama",
  AK: "Alaska",
  AZ: "Arizona",
  AR: "Arkansas",
  CA: "California",
  CO: "Colorado",
  CT: "Connecticut",
  DC: "District of Columbia",
  DE: "Delaware",
  FL: "Florida",
  GA: "Georgia",
  HI: "Hawaii",
  ID: "Idaho",
  IL: "Illinois",
  IN: "Indiana",
  IA: "Iowa",
  KS: "Kansas",
  KY: "Kentucky",
  LA: "Louisiana",
  ME: "Maine",
  MD: "Maryland",
  MA: "Massachusetts",
  MI: "Michigan",
  MN: "Minnesota",
  MS: "Mississippi",
  MO: "Missouri",
  MT: "Montana",
  NE: "Nebraska",
  NV: "Nevada",
  NH: "New Hampshire",
  NJ: "New Jersey",
  NM: "New Mexico",
  NY: "New York",
  NC: "North Carolina",
  ND: "North Dakota",
  OH: "Ohio",
  OK: "Oklahoma",
  OR: "Oregon",
  PA: "Pennsylvania",
  RI: "Rhode Island",
  SC: "South Carolina",
  SD: "South Dakota",
  TN: "Tennessee",
  TX: "Texas",
  UT: "Utah",
  VT: "Vermont",
  VA: "Virginia",
  WA: "Washington",
  WV: "West Virginia",
  WI: "Wisconsin",
  WY: "Wyoming",
};

export function stateName(code: string): string {
  return US_STATES[code] ?? code;
}

// Matches a typed term against the state name or its code, so both
// "mass" and "MA" find Massachusetts.
export function findStates(term: string): { code: string; name: string }[] {
  const needle = term.trim().toLowerCase();
  if (!needle) {
    return [];
  }

  return Object.entries(US_STATES)
    .filter(
      ([code, name]) =>
        name.toLowerCase().startsWith(needle) || code.toLowerCase() === needle,
    )
    .map(([code, name]) => ({ code, name }));
}

export { US_STATES };
