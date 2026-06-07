export const CABADBARAN = {
  name: 'Cabadbaran City',
  bounds: {
    south: 9.06,
    north: 9.19,
    west: 125.47,
    east: 125.585,
  },
};

export const OUTSIDE_CITY_MESSAGE =
  'Naka-lapas na sa Cabadbaran City. Ang SOS available lang sulod sa city.';

export function isWithinCabadbaran(lat: number, lng: number): boolean {
  const { south, north, west, east } = CABADBARAN.bounds;
  return lat >= south && lat <= north && lng >= west && lng <= east;
}
