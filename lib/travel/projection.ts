export type MapPoint = [number, number];

// Equal Earth projection, in the coordinate space of data/travel-map.json.
export function project([lon, lat]: MapPoint): MapPoint {
  const theta = Math.asin((Math.sqrt(3) / 2) * Math.sin((lat * Math.PI) / 180));
  const t2 = theta * theta,
    t6 = t2 * t2 * t2;
  const a1 = 1.340264,
    a2 = -0.081106,
    a3 = 0.000893,
    a4 = 0.003796;
  const x =
    (2 * Math.sqrt(3) * ((lon * Math.PI) / 180) * Math.cos(theta)) /
    (3 * (a1 + 3 * a2 * t2 + t6 * (7 * a3 + 9 * a4 * t2)));
  const y = theta * (a1 + a2 * t2 + t6 * (a3 + a4 * t2));
  return [
    Math.round((360 + 128 * x) * 100) / 100,
    Math.round((177 - 128 * y) * 100) / 100,
  ];
}
