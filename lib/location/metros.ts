/**
 * Big cities the live location snaps to. Anywhere inside a city's radius is
 * published as that city, so suburbs and neighbouring boroughs (Salford,
 * Westminster, Shibuya…) read as the place people know.
 */
type Metro = {
  city: string;
  country: string;
  latitude: number;
  longitude: number;
  radiusKm: number;
};

const metro = (
  city: string,
  country: string,
  latitude: number,
  longitude: number,
  radiusKm = 25,
): Metro => ({
  city,
  country,
  latitude,
  longitude,
  radiusKm,
});

export const METROS: Metro[] = [
  // United Kingdom & Ireland
  metro("London", "United Kingdom", 51.507, -0.128, 35),
  metro("Manchester", "United Kingdom", 53.48, -2.242, 20),
  metro("Leeds", "United Kingdom", 53.8, -1.55, 15),
  metro("Liverpool", "United Kingdom", 53.408, -2.991, 15),
  metro("Birmingham", "United Kingdom", 52.486, -1.89, 20),
  metro("Sheffield", "United Kingdom", 53.381, -1.47, 12),
  metro("Newcastle", "United Kingdom", 54.978, -1.618, 15),
  metro("Bristol", "United Kingdom", 51.454, -2.588, 12),
  metro("Edinburgh", "United Kingdom", 55.953, -3.189, 15),
  metro("Glasgow", "United Kingdom", 55.864, -4.252, 18),
  metro("Cardiff", "United Kingdom", 51.481, -3.179, 12),
  metro("Belfast", "United Kingdom", 54.597, -5.93, 12),
  metro("Dublin", "Ireland", 53.35, -6.26, 18),

  // Europe
  metro("Paris", "France", 48.857, 2.352, 25),
  metro("Amsterdam", "Netherlands", 52.373, 4.893, 15),
  metro("Berlin", "Germany", 52.52, 13.405, 25),
  metro("Munich", "Germany", 48.137, 11.575, 18),
  metro("Barcelona", "Spain", 41.387, 2.17, 18),
  metro("Madrid", "Spain", 40.417, -3.704, 25),
  metro("Lisbon", "Portugal", 38.722, -9.139, 18),
  metro("Rome", "Italy", 41.903, 12.496, 25),
  metro("Milan", "Italy", 45.464, 9.19, 20),
  metro("Vienna", "Austria", 48.208, 16.373, 18),
  metro("Prague", "Czechia", 50.075, 14.438, 18),
  metro("Budapest", "Hungary", 47.498, 19.04, 18),
  metro("Copenhagen", "Denmark", 55.676, 12.568, 18),
  metro("Stockholm", "Sweden", 59.329, 18.069, 20),
  metro("Oslo", "Norway", 59.914, 10.752, 15),
  metro("Brussels", "Belgium", 50.85, 4.352, 15),
  metro("Zurich", "Switzerland", 47.377, 8.541, 12),
  metro("Athens", "Greece", 37.984, 23.728, 20),
  metro("Istanbul", "Türkiye", 41.008, 28.978, 40),

  // Asia
  metro("Bangkok", "Thailand", 13.756, 100.502, 35),
  metro("Tokyo", "Japan", 35.682, 139.759, 40),
  metro("Osaka", "Japan", 34.694, 135.502, 25),
  metro("Seoul", "South Korea", 37.567, 126.978, 30),
  metro("Singapore", "Singapore", 1.352, 103.82, 30),
  metro("Hong Kong", "Hong Kong", 22.32, 114.17, 30),
  metro("Kuala Lumpur", "Malaysia", 3.139, 101.687, 30),
  metro("Bali", "Indonesia", -8.65, 115.2, 35),
  metro("Ho Chi Minh City", "Vietnam", 10.776, 106.701, 30),
  metro("Hanoi", "Vietnam", 21.028, 105.854, 25),
  metro("Taipei", "Taiwan", 25.033, 121.565, 25),
  metro("Shanghai", "China", 31.23, 121.474, 40),
  metro("Beijing", "China", 39.904, 116.407, 40),
  metro("Dubai", "United Arab Emirates", 25.205, 55.271, 35),
  metro("Mumbai", "India", 19.076, 72.878, 30),
  metro("Delhi", "India", 28.614, 77.209, 35),

  // Americas
  metro("New York", "United States", 40.713, -74.006, 35),
  metro("San Francisco", "United States", 37.775, -122.419, 25),
  metro("Los Angeles", "United States", 34.052, -118.244, 45),
  metro("Chicago", "United States", 41.878, -87.63, 30),
  metro("Miami", "United States", 25.762, -80.192, 30),
  metro("Las Vegas", "United States", 36.17, -115.14, 25),
  metro("Seattle", "United States", 47.606, -122.332, 25),
  metro("Boston", "United States", 42.36, -71.059, 25),
  metro("Toronto", "Canada", 43.653, -79.383, 30),
  metro("Vancouver", "Canada", 49.283, -123.121, 25),
  metro("Mexico City", "Mexico", 19.433, -99.133, 35),
  metro("Buenos Aires", "Argentina", -34.604, -58.382, 35),
  metro("São Paulo", "Brazil", -23.551, -46.633, 40),
  metro("Rio de Janeiro", "Brazil", -22.907, -43.173, 35),

  // Oceania & Africa
  metro("Sydney", "Australia", -33.869, 151.209, 40),
  metro("Melbourne", "Australia", -37.814, 144.963, 40),
  metro("Auckland", "New Zealand", -36.849, 174.763, 30),
  metro("Cape Town", "South Africa", -33.925, 18.424, 30),
  metro("Marrakesh", "Morocco", 31.629, -7.981, 20),
  metro("Cairo", "Egypt", 30.044, 31.236, 30),
];

export function distanceKm(
  a: { latitude: number; longitude: number },
  b: { latitude: number; longitude: number },
) {
  const rad = Math.PI / 180;
  const dLat = (b.latitude - a.latitude) * rad;
  const dLng = (b.longitude - a.longitude) * rad;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a.latitude * rad) *
      Math.cos(b.latitude * rad) *
      Math.sin(dLng / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

/** The nearest big city whose radius contains the point, if any. */
export function metroAt(point: {
  latitude: number;
  longitude: number;
}): Metro | null {
  let best: { metro: Metro; km: number } | null = null;
  for (const m of METROS) {
    const km = distanceKm(m, point);
    if (km <= m.radiusKm && (!best || km < best.km)) best = { metro: m, km };
  }
  return best?.metro ?? null;
}
