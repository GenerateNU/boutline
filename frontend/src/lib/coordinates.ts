// Four decimals is about 11 metres, far finer than any radius this feeds, and
// it keeps a precise home address out of a shareable URL.
const COORDINATE_DECIMALS = 4;

// The "latitude,longitude" the tournament list's `near` filter takes. Both a
// searched location and the device's position go through here, so a picked
// point and a located one round identically.
function formatPoint(latitude: number, longitude: number) {
  return `${latitude.toFixed(COORDINATE_DECIMALS)},${longitude.toFixed(COORDINATE_DECIMALS)}`;
}

export { COORDINATE_DECIMALS, formatPoint };
