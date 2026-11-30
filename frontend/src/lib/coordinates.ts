const COORDINATE_DECIMALS = 4;

// Formats "latitude,longitude" for tournament list's `near` filter
function formatPoint(latitude: number, longitude: number) {
  return `${latitude.toFixed(COORDINATE_DECIMALS)},${longitude.toFixed(COORDINATE_DECIMALS)}`;
}

export { COORDINATE_DECIMALS, formatPoint };
